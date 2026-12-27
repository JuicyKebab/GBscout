// microesim: Shopify-winkel https://microesim.com (robots.txt staat /products toe; basismunt USD).
//
// Bron: /products.json (catalogus: handle, titel, tags) + per kandidaat-product twee verzoeken:
// - /products/<handle>?currency=USD: de productpagina met <script data-me-sku-details> (per variant: data_type
//   Total|Daily|Unlimited, data_cap, data_unit, service_day, fup "Unlimited 128kbps"|"Terminate"|..., coverages
//   met ISO2-codes en netwerken). We eisen Shopify.currency active "USD".
// - /products/<handle>.js?currency=USD: prijzen in centen en "available" per variant. /products.json liep op
//   26 dec achter op de site (andere prijzen), dus prijzen komen altijd uit .js.
// Daily = dagbundel: onbeperkt met naam "Unlimited (1 GB/day, then 128 kbps)", overgeslagen als de fup
// "Terminate" is. Unlimited met fup "Unlimited 10mbps" = snelheidslimiet "Unlimited (10 Mbps)".
// Kandidaten: titel begint met de landnaam, geen tag Region en geen "&" in de titel. Daarna telt alleen een
// product met country_code = ons land, en daarvan alleen varianten met precies dat ene land in coverages
// (zo vallen "Singapore, Malaysia, Thailand ..." en "USA eSIM (Puerto Rico, ... incl.)" weg). Producten met
// telefoonnummer/SMS (tag phoneNumber, "Phone Number" in de titel) slaan we over. Meerdere producten per land
// (Japan: Docomo, KDDI, SoftBank) worden samengevoegd; bij dubbele bundels blijft de goedkoopste.
//
//   node scripts/providers/microesim.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";
import { sameCoverage } from "../lib/region.mjs";

const BASE = "https://microesim.com";
const UA = "Mozilla/5.0 (compatible; GBScoutBot/1.0)";
const PAUSE_MS = 1000;

// Namen zoals ze in de producttitels staan, waar ze afwijken van de naam uit de slug.
const ALIASES = {
  "united-states": ["USA", "United States", "US"],
  "united-kingdom": ["UK", "United Kingdom"],
  china: ["Mainland China", "China Mainland", "China"],
  "south-korea": ["South Korea", "Korea"],
  uae: ["UAE", "United Arab Emirates"],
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

// Shopify geeft snel 429 op /products.json: een paar keer rustig opnieuw proberen.
async function get(url, type = "json") {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { "user-agent": UA, "accept-language": "en-US,en;q=0.9", accept: type === "json" ? "application/json" : "text/html" } });
    if (res.status === 429 && attempt < 4) {
      await sleep(15000 * 2 ** attempt);
      continue;
    }
    if (!res.ok) throw new Error(`microesim HTTP ${res.status} for ${url}`);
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
    if (!all.length) throw new Error("microesim catalog is empty");
    return all;
  })();
  return _catalog;
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function isCandidate(p, slug) {
  if (p.tags.some((t) => /^(region|not sale|2b)$/i.test(t)) || p.tags.includes("phoneNumber")) return false;
  const title = p.title.replace(/\([^)]*\)/g, "");
  if (/&|\bphone\b|\bsms\b|\bcalls?\b|\bcountries\b|\bregions?\b/i.test(p.title)) return false;
  return names(slug).some((n) => new RegExp(`^(?:eSIM\\s+)?${esc(n)}\\b(?!-)`, "i").test(title.trim()));
}

const fmtGb = (gb) => (gb < 1 ? `${Math.round(gb * 1000)} MB` : `${gb} GB`);
function fmtSpeed(s) {
  const m = String(s).match(/([\d.]+)\s*([km])bps/i);
  return m ? `${m[1]} ${m[2].toLowerCase() === "k" ? "kbps" : "Mbps"}` : null;
}

async function loadProduct(handle) {
  const html = await get(`${BASE}/products/${handle}?currency=USD`, "html");
  const active = html.match(/Shopify\.currency\s*=\s*\{"active":"([A-Z]{3})"/)?.[1];
  if (active !== "USD") throw new Error(`microesim page currency ${active} for ${handle}`);
  const m = html.match(/<script type="application\/json" data-me-sku-details[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error(`microesim: no sku details on ${handle}`);
  const sku = JSON.parse(m[1]).skuData;
  await sleep(PAUSE_MS);
  const js = await get(`${BASE}/products/${handle}.js?currency=USD`);
  await sleep(PAUSE_MS);
  return { sku, js };
}

// iso = null: regiobundel, geeft dan [{ plan, countries }] terug.
function toPlans({ sku, js }, iso) {
  if (iso && sku.product?.country_code !== iso) return [];
  const nets = Object.fromEntries((sku.network_sets || []).map((n) => [n.id, (n.networks || []).map((x) => x.name.replace(/\s*（/g, " (").replace(/）/g, ")"))]));
  const detail = Object.fromEntries((sku.skus || []).map((s) => [String(s.variant_id), s]));
  const out = [];
  for (const v of js.variants) {
    const d = detail[String(v.id)];
    if (!v.available || !d) continue;
    const cov = d.coverages || [];
    const codes = cov.flatMap((c) => c.codes || []);
    if (!codes.length || (iso && codes.some((c) => c !== iso))) continue;
    const before = out.length;
    const price = v.price / 100;
    const days = parseInt(d.service_day, 10);
    if (!(price > 0) || !(days > 0)) continue;
    const network = [...new Set(cov.flatMap((c) => nets[c.network_set] || []))].join(", ") || null;
    const cap = Number(d.data_cap) / (/^MB$/i.test(d.data_unit) ? 1000 : 1);
    const base = { validity_days: days, price, network };
    if (d.data_type === "Total" && cap > 0) {
      out.push({ data_gb: +cap.toFixed(3), unlimited: false, plan_name: null, ...base });
    } else if (d.data_type === "Daily" && cap > 0) {
      const speed = /^unlimited/i.test(d.fup) && fmtSpeed(d.fup);
      if (!speed) continue; // stopt na de daglimiet ("Terminate"): niet vergelijkbaar
      out.push({ data_gb: null, unlimited: true, plan_name: `Unlimited (${fmtGb(cap)}/day, then ${speed})`, ...base });
    } else if (d.data_type === "Unlimited") {
      const speed = fmtSpeed(d.fup);
      out.push({ data_gb: null, unlimited: true, plan_name: speed ? `Unlimited (${speed})` : null, ...base });
    }
    if (!iso && out.length > before) out.push({ plan: out.pop(), countries: codes });
  }
  return out;
}

export async function fetchPlans(slug) {
  const iso = ISO2[slug];
  if (!iso && slug !== "balkans") throw new Error(`microesim: no single-country plans for region "${slug}"`);
  const catalog = await loadCatalog();
  if (!iso) {
    const p = catalog.find((x) => /^balkans-\d+-countries-esim$/.test(x.handle));
    const region = p && sameCoverage(toPlans(await loadProduct(p.handle), null));
    if (!region) throw new Error(`microesim has no regional plan for "${slug}"`);
    return { provider: "microesim", slug, source_url: `${BASE}/products/${p.handle}`, fetched_at: new Date().toISOString(), currency: "USD", ...region };
  }
  const candidates = catalog.filter((p) => isCandidate(p, slug));
  const best = new Map();
  const count = {};
  for (const p of candidates) {
    for (const plan of toPlans(await loadProduct(p.handle), iso)) {
      const key = [plan.unlimited, plan.data_gb, plan.plan_name, plan.validity_days].join("|");
      const prev = best.get(key);
      if (!prev || plan.price < prev.plan.price) best.set(key, { plan, handle: p.handle });
    }
  }
  if (!best.size) throw new Error(`microesim has no plan for "${slug}"`);
  for (const { handle } of best.values()) count[handle] = (count[handle] || 0) + 1;
  const main = Object.entries(count).sort((a, b) => b[1] - a[1])[0][0];
  return {
    provider: "microesim",
    slug,
    source_url: `${BASE}/products/${main}`,
    fetched_at: new Date().toISOString(),
    currency: "USD",
    plans: [...best.values()].map((x) => x.plan),
  };
}

if (process.argv[1]?.endsWith("microesim.mjs")) {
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
