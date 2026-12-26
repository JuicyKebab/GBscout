// eSIMX: prijzen uit de server-HTML van hun landpagina's, bv. https://esimx.com/esim-japan
// (Nuxt-site; robots.txt staat alles toe behalve /api/, checkout, account e.d.).
//
// Twee bronnen in dezelfde HTML:
// - JSON-LD Product.offers (AggregateOffer.offers[]): { name, price: "22.60", priceCurrency: "USD",
//   url: ".../esim-japan?code=<package_code>" }. Dit is de prijs die we gebruiken (USD, gecontroleerd).
// - __NUXT_DATA__ (devalue-formaat) met de API-respons data["GET|/v2/package/<slug>|..."].data[]:
//   { package_code, package_name, data (MB, 1024 per GB), validity (dagen), amount (centen), is_daily,
//     throttle_speed ("128kbps", "5mbps"), sim_type ("DATA_ONLY" | "PHONE"), coverages[{code, operators}] }.
//   Daaruit halen we data, dagen, dagbundel, snelheid na de daglimiet en netwerken.
// - is_daily = X GB per dag, daarna throttle_speed = onbeperkt ("Unlimited (2 GB/day, then 128 kbps)").
//   Vaste bundels met een throttle_speed (Italië) tellen als vaste data.
// - Pakketten met bellen/sms (sim_type PHONE, "With Calls") en meerdere landen slaan we over.
//
//   node scripts/providers/esimx.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";

const BASE = "https://esimx.com";
const UA = "Mozilla/5.0 (compatible; GBScoutBot/1.0)";
const PAGE = { uae: "united-arab-emirates" };

const WRAP = new Set(["ShallowReactive", "Reactive", "Ref", "ShallowRef", "EmptyRef", "EmptyShallowRef"]);
function unflatten(arr) {
  const memo = new Map();
  const get = (i) => {
    if (typeof i !== "number" || i < 0) return undefined;
    if (memo.has(i)) return memo.get(i);
    const v = arr[i];
    if (v === null || typeof v !== "object") return memo.set(i, v), v;
    if (Array.isArray(v)) {
      if (typeof v[0] === "string" && WRAP.has(v[0])) {
        const r = get(v[1]);
        return memo.set(i, r), r;
      }
      if (typeof v[0] === "string") return memo.set(i, null), null;
      const out = [];
      memo.set(i, out);
      for (const x of v) out.push(get(x));
      return out;
    }
    const o = {};
    memo.set(i, o);
    for (const [k, x] of Object.entries(v)) o[k] = get(x);
    return o;
  };
  return get(0);
}

const fmtGb = (gb) => (gb < 1 ? `${Math.round(gb * 1000)} MB` : `${gb} GB`);
function fmtSpeed(s) {
  const m = String(s || "").match(/^([\d.]+)\s*(k|m)bps$/i);
  return m ? `${m[1]} ${m[2].toLowerCase() === "m" ? "Mbps" : "kbps"}` : null;
}

function parsePage(html, slug) {
  const offers = new Map();
  for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    let j;
    try {
      j = JSON.parse(m[1]);
    } catch {
      continue;
    }
    for (const node of [j].flat()) {
      for (const o of node?.offers?.offers || []) {
        if (o.priceCurrency !== "USD") throw new Error(`eSIMX offer currency ${o.priceCurrency}`);
        const code = String(o.url || "").match(/[?&]code=([^&]+)/)?.[1];
        if (code) offers.set(decodeURIComponent(code), Number(o.price));
      }
    }
  }
  if (!offers.size) throw new Error("eSIMX page has no JSON-LD offers (markup changed)");
  const raw = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
  if (!raw) throw new Error("eSIMX page has no __NUXT_DATA__ (markup changed)");
  const data = unflatten(JSON.parse(raw))?.data || {};
  const key = Object.keys(data).find((k) => k.startsWith(`GET|/v2/package/${slug}|`));
  const pkgs = data[key]?.data;
  if (!Array.isArray(pkgs)) throw new Error("eSIMX page has no package data (markup changed)");
  return { offers, pkgs };
}

function toPlan(p, price, iso) {
  if (p.sim_type !== "DATA_ONLY" || /\b(calls?|sms|voice|minutes?)\b/i.test(p.package_name || "")) return null;
  const codes = (p.coverages || []).map((c) => c.code);
  if (p.area_code !== iso || codes.length !== 1 || codes[0] !== iso) return null;
  const days = Number(p.validity);
  if (!(price > 0) || !(days > 0)) return null;
  const network = [...new Set((p.coverages || []).flatMap((c) => (c.operators || []).map((o) => o.operator)))].join(", ") || null;
  const gb = p.data > 0 ? Math.round((p.data / 1024) * 1000) / 1000 : null;
  if (p.is_daily) {
    if (!gb) return null;
    const speed = fmtSpeed(p.throttle_speed);
    if (!speed) return null; // daglimiet zonder bekende vervolgsnelheid: stopt mogelijk
    return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: `Unlimited (${fmtGb(gb)}/day, then ${speed})`, network };
  }
  if (!gb) {
    if (!/unlimited/i.test(p.package_name || "")) return null;
    const speed = fmtSpeed(p.throttle_speed);
    return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: speed ? `Unlimited (${speed})` : null, network };
  }
  return { data_gb: gb, unlimited: false, validity_days: days, price, plan_name: null, network };
}

const _pages = new Map();
function loadPage(page) {
  if (!_pages.has(page)) {
    _pages.set(page, (async () => {
      const url = `${BASE}/esim-${page}`;
      const res = await fetch(url, { headers: { "user-agent": UA, accept: "text/html" }, redirect: "manual", signal: AbortSignal.timeout(60_000) });
      if (res.status === 404 || res.status === 410 || (res.status >= 300 && res.status < 400)) throw new Error(`eSIMX has no page for "${page}" (HTTP ${res.status})`);
      if (!res.ok) throw new Error(`eSIMX page HTTP ${res.status} for ${url}`);
      return parsePage(await res.text(), page);
    })());
  }
  return _pages.get(page);
}

export async function fetchPlans(slug) {
  const iso = ISO2[slug];
  if (!iso) throw new Error(`eSIMX: no single-country plans for region "${slug}"`);
  const page = PAGE[slug] || slug;
  const { offers, pkgs } = await loadPage(page);
  const best = new Map();
  for (const p of pkgs) {
    const price = offers.get(p.package_code);
    if (price == null) continue; // niet te koop op de pagina
    const plan = toPlan(p, price, iso);
    if (!plan) continue;
    const key = `${plan.data_gb}|${plan.unlimited}|${plan.validity_days}|${plan.plan_name}`;
    if (!best.has(key) || best.get(key).price > plan.price) best.set(key, plan);
  }
  const plans = [...best.values()].sort((a, b) => a.validity_days - b.validity_days || a.price - b.price);
  if (!plans.length) throw new Error(`eSIMX has no plan for "${slug}"`);
  return {
    provider: "esimx",
    slug,
    source_url: `${BASE}/esim-${page}`,
    fetched_at: new Date().toISOString(),
    currency: "USD",
    plans,
  };
}

if (process.argv[1]?.endsWith("esimx.mjs")) {
  for (const s of process.argv.slice(2)) {
    try {
      const r = await fetchPlans(s);
      console.log(JSON.stringify({ ...r, plans: r.plans.length, sample: r.plans.slice(0, 4) }, null, 2));
    } catch (e) {
      console.error(e.message);
      process.exitCode = 1;
    }
  }
}
