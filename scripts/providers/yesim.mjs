// Yesim plan scraper (Node 24, global fetch only, no packages).
//
// Source: <script id="__NEXT_DATA__"> (Next.js pages router, getServerSideProps) of the public country /
// region pages. pageProps.standardPlans[] (fixed-GB plans) and pageProps.unlimitedPlans[] (day-based
// unlimited plans) hold every plan; the same numbers are rendered in the visible HTML.
//   countries: https://yesim.app/country/<slug>/          e.g. /country/japan/
//   regions:   https://yesim.app/regions/europe-esim/  /regions/asia-esim/
//   global:    https://yesim.app/global/global-package-esim/
// (https://yesim.app/esim/japan/ is a 404.)
//
// Currency: the page currency comes from the `currency` cookie (the server otherwise geo-guesses from the
// IP: EUR in Belgium). We send `Cookie: currency=USD` (NOT a ?query, robots.txt disallows /*?*).
// Prices in the payload are EUR cents (`vanillaPrice`); pageProps.currency.rate converts to the served
// currency (USD rate 1.2 at time of writing) -> price = vanillaPrice * rate / 100. This reproduces the
// visible "$xx.xx" labels exactly (checked on Japan, Europe, USA). So USD is a Yesim-side conversion
// from a EUR base price, not a separate USD price list.
//
// Skipped: plans flagged `free: true` (first-time-user free/trial plan, not a normal purchase).
// robots.txt: only /*/marketplace/, /*/preload/, /undefined/, /null/ and query strings are disallowed;
// country/region pages are allowed.
//
// Product feed (FEED_URL, sent to us by Yesim in December 2026): CSV with one row per plan, prices in
// EUR, plus the page URL of every country and region. It has no networks, so the page stays the source
// of the plans. The feed is used for two things:
//   1. finding the page of a destination whose Yesim slug differs from ours (uae -> united-arab-emirates);
//   2. cross-checking every scraped price against Yesim's own list (warning in the Actions run).
// A feed that cannot be read never stops the scrape: both uses are skipped then.

import { sameCoverage } from '../lib/region.mjs';
import { pathToFileURL } from 'node:url';
import { DESTINATIONS } from '../../lib/destinations.js';

const SITE = 'https://yesim.app';
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const MIN_INTERVAL_MS = 1500;

const country = (s) => `/country/${s}/`;
const SLUGS = {
  europe: '/regions/europe-esim/', // "Europe & UK", 33 destinations
  asia: '/regions/asia-esim/',
  global: '/global/global-package-esim/',
  balkans: '/regions/balkans-esim/',
  ...Object.fromEntries(
    [
      'japan', 'united-states', 'united-kingdom', 'italy', 'china', 'canada', 'mexico', 'france',
      'thailand', 'spain', 'philippines', 'india', 'australia', 'vietnam', 'turkey', 'costa-rica',
      'portugal', 'ireland', 'germany', 'greece', 'south-korea', 'indonesia', 'singapore',
    ].map((s) => [s, country(s)]),
  ),
};

let lastRequest = 0;
async function politeFetch(url, init) {
  const wait = lastRequest + MIN_INTERVAL_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastRequest = Date.now();
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(45_000) });
      if (res.status >= 500 && attempt === 0) continue;
      return res;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr ?? new Error(`fetch failed: ${url}`);
}

const FEED_URL = 'https://api.yesim.app/api_v0.1/api/impact';

// Minimal CSV parser for the feed: quoted fields may contain commas and "" escapes, no newlines.
function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') quoted = false;
      else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out;
}

let feedPromise;
// Map of page path ("/country/japan/") -> { name, plans: [{ gb, days, eur }] }, or null if unreadable.
function loadFeed() {
  feedPromise ??= (async () => {
    try {
      const res = await fetch(FEED_URL, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const lines = (await res.text()).replace(/^﻿/, '').split(/\r?\n/).filter(Boolean);
      if (lines.length < 2) throw new Error('empty response');
      const head = parseCsvLine(lines.shift());
      const col = (n) => {
        const i = head.indexOf(n);
        if (i < 0) throw new Error(`column ${n} missing`);
        return i;
      };
      const [cUrl, cPrice, cCur, cCountry, cGb, cDays] = ['ProductURL', 'Price', 'Currency', 'Country', 'DataGB', 'Days'].map(col);
      const byPath = new Map();
      for (const line of lines) {
        const f = parseCsvLine(line);
        if (f[cCur] !== 'EUR') continue;
        const path = new URL(f[cUrl]).pathname.replace(/\/?$/, '/');
        if (!byPath.has(path)) byPath.set(path, { name: f[cCountry], plans: [] });
        byPath.get(path).plans.push({ gb: f[cGb] === '' ? null : Number(f[cGb]), days: Number(f[cDays]), eur: Number(f[cPrice]) });
      }
      if (!byPath.size) throw new Error('no rows');
      return byPath;
    } catch (e) {
      console.log(`::warning title=Yesim feed::feed not read (${e.message}); page paths and price check skipped`);
      return null;
    }
  })();
  return feedPromise;
}

// Feed names look like "United Arab Emirates (UAE)"; ours like "United Arab Emirates".
const plainName = (s) => s.replace(/\s*\(.*?\)\s*/g, ' ').trim().toLowerCase();

async function pagePath(slug) {
  if (SLUGS[slug]) return SLUGS[slug];
  const feed = await loadFeed();
  const guess = country(slug);
  if (!feed || feed.has(guess)) return guess;
  const name = DESTINATIONS.find((d) => d.slug === slug)?.name;
  if (name) {
    for (const [path, v] of feed) if (plainName(v.name) === name.toLowerCase()) return path;
  }
  return guess;
}

// Compares the scraped plans (EUR base price) with the feed rows of the same page. Logs a warning per
// destination with differences; never changes the scraped data.
async function crossCheck(slug, path, plans) {
  const feed = await loadFeed();
  const entry = feed?.get(path);
  if (!entry) return;
  const key = (gb, days) => `${gb ?? 'unl'}|${days}`;
  const feedPrice = new Map(entry.plans.map((p) => [key(p.gb, p.days), p.eur]));
  const diffs = [];
  for (const p of plans) {
    const eur = feedPrice.get(key(p.data_gb, p.validity_days));
    if (eur != null && Math.abs(eur - p.eur) > 0.011) diffs.push(`${p.unlimited ? 'unlimited' : p.data_gb + ' GB'} ${p.validity_days}d: page EUR ${p.eur}, feed EUR ${eur}`);
  }
  if (diffs.length) console.log(`::warning title=Yesim price differs from feed::${slug}: ${diffs.slice(0, 5).join('; ')}${diffs.length > 5 ? ` (+${diffs.length - 5} more)` : ''}`);
}

function extractNextData(html) {
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('__NEXT_DATA__ script not found (markup changed or bot challenge page served)');
  return JSON.parse(m[1]);
}

function normalize(p, rate) {
  const unlimited = p.unlimited === true;
  const days = Number(p.validityPeriod);
  const base = Number(p.vanillaPrice);
  if (!(days > 0) || !(base > 0)) throw new Error(`Unexpected plan shape (id ${p.id})`);
  let gb = null;
  if (!unlimited) {
    const amount = Number(p.dataAmount?.amount);
    const unit = String(p.dataAmount?.unit ?? '').toUpperCase();
    if (!(amount > 0)) throw new Error(`Unexpected data amount on plan ${p.id}`);
    gb = unit === 'MB' ? amount / 1000 : unit === 'TB' ? amount * 1000 : amount;
    gb = Math.round(gb * 1000) / 1000;
  }
  const dests = p.destinations ?? [];
  const ops = dests.length === 1 ? [...new Set((dests[0].operators ?? []).map((o) => o.name).filter(Boolean))] : [];
  return {
    data_gb: gb,
    unlimited,
    validity_days: days,
    price: Math.round(base * rate) / 100,
    eur: base / 100,
    plan_name: null,
    network: ops.length ? ops.join(' / ') : null,
  };
}

export async function fetchPlans(slug, { currency = 'USD' } = {}) {
  // Bekend pad, anders het pad uit de feed (op naam), anders aannemen /country/<slug>/. Bestaat het
  // niet, dan 404 -> bron valt weg (pagina verschijnt alleen bij >= 2 providers met prijzen).
  const path = await pagePath(slug);
  const url = SITE + path;

  const res = await politeFetch(url, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en', Accept: 'text/html,*/*', Cookie: `currency=${currency}` },
  });
  if (res.status === 404) throw new Error(`Yesim: destination "${slug}" does not exist (HTTP 404 at ${url})`);
  if (!res.ok) throw new Error(`Yesim HTTP ${res.status} for ${url}`);
  const data = extractNextData(await res.text());
  const pp = data?.props?.pageProps;
  if (!pp || (!pp.standardPlans && !pp.unlimitedPlans)) {
    throw new Error(`Yesim: no plan lists in page props for "${slug}" (page type ${data?.page})`);
  }

  const cur = pp.currency;
  const rate = Number(cur?.rate);
  if (cur?.code !== currency || !(rate > 0)) {
    throw new Error(`Yesim: wanted ${currency} but page served ${cur?.code} (rate ${cur?.rate})`);
  }

  const seen = new Set();
  const plans = [];
  for (const p of [...(pp.standardPlans ?? []), ...(pp.unlimitedPlans ?? [])]) {
    if (p.free === true || seen.has(p.id)) continue;
    seen.add(p.id);
    plans.push({ ...normalize(p, rate), ...(slug === 'balkans' && { iso: (p.destinations ?? []).map((d) => d.direction?.iso) }) });
  }
  if (!plans.length) throw new Error(`Yesim returned no plans for "${slug}"`);
  await crossCheck(slug, path, plans);
  for (const p of plans) delete p.eur;
  plans.sort((x, y) => (x.unlimited - y.unlimited) || ((x.data_gb ?? 0) - (y.data_gb ?? 0)) || x.validity_days - y.validity_days);

  if (slug === 'balkans') {
    const region = sameCoverage(plans.map(({ iso, ...plan }) => ({ plan, countries: iso.filter(Boolean) })));
    if (!region) throw new Error('Yesim: no country list on the Balkans plans');
    return { provider: 'yesim', slug, source_url: url, fetched_at: new Date().toISOString(), currency: cur.code, ...region };
  }
  return { provider: 'yesim', slug, source_url: url, fetched_at: new Date().toISOString(), currency: cur.code, plans };
}

// CLI: node yesim.mjs japan [italy europe ...]   (multiple slugs -> JSON array)
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const slugs = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (!slugs.length) {
    console.error('usage: node yesim.mjs <slug> [slug...]');
    process.exit(2);
  }
  try {
    const out = [];
    for (const s of slugs) out.push(await fetchPlans(s));
    console.log(JSON.stringify(out.length === 1 ? out[0] : out, null, 2));
  } catch (e) {
    console.error(String(e.message ?? e));
    process.exit(1);
  }
}
