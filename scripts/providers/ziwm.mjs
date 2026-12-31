// ZIWM: publieke planfeed https://esim.ziwm.com/feed/plans.json (USD). Affiliate: hun regel (30 dec 2026)
// is de plan-parameter laten staan en partner=gbscout toevoegen.
//
// Feed: { plans: [{ countries: [ISO2], name, quotaType: "total"|"daily"|"unlimited"|"mixed", dataMb,
// reducedSpeedKbps, validityDays, price, networks: [{ operators: [{ name }] }], purchaseUrl }] }.
// - total: vaste GB. daily met reducedSpeedKbps: onbeperkt met vertraging; zonder: stopt, dus weg. mixed: weg.
// - Land: plannen voor precies dat land. Europa/Asia/global: op de naam van hun regiobundel.
//
//   node scripts/providers/ziwm.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";

const FEED_URL = "https://esim.ziwm.com/feed/plans.json";
const UA = "GBScoutBot/1.0";
const REGIONS = { europe: /^ZIWM Europe\b/, asia: /^ZIWM Asia\b/, global: /^ZIWM Global\b/ };

let _feed = null;
function loadFeed() {
  _feed ||= (async () => {
    const res = await fetch(FEED_URL, { headers: { "user-agent": UA, accept: "application/json" } });
    if (!res.ok) throw new Error(`ZIWM feed HTTP ${res.status}`);
    const json = await res.json();
    if (!Array.isArray(json.plans) || !json.plans.length) throw new Error("ZIWM feed has no plans");
    return json.plans;
  })();
  return _feed;
}

const kbps = (k) => (k >= 1000 ? `${+(k / 1000).toFixed(1)} Mbps` : `${k} kbps`);
const fmtGb = (gb) => (gb < 1 ? `${Math.round(gb * 1000)} MB` : `${gb} GB`);

function toPlan(p) {
  const price = Number(p.price);
  const days = Number(p.validityDays);
  if (p.currency !== "USD" || !(price > 0) || !(days > 0)) return null;
  const ops = [...new Set((p.networks || []).flatMap((n) => n.operators?.map((o) => o.name) || []))];
  const base = { validity_days: days, price, network: ops.length <= 6 ? ops.join(", ") || null : null };
  const gb = Number(p.dataMb) / 1000;
  const slow = Number(p.reducedSpeedKbps);
  if (p.quotaType === "total") return gb > 0 ? { ...base, data_gb: gb, unlimited: false, plan_name: null } : null;
  if (p.quotaType === "daily") return gb > 0 && slow > 0 ? { ...base, data_gb: null, unlimited: true, plan_name: `Unlimited (${fmtGb(gb)}/day, then ${kbps(slow)})` } : null;
  if (p.quotaType === "unlimited") return { ...base, data_gb: null, unlimited: true, plan_name: null };
  return null;
}

const withPartner = (url) => {
  const u = new URL(url);
  u.searchParams.set("partner", "gbscout");
  return u;
};

export async function fetchPlans(slug) {
  const region = REGIONS[slug];
  const iso = ISO2[slug];
  if (!region && !iso) throw new Error(`ZIWM: no plans for region "${slug}"`);
  const feed = await loadFeed();
  const match = region ? (p) => p.countries?.length > 1 && region.test(p.name) : (p) => p.countries?.length === 1 && p.countries[0] === iso;
  const found = feed.filter(match);
  const plans = [...new Map(found.map(toPlan).filter(Boolean).map((p) => [JSON.stringify(p), p])).values()];
  if (!plans.length) throw new Error(`ZIWM has no plan for "${slug}"`);
  const link = withPartner(found[0].purchaseUrl);
  link.searchParams.delete("plan"); // bestemmingspagina, niet één bepaald plan
  return { provider: "ziwm", slug, source_url: link.href, fetched_at: new Date().toISOString(), currency: "USD", plans };
}

if (process.argv[1]?.endsWith("ziwm.mjs")) {
  for (const s of process.argv.slice(2)) {
    try {
      const r = await fetchPlans(s);
      console.log(r.slug, r.plans.length, r.source_url, JSON.stringify(r.plans.slice(0, 2)));
    } catch (e) {
      console.error(e.message);
      process.exitCode = 1;
    }
  }
}
