// Roamless: prijzen uit hun publieke API die de eigen site (roamless.com/esim/<land>-esim) ook aanroept:
// https://api.roamless.com/account/v2/destinations/default-destinations?platform=WEB (robots.txt staat alles toe).
//
// Vorm: payload.destinations[] = { alpha2Code, currencyCode: "USD", destinationType: "COUNTRY"|"REGION",
//   data: [{ customerType: "RWR", rate (pay-as-you-go per GB), dataProperties.network[{ name }],
//            plans: [{ dataCapGb, rate, expirationDays }],
//            unlimited: [{ minDays, maxDays, gbRate, unlimitedWindowSizeGB, throttleSpeedMbps }] }] }.
// Roamless verkoopt drie dingen per land:
// - Pay as You Go-tegoed (rate per GB, geen looptijd): niet vergelijkbaar, overgeslagen.
// - Data Plans: vaste GB, geldig expirationDays (30) dagen. Gratis 500 MB-pakket (prijs 0) valt weg.
// - Unlimited Plan: elk aantal dagen 1..maxDays, X GB/dag op volle snelheid, daarna throttleSpeedMbps.
//   Prijs zoals de site hem rekent (eigen JS): round(round(100*gbRate) * windowGB * dagen) / 100.
//   Getoond op de pagina voor 1/3/7 dagen; wij geven de dagen uit UNLIMITED_DAYS.
// Alleen destinationType COUNTRY; regio's (REGION) nemen we niet mee.
//
//   node scripts/providers/roamless.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";
import { UNLIMITED_DAYS } from "../../lib/feed-format.mjs";

const API_URL = "https://api.roamless.com/account/v2/destinations/default-destinations?platform=WEB";
const UA = "Mozilla/5.0 (compatible; GBScoutBot/1.0)";
// Onze slug -> paginaslug op roamless.com/esim/<x>-esim waar die afwijkt.
const PAGE = {
  "united-states": "united-states-of-america",
  vietnam: "viet-nam",
  uae: "united-arab-emirates",
  russia: "russian-federation",
};

let _feed = null;
function loadFeed() {
  _feed ||= (async () => {
    const res = await fetch(API_URL, { headers: { "user-agent": UA, accept: "application/json" } });
    if (!res.ok) throw new Error(`Roamless API HTTP ${res.status}`);
    const json = await res.json();
    const list = json?.payload?.destinations;
    if (!Array.isArray(list) || !list.length) throw new Error("Roamless API has no destinations");
    return list;
  })();
  return _feed;
}

const unlimitedPrice = (u, days) => Math.round(Math.round(100 * u.gbRate) * u.unlimitedWindowSizeGB * days) / 100;
const fmtGb = (gb) => (gb < 1 ? `${Math.round(gb * 1000)} MB` : `${gb} GB`);

function toPlans(d) {
  const out = [];
  for (const block of d.data || []) {
    const network = (block.dataProperties?.network || []).map((n) => n.name).filter(Boolean).join(", ") || null;
    for (const p of block.plans || []) {
      const price = Number(p.rate);
      const gb = Number(p.dataCapGb);
      const days = Number(p.expirationDays || p.fixPlanDays);
      if (p.isFree || !(price > 0) || !(gb > 0) || !(days > 0)) continue;
      out.push({ data_gb: gb, unlimited: false, validity_days: days, price, plan_name: null, network });
    }
    for (const days of UNLIMITED_DAYS) {
      const u = (block.unlimited || []).find((t) => days >= t.minDays && days <= t.maxDays);
      if (!u || !(u.gbRate > 0) || !(u.unlimitedWindowSizeGB > 0) || !(u.throttleSpeedMbps > 0)) continue;
      out.push({
        data_gb: null,
        unlimited: true,
        validity_days: days,
        price: unlimitedPrice(u, days),
        plan_name: `Unlimited (${fmtGb(u.unlimitedWindowSizeGB)}/day, then ${u.throttleSpeedMbps} Mbps)`,
        network,
      });
    }
  }
  return out;
}

export async function fetchPlans(slug) {
  const iso = ISO2[slug];
  if (!iso) throw new Error(`Roamless: no single-country plans for region "${slug}"`);
  const list = await loadFeed();
  const d = list.find((x) => x.destinationType === "COUNTRY" && x.alpha2Code === iso);
  if (!d) throw new Error(`Roamless has no destination "${slug}"`);
  if (d.currencyCode !== "USD") throw new Error(`Roamless currency ${d.currencyCode} for "${slug}"`);
  const plans = toPlans(d);
  if (!plans.length) throw new Error(`Roamless has no fixed or unlimited plan for "${slug}" (pay as you go only)`);
  return {
    provider: "roamless",
    slug,
    source_url: `https://roamless.com/esim/${PAGE[slug] || slug}-esim`,
    fetched_at: new Date().toISOString(),
    currency: "USD",
    plans,
  };
}

if (process.argv[1]?.endsWith("roamless.mjs")) {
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
