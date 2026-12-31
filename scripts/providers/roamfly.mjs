// Roamfly: partnerfeed (USD). De key is de aff-code die ook in elke publieke link staat.
// Feed: { currency, plans: [{ destination_id, destination_type: "local"|"regional"|"global",
// country_code, data_gb, unlimited, daily_full_speed_gb, speed_after_daily_kbps, validity_days,
// price, networks: [{ operators: [{ name }] }], destination_url (met aff) }] }.
// Land: "local" met die landcode. Europe/Asia: regioplan. Global: hun "global-unlimited".
//
//   node scripts/providers/roamfly.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";

const FEED_URL = "https://www.roamfly.co/api/partners/feed?key=uZyKCMRNduo9";
const UA = "GBScoutBot/1.0";
const REGION_IDS = { europe: "europe", asia: "asia", global: "global-unlimited" };

let _feed = null;
function loadFeed() {
  _feed ||= (async () => {
    const res = await fetch(FEED_URL, { headers: { "user-agent": UA, accept: "application/json" } });
    if (!res.ok) throw new Error(`Roamfly feed HTTP ${res.status}`);
    const json = await res.json();
    if (json.currency !== "USD") throw new Error(`Roamfly feed currency ${json.currency}`);
    if (!Array.isArray(json.plans) || !json.plans.length) throw new Error("Roamfly feed has no plans");
    return json.plans;
  })();
  return _feed;
}

function toPlan(p) {
  const price = Number(p.price);
  const days = Number(p.validity_days);
  if (!(price > 0) || !(days > 0)) return null;
  const ops = [...new Set(p.networks?.flatMap((n) => n.operators?.map((o) => o.name) || []))];
  const network = ops.length <= 6 ? ops.join(", ") || null : null; // regioplannen: 100+ operators, onleesbaar
  const base = { validity_days: days, price, network };
  if (!p.unlimited) return p.data_gb > 0 ? { ...base, data_gb: Number(p.data_gb), unlimited: false, plan_name: null } : null;
  const gb = p.daily_full_speed_gb;
  const kbps = p.speed_after_daily_kbps;
  const speed = kbps >= 1000 ? `${kbps / 1000} Mbps` : `${kbps} kbps`;
  return { ...base, data_gb: null, unlimited: true, plan_name: gb && kbps ? `Unlimited (${gb} GB/day, then ${speed})` : null };
}

export async function fetchPlans(slug) {
  const region = REGION_IDS[slug];
  const iso = ISO2[slug];
  if (!region && !iso) throw new Error(`Roamfly: no plans for region "${slug}"`);
  const feed = await loadFeed();
  const match = region ? (p) => p.destination_id === region : (p) => p.destination_type === "local" && p.country_code === iso;
  const found = feed.filter(match);
  const plans = found.map(toPlan).filter(Boolean);
  if (!plans.length) throw new Error(`Roamfly has no plan for "${slug}"`);
  return {
    provider: "roamfly",
    slug,
    source_url: found[0].destination_url,
    fetched_at: new Date().toISOString(),
    currency: "USD",
    plans,
  };
}

if (process.argv[1]?.endsWith("roamfly.mjs")) {
  for (const s of process.argv.slice(2)) {
    try {
      const r = await fetchPlans(s);
      console.log(JSON.stringify({ ...r, plans: r.plans.length, sample: r.plans.slice(0, 3) }, null, 2));
    } catch (e) {
      console.error(e.message);
      process.exitCode = 1;
    }
  }
}
