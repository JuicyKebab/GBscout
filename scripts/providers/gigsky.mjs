// GigSky: prijzen uit de publieke API die hun eigen site aanroept (zonder login), in USD.
//
// - planBundlesExt: lijst van alle bundels (213 op 27 dec 2026), elk met countryCodes. We nemen de
//   kleinste COUNTRY-bundel met onze landcode.
// - planBundles/<id>: de plannen van die bundel (dataLimitInKB, validityPeriodInDays, price, currency).
//   Vaste plannen: chargingType LIMITED. Onbeperkt: isDayPlan + variableDurationInfo.prices, een rij
//   [dagen, discountId, korting %, prijs] per looptijd, met planThrottlingDetails (volle snelheid tot
//   unthrottledDataCapInBytes per dag, daarna throttledSpeedInKbps).
// - Korting: hun site trekt discount.percentage automatisch af van de getoonde prijs en toont de oude
//   prijs doorstreept (getFlatPlanPricing in hun JS). Wij nemen dus de prijs die de bezoeker ziet.
// Ongedocumenteerde API: kan zonder aankondiging veranderen (net als bij Airalo). robots.txt van
// gigsky.com staat alles toe behalve /studio.
//
//   node scripts/providers/gigsky.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";

const API = "https://services.gigsky.com/cams/api/v4/";
const UA = "Mozilla/5.0 (compatible; GBScoutBot/1.0)";
const MIN_INTERVAL_MS = 1500;

let _last = 0;
async function getJson(path, params) {
  const wait = _last + MIN_INTERVAL_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  _last = Date.now();
  const url = `${API}${path}?${new URLSearchParams(params)}`;
  const res = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" } });
  if (!res.ok) throw new Error(`GigSky HTTP ${res.status} for ${url}`);
  return { url, json: await res.json() };
}

let _bundles = null;
async function bundles() {
  if (!_bundles) {
    _bundles = getJson("planBundlesExt", { startIndex: 0, count: 1000, includeSponsorPlans: false, simType: "ACME_GSMA_ESIM_V2", includePlanVariants: false })
      .then(({ json }) => {
        if (!Array.isArray(json.list) || !json.list.length) throw new Error("GigSky: empty plan bundle list");
        return json.list;
      })
      .catch((e) => {
        _bundles = null; // volgende slug opnieuw proberen
        throw e;
      });
  }
  return _bundles;
}

const round2 = (n) => Math.round(n * 100) / 100;
const afterDiscount = (price, pct) => round2(pct > 0 ? price * (1 - pct / 100) : price);
const gbLabel = (bytes) => {
  const gb = bytes / 2 ** 30;
  return gb < 1 ? `${Math.round(bytes / 2 ** 20)} MB` : `${+gb.toFixed(2)} GB`;
};
const speedLabel = (kbps) => (kbps >= 1000 ? `${+(kbps / 1000).toFixed(1)} Mbps` : `${kbps} kbps`);

function unlimitedPlans(p) {
  const t = p.planThrottlingDetails;
  const rows = p.variableDurationInfo?.prices;
  if (!Array.isArray(rows)) return [];
  if (t?.isDailyUnlimited === false && !t?.unthrottledDataCapInBytes) return [];
  const name = t?.unthrottledDataCapInBytes
    ? `Unlimited (${gbLabel(t.unthrottledDataCapInBytes)}/day, then ${speedLabel(t.throttledSpeedInKbps)})`
    : null;
  if (t?.unthrottledDataCapInBytes && !(t.throttledSpeedInKbps > 0)) return []; // stopt na de daglimiet
  const out = [];
  for (const [days, , pct, price] of rows) {
    if (!(days > 0) || !(price > 0)) continue;
    out.push({ data_gb: null, unlimited: true, validity_days: days, price: afterDiscount(price, pct), plan_name: name, network: null });
  }
  return out;
}

function fixedPlan(p) {
  const gb = p.dataLimitInKB / 2 ** 20;
  const days = Number(p.validityPeriodInDays);
  if (!(gb > 0) || !(days > 0) || !(p.price > 0)) return null;
  return { data_gb: +gb.toFixed(2), unlimited: false, validity_days: days, price: afterDiscount(p.price, p.discount?.percentage || 0), plan_name: null, network: null };
}

export async function fetchPlans(slug) {
  const iso = ISO2[slug];
  if (!iso) throw new Error(`GigSky: no single-country plans for region "${slug}"`);
  // Een landbundel kan gebieden meenemen (United States = US, PR, VI): de kleinste COUNTRY-bundel met onze code.
  const b = (await bundles())
    .filter((x) => x.planBundleType === "COUNTRY" && x.countryCodes?.includes(iso))
    .sort((x, y) => x.countryCodes.length - y.countryCodes.length)[0];
  if (!b) throw new Error(`GigSky has no country bundle for "${slug}" (${iso})`);
  if (b.status?.serviceAvailable === false) throw new Error(`GigSky: ${slug} not available`);
  const { url, json } = await getJson(`planBundles/${b.planBundleId}`, { currency: "USD", simType: "ACME_GSMA_ESIM_V2" });
  const plans = [];
  for (const p of json.plans || []) {
    if (p.freePlan) continue;
    if (p.currency !== "USD") throw new Error(`GigSky plan currency ${p.currency}`);
    if (p.isDayPlan || p.chargingType === "UNLIMITED") plans.push(...unlimitedPlans(p));
    else if (p.chargingType === "LIMITED") {
      const f = fixedPlan(p);
      if (f) plans.push(f);
    }
  }
  if (!plans.length) throw new Error(`GigSky has no plan for "${slug}"`);
  return { provider: "gigsky", slug, source_url: url, fetched_at: new Date().toISOString(), currency: "USD", plans };
}

if (process.argv[1]?.endsWith("gigsky.mjs")) {
  for (const s of process.argv.slice(2)) {
    try {
      const r = await fetchPlans(s);
      console.log(JSON.stringify({ ...r, plans: r.plans.length, sample: r.plans.slice(0, 6) }, null, 2));
    } catch (e) {
      console.error(`${s}: ${e.message}`);
    }
  }
}
