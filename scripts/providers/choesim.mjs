// ChoEsim: prijzen uit hun publieke planfeed https://choesim.com/plans.json (USD, robots.txt staat alles toe).
//
// Feed: { currency: "USD", plans: [{ id, name, coverage: [ISO2], priceUsd, pricePer: "plan"|"day",
// dataGb?, validityDays?, dataPerDayGb?, afterLimit?, unlimited?, networks, planUrl }] }.
// - pricePer "day": prijs per dag zonder vaste looptijd. Overgeslagen; dezelfde dagbundels staan ook
//   als vaste pakketten (pricePer "plan" met validityDays) in de feed.
// - dataPerDayGb + afterLimit ("... slowed to 128 kbps ..."): dagbundel die daarna vertraagt = unlimited.
// - unlimited: true: onbeperkt, eventueel met snelheidslimiet in de naam ("Unlimited (10 Mbps)").
// Landpagina: plannen voor precies dat land. Europa-pagina: hun "Europe (N areas)"-plannen. Asia/global niet.
//
//   node scripts/providers/choesim.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";

const FEED_URL = "https://choesim.com/plans.json";
const UA = "GBScoutBot/1.0";

let _feed = null;
function loadFeed() {
  _feed ||= (async () => {
    const res = await fetch(FEED_URL, { headers: { "user-agent": UA, accept: "application/json" } });
    if (!res.ok) throw new Error(`ChoEsim feed HTTP ${res.status}`);
    const json = await res.json();
    if (json.currency !== "USD") throw new Error(`ChoEsim feed currency ${json.currency}`);
    if (!Array.isArray(json.plans) || !json.plans.length) throw new Error("ChoEsim feed has no plans");
    return json.plans;
  })();
  return _feed;
}

const fmtGb = (gb) => (gb < 1 ? `${Math.round(gb * 1000)} MB` : `${gb} GB`);

function toPlan(p) {
  const price = Number(p.priceUsd);
  const days = Number(p.validityDays);
  if (p.pricePer !== "plan" || !(price > 0) || !(days > 0)) return null;
  const network = p.networks?.join(", ") || null;
  if (p.dataGb > 0) return { data_gb: Number(p.dataGb), unlimited: false, validity_days: days, price, plan_name: null, network };
  if (p.unlimited) {
    const cap = p.name.match(/Unlimited \(([^)]+)\)/)?.[1];
    return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: cap ? `Unlimited (${cap})` : null, network };
  }
  if (p.dataPerDayGb > 0) {
    const speed = p.afterLimit?.match(/slowed to ([\d.]+\s*[kM]bps)/i)?.[1];
    if (!speed) return null; // stopt na de daglimiet: niet vergelijkbaar
    return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: `Unlimited (${fmtGb(p.dataPerDayGb)}/day, then ${speed})`, network };
  }
  return null;
}

export async function fetchPlans(slug) {
  const europe = slug === "europe";
  const iso = ISO2[slug];
  if (!iso && !europe) throw new Error(`ChoEsim: no plans for region "${slug}"`);
  const feed = await loadFeed();
  const match = europe ? (p) => p.name.startsWith("Europe (") : (p) => p.coverage?.length === 1 && p.coverage[0] === iso;
  const plans = feed.filter(match).map(toPlan).filter(Boolean);
  if (!plans.length) throw new Error(`ChoEsim has no plan for "${slug}"`);
  return {
    provider: "choesim",
    slug,
    // Affiliate-link: /r/CODE zet hun cookie zelf. Met ?ref= op /country/xx/ valt de code weg, want die
    // pagina stuurt door naar /country/<naam>/ zonder de parameter.
    source_url: europe
      ? "https://choesim.com/regions/europe/?ref=ANTHONYS50" // /r/ stuurt een regiopad naar de homepage; hun script leest ?ref hier zelf
      : `https://choesim.com/r/ANTHONYS50?to=/country/${iso.toLowerCase()}/`,
    fetched_at: new Date().toISOString(),
    currency: "USD",
    plans,
  };
}

if (process.argv[1]?.endsWith("choesim.mjs")) {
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
