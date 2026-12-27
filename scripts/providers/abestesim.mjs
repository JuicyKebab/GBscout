// abesteSIM: Shopify-winkel https://abestesim.com (robots.txt staat /products toe). Basismunt is SGD;
// met ?currency=USD rekent de winkel zelf om naar USD (Shopify.currency active "USD"), wij rekenen niets om.
//
// Bron: /products.json (catalogus: titel, tags, opties) + per kandidaat-product:
// - /products/<handle>.js?currency=USD: prijzen in centen, "available", opties "N Days" / "Total 3GB" |
//   "Daily 1GB" | "Unlimited" | "Unlimited 5Mbps" en de SKU (bv. GEU-Daily1GB-3-U5120 = 1 GB/dag, dan 5 Mbps).
// - /products/<handle>?variant=<id>&currency=USD: de productpagina toont in het paneel "FUP" de snelheid na
//   de dagbundel voor die ene variant. We halen één voorbeeld per soort (Daily, Unlimited) en nemen aan dat
//   die geldt voor alle varianten van die soort in het product; een SKU met -U<kbps> of een optie met Mbps
//   gaat voor. Op die pagina controleren we ook dat de munt USD is.
// Gewone "Unlimited" zonder snelheid in optie/SKU en met een kbps-FUP (onbekende volle-snelheidsbundel)
// slaan we over. Varianten waar optie en SKU elkaar tegenspreken ("Total 200MB" met SKU ...-Daily200MB-...) slaan we over.
// Alleen producten voor precies één land: titel "eSIM <land> (...)" of "<land> Unlimited Data eSIM"; regio's
// (tag Region, "&", "+", komma buiten haakjes) en producten met telefoonnummer slaan we over. Meerdere
// producten per land worden samengevoegd; bij dubbele bundels blijft de goedkoopste.
//
//   node scripts/providers/abestesim.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";
import { codesFromNames, sameCoverage } from "../lib/region.mjs";

const BASE = "https://abestesim.com";
const UA = "Mozilla/5.0 (compatible; GBScoutBot/1.0)";
const PAUSE_MS = 1000;

const ALIASES = {
  "united-states": ["United States", "USA"],
  "united-kingdom": ["United Kingdom", "UK"],
  china: ["China Mainland", "Mainland China", "China"],
  "south-korea": ["South Korea", "Korea"],
  uae: ["United Arab Emirates", "UAE"],
  "hong-kong": ["Hong Kong", "Hongkong"],
  turkey: ["Turkey", "Turkiye", "Türkiye"],
  vietnam: ["Vietnam", "Viet Nam"],
  russia: ["Russia", "Russian Federation"],
  bahamas: ["Bahamas", "The Bahamas"],
  "bosnia-and-herzegovina": ["Bosnia and Herzegovina"],
  "north-macedonia": ["Republic of North Macedonia", "North Macedonia"],
};
const names = (slug) => ALIASES[slug] || [slug.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ")];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, type = "json") {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { "user-agent": UA, "accept-language": "en-US,en;q=0.9", accept: type === "json" ? "application/json" : "text/html" } });
    if (res.status === 429 && attempt < 4) {
      await sleep(15000 * 2 ** attempt);
      continue;
    }
    if (!res.ok) throw new Error(`abesteSIM HTTP ${res.status} for ${url}`);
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
    if (!all.length) throw new Error("abesteSIM catalog is empty");
    return all;
  })();
  return _catalog;
}

// Kale landnaam uit de titel: "eSIM Japan（Local IP, Unlimited Data）" -> "Japan".
const bareTitle = (t) =>
  t.replace(/[（(][^)）]*[)）]/g, " ").replace(/\beSIM\b/gi, " ").replace(/\bUnlimited Data\b/gi, " ").replace(/\s+/g, " ").trim();

function isCandidate(p, slug) {
  if (p.tags.some((t) => /^(region|bogos-gift)$/i.test(t))) return false;
  if (/phone|\bsms\b|\bcalls?\b/i.test(p.title)) return false;
  const bare = bareTitle(p.title).toLowerCase();
  if (/[&+,]/.test(bare)) return false;
  return names(slug).some((n) => n.toLowerCase() === bare);
}

const fmtGb = (gb) => (gb < 1 ? `${Math.round(gb * 1000)} MB` : `${gb} GB`);
const fmtKbps = (k) => (k >= 1000 ? `${+(k / 1024).toFixed(1)} Mbps` : `${k} kbps`);
function fmtSpeed(s) {
  const m = String(s).match(/([\d.]+)\s*([km])bps/i);
  return m ? `${m[1]} ${m[2].toLowerCase() === "k" ? "kbps" : "Mbps"}` : null;
}
const gbOf = (n, unit) => +(Number(n) / (/^MB$/i.test(unit) ? 1000 : 1)).toFixed(3);

// Soort per variant uit optie + SKU; null = niet bruikbaar.
function classify(v) {
  const label = String(v.option2 || "").trim();
  const sku = String(v.sku || "");
  const daily = sku.match(/Daily([\d.]+)(MB|GB)/i);
  const uKbps = Number(sku.match(/-U(\d+)\b/)?.[1]) || null;
  let m;
  if ((m = label.match(/^Total\s*([\d.]+)\s*(MB|GB)$/i))) return daily ? null : { kind: "total", gb: gbOf(m[1], m[2]) };
  if ((m = label.match(/^Daily\s*([\d.]+)\s*(MB|GB)$/i))) {
    if (!daily || gbOf(daily[1], daily[2]) !== gbOf(m[1], m[2])) return null;
    return { kind: "daily", gb: gbOf(m[1], m[2]), speed: uKbps ? fmtKbps(uKbps) : null };
  }
  if ((m = label.match(/^Unlimited\s*([\d.]+\s*[km]bps)$/i))) {
    if (daily) return { kind: "daily", gb: gbOf(daily[1], daily[2]), speed: fmtSpeed(m[1]) };
    return { kind: "unlimited", speed: fmtSpeed(m[1]) };
  }
  if (/^Unlimited$/i.test(label)) {
    if (daily) return { kind: "daily", gb: gbOf(daily[1], daily[2]), speed: uKbps ? fmtKbps(uKbps) : null };
    return { kind: "unlimited", speed: null };
  }
  return null;
}

// FUP- en netwerkpaneel van de productpagina voor een gekozen variant.
async function panel(handle, variantId) {
  const html = await get(`${BASE}/products/${handle}?variant=${variantId}&currency=USD`, "html");
  await sleep(PAUSE_MS);
  const active = html.match(/Shopify\.currency\s*=\s*\{"active":"([A-Z]{3})"/)?.[1];
  if (active !== "USD") throw new Error(`abesteSIM page currency ${active} for ${handle}`);
  const field = (label) =>
    html
      .match(new RegExp(`sku-data-panel__label">${label}</span>\\s*<span class="sku-data-panel__value">([\\s\\S]*?)</span>\\s*</div>`))?.[1]
      .replace(/<small>[^<]*<\/small>/g, "")
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ")
      .replace(/\s+,/g, ",")
      .trim() || null;
  return { fup: field("FUP"), network: field("Network") };
}

async function productPlans(handle) {
  const js = await get(`${BASE}/products/${handle}.js?currency=USD`);
  await sleep(PAUSE_MS);
  const rows = js.variants.filter((v) => v.available).map((v) => ({ v, c: classify(v) })).filter((r) => r.c);
  if (!rows.length) return [];
  // Eén paneel per soort die een FUP nodig heeft; anders één paneel voor munt en netwerk.
  const panels = {};
  const need = ["daily", "unlimited"].filter((k) => rows.some((r) => r.c.kind === k && !r.c.speed));
  for (const kind of need.length ? need : [rows[0].c.kind]) {
    panels[kind] = await panel(handle, rows.find((r) => r.c.kind === kind).v.id);
  }
  const network = Object.values(panels).find((p) => p.network)?.network || null;
  const out = [];
  for (const { v, c } of rows) {
    const price = v.price / 100;
    const days = parseInt(v.option1, 10);
    if (!(price > 0) || !(days > 0)) continue;
    const base = { validity_days: days, price, network };
    if (c.kind === "total") {
      out.push({ data_gb: c.gb, unlimited: false, plan_name: null, ...base });
    } else if (c.kind === "daily") {
      const fup = panels.daily?.fup;
      const speed = c.speed || (/^unlimited/i.test(fup || "") ? fmtSpeed(fup) : null);
      if (!speed) continue; // onbekend of stopt na de daglimiet
      out.push({ data_gb: null, unlimited: true, plan_name: `Unlimited (${fmtGb(c.gb)}/day, then ${speed})`, ...base });
    } else {
      const speed = c.speed || fmtSpeed(panels.unlimited?.fup || "");
      // "Unlimited data at 200 kbps after high-speed data is used" zonder hoeveelheid: geen echte
      // snelheidslimiet en de volle-snelheidsbundel is onbekend, dus niet vergelijkbaar.
      if (!c.speed && /kbps/.test(speed || "")) continue;
      out.push({ data_gb: null, unlimited: true, plan_name: speed ? `Unlimited (${speed})` : null, ...base });
    }
  }
  return out;
}

export async function fetchPlans(slug) {
  if (slug === "balkans") {
    const handle = "esim-balkans";
    const text = (await get(`${BASE}/products/${handle}?currency=USD`, "html")).replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");
    const list = text.match(/Supported Countries & Regions (.+?) Speed /)?.[1];
    if (!list) throw new Error("abesteSIM: country list missing on the Balkans product");
    const countries = codesFromNames(list.split(","));
    const region = sameCoverage((await productPlans(handle)).map((plan) => ({ plan, countries })));
    if (!region) throw new Error("abesteSIM has no plan for the Balkans");
    return { provider: "abestesim", slug, source_url: `${BASE}/products/${handle}?currency=USD`, fetched_at: new Date().toISOString(), currency: "USD", ...region };
  }
  if (!ISO2[slug]) throw new Error(`abesteSIM: no single-country plans for region "${slug}"`);
  const catalog = await loadCatalog();
  const candidates = catalog.filter((p) => isCandidate(p, slug));
  if (!candidates.length) throw new Error(`abesteSIM has no product for "${slug}"`);
  const best = new Map();
  for (const p of candidates) {
    for (const plan of await productPlans(p.handle)) {
      const key = [plan.unlimited, plan.data_gb, plan.plan_name, plan.validity_days].join("|");
      const prev = best.get(key);
      if (!prev || plan.price < prev.plan.price) best.set(key, { plan, handle: p.handle });
    }
  }
  if (!best.size) throw new Error(`abesteSIM has no plan for "${slug}"`);
  const count = {};
  for (const { handle } of best.values()) count[handle] = (count[handle] || 0) + 1;
  const main = Object.entries(count).sort((a, b) => b[1] - a[1])[0][0];
  return {
    provider: "abestesim",
    slug,
    source_url: `${BASE}/products/${main}?currency=USD`, // basismunt is SGD: zo ziet de bezoeker USD
    fetched_at: new Date().toISOString(),
    currency: "USD",
    plans: [...best.values()].map((x) => x.plan),
  };
}

if (process.argv[1]?.endsWith("abestesim.mjs")) {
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
