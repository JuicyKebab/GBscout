// PuraSIM: Shopify-winkel https://purasim.com (Spaanse winkel, robots.txt staat /products toe). De standaardmarkt
// toont EUR; met ?currency=USD geeft de winkel zelf USD-prijzen (zelfde prijs als met ?country=US), wij rekenen
// niets om. We eisen cart_currency=USD op elk .js-antwoord en Shopify.currency active "USD" op de pagina.
//
// Bron: /products.json (catalogus) + per product /products/<handle>.js?currency=USD (prijzen in centen,
// "available"). Land en bundel komen uit de SKU, niet uit de Spaanse titel:
//   JP_10_30            = 10 GB, 30 dagen (vaste bundel)
//   US_1_Daily_D7       = 1 GB/dag, 7 dagen ("Light"; Ultra = 2 GB/dag, "Ultra 3 GB" = 3 GB/dag ...)
//   VN_1_Daily_1Mbps_D7 = idem, daarna 1 Mbps
// Zonder snelheid in de SKU halen we die uit het "Fair use"-blok op de Engelse productpagina
// (/en/products/<handle>?currency=USD): "1 GB/day at full speed; after that, 512 Kbps ...". Onbekend = overslaan.
// Regio's hebben SKU's als EU-35_... of JPKR-2_... en vallen zo vanzelf weg. Japan staat als losse producten
// per bundel (esim-japon-10gb-30-dias ...); die worden samengevoegd.
//
//   node scripts/providers/purasim.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";

const BASE = "https://purasim.com";
const UA = "Mozilla/5.0 (compatible; GBScoutBot/1.0)";
const PAUSE_MS = 1000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { "user-agent": UA } });
    if (res.status === 429 && attempt < 4) {
      await sleep(15000 * 2 ** attempt);
      continue;
    }
    if (!res.ok) throw new Error(`PuraSIM HTTP ${res.status} for ${url}`);
    return res;
  }
}

let _catalog = null;
function loadCatalog() {
  _catalog ||= (async () => {
    const all = [];
    for (let page = 1; page < 10; page++) {
      const { products } = await (await get(`${BASE}/products.json?limit=250&page=${page}`)).json();
      all.push(...products);
      if (products.length < 250) break;
      await sleep(PAUSE_MS * 3);
    }
    if (!all.length) throw new Error("PuraSIM catalog is empty");
    return all;
  })();
  return _catalog;
}

const FIXED = /^([A-Z]{2})_([\d.]+)_(\d+)$/;
const DAILY = /^([A-Z]{2})_([\d.]+)_Daily(?:_([\d.]+)([KM])bps)?_D(\d+)$/i;
const isoOf = (sku) => String(sku || "").match(/^([A-Z]{2})_/)?.[1] || null;

const fmtGb = (gb) => (gb < 1 ? `${Math.round(gb * 1000)} MB` : `${gb} GB`);
const fmtSpeed = (n, unit) => `${n} ${/^k$/i.test(unit) ? "kbps" : "Mbps"}`;

// "1 GB/day at full speed; after that, 512 Kbps" -> { 1: "512 kbps", ... }
async function fairUse(handle) {
  const html = await (await get(`${BASE}/en/products/${handle}?currency=USD`)).text();
  await sleep(PAUSE_MS);
  const active = html.match(/Shopify\.currency\s*=\s*\{"active":"([A-Z]{3})"/)?.[1];
  if (active !== "USD") throw new Error(`PuraSIM page currency ${active} for ${handle}`);
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const map = {};
  for (const m of text.matchAll(/([\d.]+)\s*(GB|MB)\/day at full speed; after that, ([\d.]+)\s*([KM])bps/gi)) {
    const gb = m[2].toUpperCase() === "MB" ? Number(m[1]) / 1000 : Number(m[1]);
    map[gb] ??= fmtSpeed(m[3], m[4]);
  }
  return map;
}

async function productPlans(handle) {
  const res = await get(`${BASE}/products/${handle}.js?currency=USD`);
  const cookies = res.headers.getSetCookie?.() || [res.headers.get("set-cookie") || ""];
  if (!cookies.some((c) => /cart_currency=USD/.test(c))) throw new Error(`PuraSIM did not switch to USD for ${handle}`);
  const js = await res.json();
  await sleep(PAUSE_MS);
  let fup = null;
  const out = [];
  for (const v of js.variants) {
    if (!v.available) continue;
    const price = v.price / 100;
    if (!(price > 0)) continue;
    let m;
    if ((m = String(v.sku).match(FIXED))) {
      out.push({ data_gb: Number(m[2]), unlimited: false, validity_days: Number(m[3]), price, plan_name: null, network: null });
    } else if ((m = String(v.sku).match(DAILY))) {
      const gb = Number(m[2]);
      let speed = m[3] ? fmtSpeed(m[3], m[4]) : null;
      if (!speed) speed = (fup ??= await fairUse(handle))[gb] || null;
      if (!speed) continue;
      out.push({ data_gb: null, unlimited: true, validity_days: Number(m[5]), price, plan_name: `Unlimited (${fmtGb(gb)}/day, then ${speed})`, network: null });
    }
  }
  return out;
}

export async function fetchPlans(slug) {
  const iso = ISO2[slug];
  if (!iso) throw new Error(`PuraSIM: no single-country plans for region "${slug}"`);
  const catalog = await loadCatalog();
  // Product hoort bij het land als al zijn varianten een SKU met dat land hebben.
  const products = catalog.filter((p) => {
    const skus = p.variants.map((v) => v.sku).filter(Boolean);
    return skus.length && skus.every((s) => isoOf(s) === iso);
  });
  if (!products.length) throw new Error(`PuraSIM has no product for "${slug}"`);
  const best = new Map();
  for (const p of products) {
    for (const plan of await productPlans(p.handle)) {
      const key = [plan.unlimited, plan.data_gb, plan.plan_name, plan.validity_days].join("|");
      const prev = best.get(key);
      if (!prev || plan.price < prev.plan.price) best.set(key, { plan, handle: p.handle });
    }
  }
  if (!best.size) throw new Error(`PuraSIM has no plan for "${slug}"`);
  const count = {};
  for (const { handle } of best.values()) count[handle] = (count[handle] || 0) + 1;
  const main = Object.entries(count).sort((a, b) => b[1] - a[1])[0][0];
  return {
    provider: "purasim",
    slug,
    source_url: `${BASE}/en/products/${main}?currency=USD`, // standaardmarkt toont EUR
    fetched_at: new Date().toISOString(),
    currency: "USD",
    plans: [...best.values()].map((x) => x.plan),
  };
}

if (process.argv[1]?.endsWith("purasim.mjs")) {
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
