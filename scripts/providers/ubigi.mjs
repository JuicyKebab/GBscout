// Ubigi plan scraper (Node 24, global fetch only, no packages).
//
// Source: Ubigi's per-destination shop pages (server-rendered, no JS needed), e.g.
//   https://cellulardata.ubigi.com/esim-japan/?wmc-currency=USD
// Ubigi rebuilt its shop in late November 2026: the old single catalogue page
// (/data-plans-and-coverage/ubigi-esim-data-plans/, ~1100 `<div class="plan row">` rows) now redirects to
// /esim-all-destinations/, a plain list of links. Each destination page carries its plans as
//   <button class="ubg-plan__btn" data-sku="WW_901O_STACK_ONEOFF_JPN_10GB_7D" data-plan-type="one-off"
//           data-title="Japan" data-summary="10 GB - 7 days" data-price="US$14" data-networks="<signature>" ..>
// and the operators in a `<div class="networks-popup" data-ubg-signature="<signature>">` block.
// A region page can list several products (the Europe page also sells "Europe Extended", "Scandinavia
// & Baltic", ...), so countries are selected by the ISO3 code in the SKU and regions by data-title.
//
// Currency: `?wmc-currency=USD` (WooCommerce Multi Currency plugin) returns the USD price list; we assert the
// "US$" prefix on every price and fail loudly otherwise.
//
// Only prepaid one-off plans are returned. Recurring "monthly" and "annual" subscriptions are skipped.
// "Unlimited" plans are fair-use plans (e.g. FUP30 = 30 GB full speed, then 2 Mbps).

import { pathToFileURL } from 'node:url';

const BASE = 'https://cellulardata.ubigi.com';
// Our slug -> Ubigi page slug where they differ (default: the same slug).
const PAGE = { 'hong-kong': 'hong-kong-sar-china', uae: 'united-arab-emirates', global: 'world', 'bosnia-and-herzegovina': 'bosnia-herzegovina' };
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const MIN_INTERVAL_MS = 1500;

// generic slug -> how to select plans: { iso } = the ISO3 code in the SKU, { title } = data-title (regions).
// (`countries` is kept as documentation of what the old catalogue grouped under the product.)
const SLUGS = {
  japan: { countries: 'JPN', iso: 'jpn' },
  'united-states': { countries: 'USA,PRI,VIR', iso: 'usa' }, // Ubigi's "USA" product also covers PR + USVI
  'united-kingdom': { countries: 'GBR', iso: 'gbr' }, // label is "UK"
  italy: { countries: 'ITA', iso: 'ita' },
  china: { countries: 'CHN', iso: 'chn' },
  canada: { countries: 'CAN', iso: 'can' },
  mexico: { countries: 'MEX', iso: 'mex' },
  france: { countries: 'FRA', iso: 'fra' },
  thailand: { countries: 'THA', iso: 'tha' },
  spain: { countries: 'ESP', iso: 'esp' },
  philippines: { countries: 'PHL', iso: 'phl' },
  india: { countries: 'IND', iso: 'ind' },
  australia: { countries: 'AUS', iso: 'aus' },
  vietnam: { countries: 'VNM', iso: 'vnm' },
  turkey: { countries: 'TUR', iso: 'tur' },
  'costa-rica': { countries: 'CRI', iso: 'cri' },
  portugal: { countries: 'PRT', iso: 'prt' },
  ireland: { countries: 'IRL', iso: 'irl' },
  germany: { countries: 'DEU', iso: 'deu' },
  greece: { countries: 'GRC', iso: 'grc' },
  'south-korea': { countries: 'KOR', iso: 'kor' },
  indonesia: { countries: 'IDN', iso: 'idn' },
  singapore: { countries: 'SGP', iso: 'sgp' },
  // Uitbreiding (okt 2026): landen waarvan de Ubigi-productgroep enkel het ISO3 is. Groepeert
  // Ubigi het land samen met andere (afwijkende data-countrylist), dan matcht de rij niet en valt
  // Ubigi weg voor die bestemming; de pagina blijft staan als >= 2 andere providers prijzen hebben.
  "taiwan": { countries: 'TWN', iso: 'twn' },
  "new-zealand": { countries: 'NZL', iso: 'nzl' },
  "iceland": { countries: 'ISL', iso: 'isl' },
  "colombia": { countries: 'COL', iso: 'col' },
  "brazil": { countries: 'BRA', iso: 'bra' },
  "peru": { countries: 'PER', iso: 'per' },
  "hong-kong": { countries: 'HKG', iso: 'hkg' },
  "switzerland": { countries: 'CHE', iso: 'che' },
  "morocco": { countries: 'MAR', iso: 'mar' },
  "dominican-republic": { countries: 'DOM', iso: 'dom' },
  "egypt": { countries: 'EGY', iso: 'egy' },
  "south-africa": { countries: 'ZAF', iso: 'zaf' },
  "israel": { countries: 'ISR', iso: 'isr' },
  "uae": { countries: 'ARE', iso: 'are' },
  "jamaica": { countries: 'JAM', iso: 'jam' },
  "panama": { countries: 'PAN', iso: 'pan' },
  "norway": { countries: 'NOR', iso: 'nor' },
  "sweden": { countries: 'SWE', iso: 'swe' },
  "saudi-arabia": { countries: 'SAU', iso: 'sau' },
  "croatia": { countries: 'HRV', iso: 'hrv' },
  "chile": { countries: 'CHL', iso: 'chl' },
  "ecuador": { countries: 'ECU', iso: 'ecu' },
  "cuba": { countries: 'CUB', iso: 'cub' },
  "albania": { countries: 'ALB', iso: 'alb' },
  "kenya": { countries: 'KEN', iso: 'ken' },
  "pakistan": { countries: 'PAK', iso: 'pak' },
  "malaysia": { countries: 'MYS', iso: 'mys' },
  "denmark": { countries: 'DNK', iso: 'dnk' },
  "cambodia": { countries: 'KHM', iso: 'khm' },
  "lebanon": { countries: 'LBN', iso: 'lbn' },
  "tanzania": { countries: 'TZA', iso: 'tza' },
  "jordan": { countries: 'JOR', iso: 'jor' },
  "austria": { countries: 'AUT', iso: 'aut' },
  "tunisia": { countries: 'TUN', iso: 'tun' },
  "bahamas": { countries: 'BHS', iso: 'bhs' },
  "laos": { countries: 'LAO', iso: 'lao' },
  "sri-lanka": { countries: 'LKA', iso: 'lka' },
  "romania": { countries: 'ROU', iso: 'rou' },
  "fiji": { countries: 'FJI', iso: 'fji' },
  "hungary": { countries: 'HUN', iso: 'hun' },
  "russia": { countries: 'RUS', iso: 'rus' },
  "puerto-rico": { countries: 'PRI', iso: 'pri' },
  "uzbekistan": { countries: 'UZB', iso: 'uzb' },
  "argentina": { countries: 'ARG', iso: 'arg' },
  "georgia": { countries: 'GEO', iso: 'geo' },
  "maldives": { countries: 'MDV', iso: 'mdv' },
  "bolivia": { countries: 'BOL', iso: 'bol' },
  "cyprus": { countries: 'CYP', iso: 'cyp' },
  "poland": { countries: 'POL', iso: 'pol' },
  "qatar": { countries: 'QAT', iso: 'qat' },
  "netherlands": { countries: 'NLD', iso: 'nld' },
  "kosovo": { countries: 'XKX', iso: 'xkx' },
  "montenegro": { countries: 'MNE', iso: 'mne' },
  "serbia": { countries: 'SRB', iso: 'srb' },
  "bosnia-and-herzegovina": { countries: 'BIH', iso: 'bih' },
  "north-macedonia": { countries: 'MKD', iso: 'mkd' },
  // regions: Ubigi sells "Europe" (38 countries incl. UK), "Europe Extended" (55), "Asia" (26),
  // "World" and "Best ..." variants. We map to the plain-named ones.
  europe: { title: 'Europe' },
  asia: { title: 'Asia' },
  global: { title: 'World' },
};

let lastRequest = 0;
async function politeFetch(url) {
  const wait = lastRequest + MIN_INTERVAL_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastRequest = Date.now();
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, 'Accept-Language': 'en', Accept: 'text/html,*/*' },
        signal: AbortSignal.timeout(60_000),
      });
      if (res.status >= 500 && attempt === 0) continue;
      return res;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr ?? new Error(`fetch failed: ${url}`);
}

const decode = (s) =>
  s.replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"');
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? decode(m[1]) : null;
};

function pageUrl(slug) {
  return `${BASE}/esim-${PAGE[slug] ?? slug}/?wmc-currency=USD`;
}

async function getPage(slug) {
  const url = pageUrl(slug);
  const res = await politeFetch(url);
  if (!res.ok) throw new Error(`Ubigi page HTTP ${res.status} for ${url}`);
  // Unknown destinations redirect to the all-destinations list instead of returning 404.
  if (!new URL(res.url).pathname.startsWith(`/esim-${PAGE[slug] ?? slug}/`)) {
    throw new Error(`Ubigi has no destination page for "${slug}" (redirected to ${res.url})`);
  }
  const html = await res.text();
  if (!html.includes('class="ubg-plan__btn"')) {
    throw new Error('Ubigi destination page has no plan buttons (markup changed or bot challenge page served)');
  }
  return { url, html };
}

function parseButtons(html) {
  return [...html.matchAll(/<button\b[^>]*\bdata-sku="[^"]*"[^>]*>/g)].map((m) => {
    const tag = m[0];
    return {
      sku: attr(tag, 'data-sku'),
      type: attr(tag, 'data-plan-type'),
      title: attr(tag, 'data-title') ?? '',
      summary: attr(tag, 'data-summary') ?? '',
      price: attr(tag, 'data-price') ?? '',
      networks: attr(tag, 'data-networks'),
    };
  });
}

// "10 GB - 7 days", "500 MB - 2 days", "Unlimited - 15 days"
function parseSummary(text) {
  const m = text.match(/^\s*(Unlimited|([\d.]+)\s*(MB|GB|TB))\s*-\s*(\d+)\s*days?\s*$/i);
  if (!m) return null;
  const days = Number(m[4]);
  if (/^unlimited$/i.test(m[1])) return { unlimited: true, gb: null, days };
  const n = Number(m[2]);
  const unit = m[3].toUpperCase();
  const gb = unit === 'MB' ? n / 1000 : unit === 'TB' ? n * 1000 : n;
  return { unlimited: false, gb: Math.round(gb * 1000) / 1000, days };
}

// Validity encoded in the SKU (`_7D`, `_6M`, `_12M`, optionally followed by `_FUP..`); months count as 30 days,
// which is how Ubigi itself labels them ("12M" = "360 days").
function skuDays(sku) {
  const m = sku.match(/_(\d+)([DM])(?:_FUP\d+)?$/);
  if (!m) return null;
  return m[2] === 'M' ? Number(m[1]) * 30 : Number(m[1]);
}

function readNetworks(html, signature) {
  if (!signature) return null;
  const start = html.indexOf(`class="networks-popup" data-ubg-signature="${signature}"`);
  if (start < 0) return null;
  const next = html.indexOf('class="networks-popup"', start + 30);
  const block = html.slice(start, next > 0 ? next : start + 60_000);
  const names = [...block.matchAll(/<div class="operator[^"]*">\s*([^<]+?)\s*<\/div>/g)].map((m) => decode(m[1]).trim());
  const uniq = [...new Set(names.filter(Boolean))];
  return uniq.length ? uniq.join(' / ') : null;
}

export async function fetchPlans(slug) {
  const def = SLUGS[slug];
  if (!def) throw new Error(`Ubigi: no destination for slug "${slug}". Supported: ${Object.keys(SLUGS).join(', ')}`);

  const { url, html } = await getPage(slug);
  const iso = def.iso?.toUpperCase();
  const oneOff = parseButtons(html).filter((b) => b.type === 'one-off');
  // Pick the product this page is about. Regions: by data-title. Countries: the SKU codes are not consistent
  // (`_ONEOFF_JPN_`, `_ONEOFF_USA_`, but `_ONEOFF_CHINA_`, `_ONEOFF_GERMANY_`), so take the single product on the
  // page, or, when a page lists several, the one whose SKU carries the ISO3 code or whose title is the country.
  const titles = [...new Set(oneOff.map((b) => b.title))];
  let title = null;
  if (def.title) title = titles.find((t) => t.toLowerCase() === def.title.toLowerCase()) ?? null;
  else if (titles.length === 1) title = titles[0];
  else {
    const name = slug.replace(/-/g, ' ').toLowerCase();
    title =
      oneOff.find((b) => iso && b.sku.includes(`_ONEOFF_${iso}_`))?.title ??
      titles.find((t) => t.toLowerCase() === name) ??
      null;
  }
  const sel = title ? oneOff.filter((b) => b.title === title) : [];
  if (!sel.length) {
    throw new Error(`Ubigi: destination "${slug}" has no one-off plans on ${url} (products on page: ${titles.join(', ') || 'none'})`);
  }

  const seen = new Set();
  const plans = [];
  for (const b of sel) {
    if (seen.has(b.sku)) continue;
    seen.add(b.sku);
    if (!b.price.startsWith('US$')) throw new Error(`Ubigi: expected USD ("US$") but plan ${b.sku} shows "${b.price}"`);
    const price = Number(b.price.replace(/[^0-9.]/g, ''));
    const a = parseSummary(b.summary);
    if (!(price > 0) || !a || !(a.days > 0)) throw new Error(`Ubigi: unparseable plan ${b.sku} ("${b.summary}", "${b.price}")`);
    // The page's own label and the SKU must agree on the validity; if they do not, the plan is left out
    // rather than guessed (seen once: "100 GB - 12 days" on a 12-month SKU).
    const fromSku = skuDays(b.sku);
    if (fromSku && fromSku !== a.days) {
      console.warn(`Ubigi: skipped ${b.sku}: label says ${a.days} days, SKU says ${fromSku}`);
      continue;
    }
    const fup = b.sku.match(/_FUP(\d+)$/)?.[1];
    plans.push({
      data_gb: a.gb,
      unlimited: a.unlimited,
      validity_days: a.days,
      price,
      plan_name: a.unlimited ? (fup ? `Unlimited (fair use ${fup}GB)` : 'Unlimited') : null,
      // network: only for country destinations (regions span dozens of operators -> null)
      network: iso ? readNetworks(html, b.networks) : null,
    });
  }
  if (!plans.length) throw new Error(`Ubigi: no usable plans for "${slug}" on ${url}`);

  plans.sort((x, y) => (x.unlimited - y.unlimited) || ((x.data_gb ?? 0) - (y.data_gb ?? 0)) || x.validity_days - y.validity_days);

  return {
    provider: 'ubigi',
    slug,
    source_url: url,
    fetched_at: new Date().toISOString(),
    currency: 'USD',
    plans,
  };
}

// CLI: node ubigi.mjs japan [italy europe ...]   (multiple slugs -> JSON array)
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const slugs = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (!slugs.length) {
    console.error('usage: node ubigi.mjs <slug> [slug...]');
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
