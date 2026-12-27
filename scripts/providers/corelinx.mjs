// Corelinx: prijzen uit hun affiliate-feed (mail Nova Irvan Ardiansyah, 26 dec 2026). Opname
// afgesproken in ruil voor een gewone link vanaf hun FAQ-pagina naar /providers/corelinx.
//
// Feed (~45 MB, gzip <3 MB: vraag gecomprimeerd): [{ plan_id, plan_name, destination_type:
// country|region, country_code, data_type: fixed|daily|unlimited, unlimited, data_gb,
// daily_high_speed_gb, speed_after_high_speed, validity_days, price_usd, price_with_code_usd, url }].
// We tonen price_usd (de gewone prijs), net als bij de andere providers. price_with_code_usd is 5%
// lager via onze link; betaalkosten (PayPal e.d.) zitten in geen van beide. De URL's dragen onze
// code GBSCOUT (10%, 30 dagen). De feed is publiek en wordt één keer per run opgehaald.
//
//   node scripts/providers/corelinx.mjs japan
import { readFile } from "node:fs/promises";
import { ISO2 } from "../../lib/iso2.mjs";
import { sameCoverage } from "../lib/region.mjs";

const FEED_URL = process.env.CORELINX_FEED_URL || "https://corelinx.net/api/public/affiliate-feed/plans?code=GBSCOUT";
const UA = "GBScoutBot/1.0";
const CURRENCY = "USD";

let _feed = null;
async function loadFeed() {
  if (_feed) return _feed;
  _feed = (async () => {
    let json;
    if (FEED_URL.startsWith("file:")) {
      json = JSON.parse(await readFile(new URL(FEED_URL), "utf8"));
    } else {
      // fetch vraagt standaard gzip aan, zoals Corelinx vroeg.
      const res = await fetch(FEED_URL, { headers: { "user-agent": UA, accept: "application/json" } });
      if (!res.ok) throw new Error(`Corelinx feed HTTP ${res.status}`);
      json = await res.json();
    }
    const plans = Array.isArray(json) ? json : json.plans;
    if (!Array.isArray(plans) || !plans.length) throw new Error("Corelinx feed has no plans");
    return plans;
  })();
  return _feed;
}

const PAGE_SLUG = { "hong-kong": "hong-kong", uae: "united-arab-emirates" };

// Alleen landplannen voor precies dit land; van de regioplannen nemen we alleen de Balkan mee.
function pick(plans, slug) {
  if (slug === "balkans") return plans.filter((p) => p.destination_type === "region" && p.region_name === "Balkans");
  const iso = ISO2[slug];
  if (!iso) return [];
  return plans.filter((p) => p.destination_type === "country" && p.country_code === iso);
}

function unlimitedName(p) {
  if (!(p.daily_high_speed_gb > 0)) return "Unlimited";
  const after = p.speed_after_high_speed ? `, then ${p.speed_after_high_speed}` : "";
  return `Unlimited (${p.daily_high_speed_gb} GB/day${after})`;
}

export async function fetchPlans(slug) {
  const feed = await loadFeed();
  const matched = pick(feed, slug);
  if (!matched.length) throw new Error(`Corelinx has no plan for "${slug}"`);

  let plans = [];
  const coverage = [];
  for (const p of matched) {
    const price = Number(p.price_usd);
    if (!(price > 0)) continue;
    const unlimited = !!p.unlimited;
    // Dagbundel die stopt na de daglimiet (niet unlimited): geen vergelijkbaar totaal.
    if (!unlimited && p.data_type === "daily") continue;
    plans.push({
      data_gb: unlimited ? null : Number(p.data_gb),
      unlimited,
      validity_days: Number(p.validity_days),
      price,
      plan_name: unlimited ? unlimitedName(p) : null,
      network: Array.isArray(p.networks) ? p.networks.join(", ") : null,
    });
    coverage.push({ plan: plans.at(-1), countries: p.countries });
  }
  const region = slug === "balkans" ? sameCoverage(coverage) : null;
  if (region) plans = region.plans;
  return {
    provider: "corelinx",
    slug,
    source_url: `https://corelinx.net/packages/${PAGE_SLUG[slug] || slug}?aff=GBSCOUT`,
    fetched_at: new Date().toISOString(),
    currency: CURRENCY,
    ...(region && { countries: region.countries }),
    plans,
  };
}

// CLI: node corelinx.mjs japan [italy ...]
if (process.argv[1]?.endsWith("corelinx.mjs")) {
  const slugs = process.argv.slice(2);
  if (!slugs.length) {
    console.error("usage: node corelinx.mjs <slug> [slug...]");
    process.exit(1);
  }
  const out = [];
  for (const s of slugs) {
    try {
      out.push(await fetchPlans(s));
    } catch (e) {
      console.error(e.message);
      process.exitCode = 1;
    }
  }
  console.log(JSON.stringify(out.length === 1 ? out[0] : out, null, 2));
}
