// AloOui: Shopify-winkel https://www.alooui.com (robots.txt staat /products toe; basismunt USD, Shopify Markets
// stuurt bezoekers door naar /en-be/ enz.). Prijzen uit /products/<handle>.js?currency=USD op het hoofdpad
// (primaire markt, centen, "available"); we rekenen niets om.
//
// Land en bundel komen uit de SKU:
//   esimg_5GB_30D_JP_V2  = 5 GB, 30 dagen
//   esimg_UL_7D_JP_V2    = Unlimited Lite, esimg_ULE_... = Essential, esimg_ULP_... = Plus (dagbundels)
//   esim_PUL_5D_JP_V2    = Platinum: losse producten "Japan Unlimited Platinum eSIM 30GB 5 Days"
// Wat een dagbundel na de daglimiet doet staat op de productpagina in de tabbladen
// (data-tab-content="unlimited" -> "1GB/day full speed, then unlimited at 512 kbps"); Platinum in de
// productbeschrijving ("30GB of high-speed data, then unlimited data at 2 Mbps"). Onbekend = overslaan.
// Regio's hebben codes als RAS of REUX in de SKU en vallen zo weg; Hawaii (US-HI) ook. UK-pakketten met
// minuten/sms (travelg_...) nemen we niet mee.
//
//   node scripts/providers/alooui.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";

const BASE = "https://www.alooui.com";
const UA = "Mozilla/5.0 (compatible; GBScoutBot/1.0)";
const PAUSE_MS = 1000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, type = "json") {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { "user-agent": UA, "accept-language": "en-US,en;q=0.9", accept: type === "json" ? "application/json" : "text/html" } });
    if (res.status === 429 && attempt < 4) {
      await sleep(15000 * 2 ** attempt);
      continue;
    }
    if (!res.ok) throw new Error(`AloOui HTTP ${res.status} for ${url}`);
    return type === "json" ? res.json() : res.text();
  }
}

let _catalog = null;
function loadCatalog() {
  _catalog ||= (async () => {
    const all = [];
    for (let page = 1; page < 10; page++) {
      const { products } = await get(`${BASE}/products.json?limit=250&page=${page}`);
      all.push(...products);
      if (products.length < 250) break;
      await sleep(PAUSE_MS * 3);
    }
    if (!all.length) throw new Error("AloOui catalog is empty");
    return all;
  })();
  return _catalog;
}

const STD = /^esimg_([\d.]+GB|UL|ULE|ULP)_(\d+)D_([A-Z]{2})_[VP]\d+$/;
const PLAT = /^esim_PUL_(\d+)D_([A-Z]{2})_V\d+$/;
const isoOf = (sku) => String(sku || "").match(STD)?.[3] || String(sku || "").match(PLAT)?.[2] || null;
const TABS = { UL: "unlimited", ULE: "unlimited_essential", ULP: "unlimited_plus" };

const fmtGb = (gb) => (gb < 1 ? `${Math.round(gb * 1000)} MB` : `${gb} GB`);
const fmtSpeed = (n, unit) => `${n} ${/^k/i.test(unit) ? "kbps" : "Mbps"}`;

// Tabbladteksten van de productpagina: { UL: { gb: 1, speed: "512 kbps" }, ... }
async function tiers(handle) {
  const html = await get(`${BASE}/products/${handle}`, "html");
  await sleep(PAUSE_MS);
  const active = html.match(/Shopify\.currency\s*=\s*\{"active":"([A-Z]{3})"/)?.[1];
  if (active !== "USD") throw new Error(`AloOui page currency ${active} for ${handle}`);
  const out = {};
  for (const [code, tab] of Object.entries(TABS)) {
    const text = html.match(new RegExp(`data-tab-content="${tab}">\\s*<div class="tab-highlight">([^<]+)`))?.[1] || "";
    const m = text.match(/([\d.]+)\s*GB\/day full speed, then unlimited at ([\d.]+)\s*([km])bps/i);
    if (m) out[code] = { gb: Number(m[1]), speed: fmtSpeed(m[2], m[3]) };
  }
  return out;
}

async function productPlans(p) {
  const js = await get(`${BASE}/products/${p.handle}.js?currency=USD`);
  await sleep(PAUSE_MS);
  const rows = js.variants.filter((v) => v.available && v.price > 0);
  let tier = null;
  const out = [];
  for (const v of rows) {
    const price = v.price / 100;
    let m;
    if ((m = String(v.sku).match(STD))) {
      const days = Number(m[2]);
      if (/GB$/.test(m[1])) {
        out.push({ data_gb: Number(m[1].slice(0, -2)), unlimited: false, validity_days: days, price, plan_name: null, network: null });
        continue;
      }
      const t = (tier ??= await tiers(p.handle))[m[1]];
      if (!t) continue;
      out.push({ data_gb: null, unlimited: true, validity_days: days, price, plan_name: `Unlimited (${fmtGb(t.gb)}/day, then ${t.speed})`, network: null });
    } else if ((m = String(v.sku).match(PLAT))) {
      const text = p.body_html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
      const f = text.match(/([\d.]+)\s*GB of high-speed data, then unlimited data at ([\d.]+)\s*([km])bps/i);
      if (!f) continue;
      out.push({ data_gb: null, unlimited: true, validity_days: Number(m[1]), price, plan_name: `Unlimited (${fmtGb(Number(f[1]))}, then ${fmtSpeed(f[2], f[3])})`, network: null });
    }
  }
  return out;
}

export async function fetchPlans(slug) {
  const iso = ISO2[slug];
  if (!iso) throw new Error(`AloOui: no single-country plans for region "${slug}"`);
  const catalog = await loadCatalog();
  const products = catalog.filter((p) => p.variants.some((v) => isoOf(v.sku) === iso));
  if (!products.length) throw new Error(`AloOui has no product for "${slug}"`);
  const best = new Map();
  for (const p of products) {
    for (const plan of await productPlans(p)) {
      const key = [plan.unlimited, plan.data_gb, plan.plan_name, plan.validity_days].join("|");
      const prev = best.get(key);
      if (!prev || plan.price < prev.plan.price) best.set(key, { plan, handle: p.handle });
    }
  }
  if (!best.size) throw new Error(`AloOui has no plan for "${slug}"`);
  const count = {};
  for (const { handle } of best.values()) count[handle] = (count[handle] || 0) + 1;
  const main = Object.entries(count).sort((a, b) => b[1] - a[1])[0][0];
  return {
    provider: "alooui",
    slug,
    source_url: `${BASE}/products/${main}`,
    fetched_at: new Date().toISOString(),
    currency: "USD",
    plans: [...best.values()].map((x) => x.plan),
  };
}

if (process.argv[1]?.endsWith("alooui.mjs")) {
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
