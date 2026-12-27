// RedEx: prijzen uit de server-HTML van hun landpagina's, bv. https://www.redex.vip/esim/japan/
// (Nuxt-site; robots.txt staat /esim/ toe, alleen *.json is verboden).
//
// De pagina bevat <script id="__NUXT_DATA__"> (devalue-formaat: een platte array met verwijzingen).
// Daarin data["esim-category-<route>"] = { type1: [...], type2: [...] }: type1 = onbeperkt/dagbundels,
// type2 = vaste data. Per product: productName, esimValidity (dagen), esimVolume ("500MB", "3GB" of null),
// price (USD), esimTypeStr ("Unlimited" | "Total"), operatorName, limitNumber, shopCategoryEnRoute.
// - USD is de standaardvaluta (pinia.common.currentCurrency.code = "USD", gecontroleerd); de pagina toont "$x USD".
// - "/Day"-producten (limitNumber > 0) zijn een prijs per dag, 1 tot limitNumber dagen te kiezen. We nemen
//   alleen de 1-dagprijs zoals getoond; meer dagen zelf uitrekenen doen we niet.
// - Onbeperkt met esimVolume = hogesnelheidsdata per dag, daarna vertraagd. De snelheid staat soms in de
//   naam ("2 GB / 384 KBPS", "FUP5Mbps"); anders alleen op de productpagina, die halen we niet op.
// - Varianten van hetzelfde pakket (IIJ, nonhkip, ander netwerk): goedkoopste per (data, dagen, naam).
//
//   node scripts/providers/redex.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";

const BASE = "https://www.redex.vip";
const UA = "Mozilla/5.0 (compatible; GBScoutBot/1.0)";
// Onze slug -> RedEx-route waar die afwijkt.
const ROUTE = { "south-korea": "korea", uae: "united-arab-emirates" };

// Minimale devalue-unflatten voor Nuxt-payloads (wrappers als ["Reactive", i] worden uitgepakt).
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
      if (typeof v[0] === "string") return memo.set(i, null), null; // Set/Map/Date e.d.: niet nodig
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

function toGb(vol) {
  const m = String(vol || "").match(/^([\d.]+)\s*(MB|GB|TB)$/i);
  if (!m) return null;
  const n = Number(m[1]);
  const u = m[2].toUpperCase();
  return Math.round((u === "MB" ? n / 1000 : u === "TB" ? n * 1000 : n) * 1000) / 1000;
}
const fmtGb = (gb) => (gb < 1 ? `${Math.round(gb * 1000)} MB` : `${gb} GB`);
const fmtSpeed = (n, u) => `${n} ${u.toLowerCase().startsWith("m") ? "Mbps" : "kbps"}`;

function toPlan(p) {
  const price = Number(p.price);
  const days = Number(p.esimValidity);
  if (!(price > 0) || !(days > 0)) return null;
  const name = String(p.productName || "");
  if (/\b(mins?|minutes|sms|voice|calls?)\b/i.test(name) || p.voiceOrSmsFilterLabel) return null;
  // Prijs per dag: alleen de getoonde 1-dagprijs.
  if (Number(p.limitNumber) > 0 && days !== 1) return null;
  const network = p.operatorName || null;
  const gb = toGb(p.esimVolume);
  if (p.esimTypeStr === "Total") {
    if (!(gb > 0)) return null;
    return { data_gb: gb, unlimited: false, validity_days: days, price, plan_name: null, network };
  }
  if (p.esimTypeStr !== "Unlimited") return null;
  let plan_name = null;
  if (gb > 0) {
    const s = name.match(/\/\s*([\d.]+)\s*(KBPS|MBPS)\s*\)/i) || name.match(/FUP\s*([\d.]+)\s*(Kbps|Mbps)/i);
    plan_name = `Unlimited (${fmtGb(gb)}/day, then ${s ? fmtSpeed(s[1], s[2]) : "reduced speed"})`;
  } else {
    const s = name.match(/Light\s+([\d.]+)\s*(Kbps|Mbps)/i);
    if (s) plan_name = `Unlimited (${fmtSpeed(s[1], s[2])})`;
  }
  return { data_gb: null, unlimited: true, validity_days: days, price, plan_name, network };
}

const _pages = new Map();
function loadPage(route) {
  if (!_pages.has(route)) {
    _pages.set(route, (async () => {
      const url = `${BASE}/esim/${route}/`;
      const res = await fetch(url, { headers: { "user-agent": UA, accept: "text/html" }, signal: AbortSignal.timeout(60_000) });
      if (res.status === 404 || res.status === 410) throw new Error(`RedEx has no page for "${route}"`);
      if (!res.ok) throw new Error(`RedEx page HTTP ${res.status} for ${url}`);
      const html = await res.text();
      const raw = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
      if (!raw) throw new Error("RedEx page has no __NUXT_DATA__ (markup changed)");
      const payload = unflatten(JSON.parse(raw));
      const cur = payload?.pinia?.common?.currentCurrency?.code;
      if (cur !== "USD") throw new Error(`RedEx page currency ${cur}`);
      const cat = payload?.data?.[`esim-category-${route}`];
      if (!cat) throw new Error(`RedEx page has no product data for "${route}"`);
      return [...(cat.type1 || []), ...(cat.type2 || [])];
    })());
  }
  return _pages.get(route);
}

export async function fetchPlans(slug) {
  if (!ISO2[slug]) throw new Error(`RedEx: no single-country plans for region "${slug}"`);
  const route = ROUTE[slug] || slug;
  const products = await loadPage(route);
  const best = new Map();
  for (const p of products) {
    if (p.shopCategoryEnRoute !== route || p.productStatus === 0 || p.isDelete) continue;
    const plan = toPlan(p);
    if (!plan) continue;
    const key = `${plan.data_gb}|${plan.unlimited}|${plan.validity_days}|${plan.plan_name}`;
    if (!best.has(key) || best.get(key).price > plan.price) best.set(key, plan);
  }
  const plans = [...best.values()].sort((a, b) => a.validity_days - b.validity_days || a.price - b.price);
  if (!plans.length) throw new Error(`RedEx has no plan for "${slug}"`);
  return {
    provider: "redex",
    slug,
    source_url: `${BASE}/esim/${route}/?partnerId=63`, // affiliate-ID, hun site onthoudt hem op elke pagina
    fetched_at: new Date().toISOString(),
    currency: "USD",
    plans,
  };
}

if (process.argv[1]?.endsWith("redex.mjs")) {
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
