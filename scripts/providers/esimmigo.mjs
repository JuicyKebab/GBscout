// eSIMMigo: partner-API https://api.esimmigo.com/api/plans/gbscout (key in ESIMMIGO_API_KEY, nooit in de repo).
//
// Antwoord: [{ validity, dataCap, dataUnit, dataCapPer: "day"|"", reducedSpeed (kbps na de limiet),
// prices: { USD }, planName, newUserOnly, telephony, coverages: [{ code: ISO2, networks: [{ name }] }], link }].
// - Zonder dataCapPer: vaste GB. Met "day": dagbundel die daarna vertraagt = onbeperkt met vertraging.
// - Land: plannen die precies dat ene land dekken. Balkan: plannen met een balkans-link. Europe/Asia/global niet.
//
//   ESIMMIGO_API_KEY=... node scripts/providers/esimmigo.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";
import { sameCoverage } from "../lib/region.mjs";

const API_URL = "https://api.esimmigo.com/api/plans/gbscout";
const UA = "GBScoutBot/1.0";

let _feed = null;
function loadFeed() {
  _feed ||= (async () => {
    const key = process.env.ESIMMIGO_API_KEY;
    if (!key) throw new Error("eSIMMigo: ESIMMIGO_API_KEY is not set");
    const res = await fetch(API_URL, { headers: { "user-agent": UA, accept: "application/json", "x-api-key": key } });
    if (!res.ok) throw new Error(`eSIMMigo API HTTP ${res.status}`);
    const json = await res.json();
    if (!Array.isArray(json) || !json.length) throw new Error("eSIMMigo API has no plans");
    return json;
  })();
  return _feed;
}

const kbps = (k) => (k >= 1000 ? `${+(k / 1000).toFixed(1)} Mbps` : `${k} kbps`);
const fmtGb = (gb) => (gb < 1 ? `${Math.round(gb * 1000)} MB` : `${gb} GB`);

function toPlan(p) {
  const price = Number(p.prices?.USD);
  const days = Number(p.validity);
  const gb = /^MB$/i.test(p.dataUnit) ? Number(p.dataCap) / 1000 : Number(p.dataCap);
  if (!(price > 0) || !(days > 0) || !(gb > 0) || p.newUserOnly || /\b(mins?|minutes|sms|voice|calls?)\b/i.test(p.planName || "")) return null;
  const ops = [...new Set((p.coverages || []).flatMap((c) => c.networks?.map((n) => n.name) || []))];
  const network = ops.length <= 6 ? ops.join(", ") || null : null;
  if (!p.dataCapPer) return { data_gb: gb, unlimited: false, validity_days: days, price, plan_name: null, network };
  const slow = Number(p.reducedSpeed);
  if (p.dataCapPer !== "day" || !(slow > 0)) return null; // stopt na de daglimiet: niet vergelijkbaar
  return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: `Unlimited (${fmtGb(gb)}/day, then ${kbps(slow)})`, network };
}

export async function fetchPlans(slug) {
  const iso = ISO2[slug];
  if (!iso && slug !== "balkans") throw new Error(`eSIMMigo: no single-country plans for region "${slug}"`);
  const feed = await loadFeed();
  const out = {
    provider: "esimmigo",
    slug,
    source_url: `https://esimmigo.com/esims/${slug}?partner=gbscout`, // affiliate-ID (10%, 30 dagen)
    fetched_at: new Date().toISOString(),
    currency: "USD",
  };
  if (!iso) {
    const region = sameCoverage(feed.filter((p) => /plan=balkans-/.test(p.link)).map((p) => ({ plan: toPlan(p), countries: p.coverages.map((c) => c.code) })));
    if (!region) throw new Error(`eSIMMigo has no regional plan for "${slug}"`);
    return { ...out, ...region };
  }
  const found = feed.filter((p) => p.coverages?.length === 1 && p.coverages[0].code === iso).map(toPlan).filter(Boolean);
  const plans = [...new Map(found.map((p) => [JSON.stringify(p), p])).values()];
  if (!plans.length) throw new Error(`eSIMMigo has no single-country plan for "${slug}"`);
  return { ...out, plans };
}

if (process.argv[1]?.endsWith("esimmigo.mjs")) {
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
