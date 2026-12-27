// Stixrs: prijzen uit de bestemmingspagina https://stixrs.com/esim/<land> (USD, robots.txt staat die toe;
// /api/ en /esims/ zijn verboden, dus geen API).
//
// De Angular-pagina bevat <script id="ng-state"> met "stixrs.catalog.seed".packages: alle bundels die het
// land dekken (ook regio/global). Per bundel: esimId, volume (bytes), duration, dataType (1 vast, 2 onbeperkt),
// isDaily, fupPolicy, currencyPrices.USD (x 10000), countryList[].operatorList, telephony bij spraakbundels.
// Prijs komt bij voorkeur uit de JSON-LD Offer (priceCurrency USD) met dezelfde sku.
// - isDaily ("Daily quota 2GB, throttled to 256kbps"): dagbundel die vertraagt = unlimited.
// - dataType 2 met fupPolicy "Unlimited": echt onbeperkt; met "1 Mbps" of "1 GB then 5 Mbps" + volume:
//   X GB/dag, daarna die snelheid
//   (FAQ: "daily high-speed allowance of 1 GB or 3 GB ... reduced to 1 Mbps").
// - Data & Voice (telephony / isSmsSupported) en regiobundels slaan we over.
//
//   node scripts/providers/stixrs.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";
import { sameCoverage } from "../lib/region.mjs";

const BASE = "https://stixrs.com/esim/";
const UA = "Mozilla/5.0 (compatible; GBScoutBot/1.0)";
// Onze slug -> Stixrs-slug waar die afwijkt (rest is gelijk, zie sitemap-esims.xml).
const SLUG_MAP = { turkey: "turkiye", uae: "united-arab-emirates" };

const fmtGb = (gb) => (gb < 1 ? `${Math.round(gb * 1000)} MB` : `${+gb.toFixed(2)} GB`);
const fmtSpeed = (s) => s.replace(/\s*(k|m)bps/i, (_, u) => (u.toLowerCase() === "k" ? " kbps" : " Mbps"));

function extract(html, re, what) {
  const m = html.match(re);
  if (!m) throw new Error(`Stixrs: ${what} not found on page`);
  return JSON.parse(m[1]);
}

function toPlan(p, ldPrice) {
  if (p.telephony || p.isSmsSupported || /voice/i.test(p.name)) return null;
  const days = Number(p.duration);
  const price = ldPrice ?? Number(p.currencyPrices?.USD) / 10000;
  if (!(price > 0) || !(days > 0)) return null;
  const network = [...new Set(p.countryList[0].operatorList?.map((o) => o.operatorName) || [])].join(", ") || null;
  const gb = Number(p.volume) / 2 ** 30;
  const fup = String(p.fupPolicy || "");
  if (p.isDaily) {
    const speed = fup.match(/throttled to ([\d.]+\s*[kM]bps)/i)?.[1] || fup.match(/^([\d.]+\s*[kM]bps)$/i)?.[1];
    if (!speed || !(gb > 0)) return null; // stopt na de daglimiet: niet vergelijkbaar
    return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: `Unlimited (${fmtGb(gb)}/day, then ${fmtSpeed(speed)})`, network };
  }
  if (p.dataType === 2) {
    if (/^unlimited$/i.test(fup.trim())) return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: null, network };
    const speed = fup.match(/^(?:[\d.]+\s*GB\s+then\s+)?([\d.]+\s*[kM]bps)$/i)?.[1];
    if (!speed || !(gb > 0)) return null;
    return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: `Unlimited (${fmtGb(gb)}/day, then ${fmtSpeed(speed)})`, network };
  }
  if (p.dataType === 1 && gb > 0) return { data_gb: +gb.toFixed(3), unlimited: false, validity_days: days, price, plan_name: null, network };
  return null;
}

export async function fetchPlans(slug) {
  const iso = ISO2[slug];
  if (!iso && slug !== "balkans") throw new Error(`Stixrs: no single-country plans for region "${slug}"`);
  const url = BASE + (SLUG_MAP[slug] || slug);
  const res = await fetch(url, { headers: { "user-agent": UA, accept: "text/html" } });
  if (res.status === 404) throw new Error(`Stixrs has no page for "${slug}"`);
  if (!res.ok) throw new Error(`Stixrs ${url} HTTP ${res.status}`);
  const html = await res.text();
  const state = extract(html, /<script id="ng-state" type="application\/json">([\s\S]*?)<\/script>/, "ng-state");
  const packages = state["stixrs.catalog.seed"]?.packages;
  if (!Array.isArray(packages)) throw new Error("Stixrs: catalog seed missing in ng-state");

  // JSON-LD Offer-prijzen per sku (expliciet USD).
  const ldPrices = new Map();
  try {
    const ld = extract(html, /<script id="ld-graph" type="application\/ld\+json">([\s\S]*?)<\/script>/, "JSON-LD");
    const product = ld["@graph"]?.find((x) => x["@type"] === "Product");
    for (const o of product?.offers?.offers || []) if (o.priceCurrency === "USD") ldPrices.set(o.sku, Number(o.price));
  } catch {}

  if (!iso) {
    const region = sameCoverage(
      packages
        .filter((p) => p.currencyCode === "USD" && /^balkans\b/i.test(p.name))
        .map((p) => ({ plan: toPlan(p, ldPrices.get(p.esimId)), countries: p.countryList.map((c) => c.locationCode) })),
    );
    if (!region) throw new Error(`Stixrs has no regional plan for "${slug}"`);
    return { provider: "stixrs", slug, source_url: url, fetched_at: new Date().toISOString(), currency: "USD", ...region };
  }

  const plans = packages
    .filter((p) => p.currencyCode === "USD" && p.countryList?.length === 1 && p.countryList[0].locationCode === iso)
    .map((p) => toPlan(p, ldPrices.get(p.esimId)))
    .filter(Boolean);
  if (!plans.length) throw new Error(`Stixrs has no plan for "${slug}"`);
  return {
    provider: "stixrs",
    slug,
    source_url: url,
    fetched_at: new Date().toISOString(),
    currency: "USD",
    plans,
  };
}

if (process.argv[1]?.endsWith("stixrs.mjs")) {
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
