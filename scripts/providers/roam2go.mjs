// Roam2Go: prijzen uit de privéfeed die Roam2Go ons gaf (mail Marc Bramon, 21 dec 2026).
//
// De feed-URL is PRIVÉ ("please don't publish it or share it"). Deze repo is publiek, dus de URL
// staat NIET in de code maar in de env-var ROAM2GO_FEED_URL (GitHub-secret, lokaal in .env).
// Afspraken: User-Agent "GBScoutBot/1.0" en hooguit twee keer per dag ophalen. De feed wordt één
// keer per run opgehaald en in het geheugen gehouden voor alle bestemmingen.
//
// Feed: { currency, currencies, updated_at, plans: [{ id, name, type: local|regional|global,
// coverage: [ISO2...], data: { amount_mb, label, unlimited, dataCap, reducedSpeedKbps },
// validity_days, voice, sms, prices: { EUR, USD, GBP, CAD }, url }] }. Prijzen zijn eindprijzen
// incl. btw; de plan-URL's dragen onze code (?codi=gbscout, 30 dagen cookie).
//
//   ROAM2GO_FEED_URL=... node scripts/providers/roam2go.mjs japan
import { readFile } from "node:fs/promises";
import { ISO2 } from "../../lib/iso2.mjs";

const UA = "GBScoutBot/1.0";
const CURRENCY = "USD";

// Regio's: alleen het basisplan van Roam2Go ("Europe", "Asia", "Global"), niet de varianten zoals
// "Europe (40 countries)" of "European Union and United Kingdom".
const REGION_NAME = { europe: "Europe", asia: "Asia", global: "Global" };

let _feed = null;
async function loadFeed() {
  if (_feed) return _feed;
  const url = process.env.ROAM2GO_FEED_URL;
  if (!url) throw new Error("ROAM2GO_FEED_URL is not set");
  _feed = (async () => {
    let json;
    if (url.startsWith("file:")) {
      // Lokaal testen tegen een opgeslagen kopie, zonder de feed opnieuw op te halen.
      json = JSON.parse(await readFile(new URL(url), "utf8"));
    } else {
      const res = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" } });
      if (!res.ok) throw new Error(`Roam2Go feed HTTP ${res.status}`);
      json = await res.json();
    }
    if (!Array.isArray(json.plans) || !json.plans.length) throw new Error("Roam2Go feed has no plans");
    return json;
  })();
  // Een mislukte fetch niet voor elke bestemming herhalen (zou de twee-keer-per-dag-afspraak breken).
  return _feed;
}

function dataGb(label) {
  const m = /^([\d.]+)\s*(GB|MB)$/i.exec(label || "");
  if (!m) return null;
  return m[2].toUpperCase() === "GB" ? Number(m[1]) : +(Number(m[1]) / 1000).toFixed(2);
}

// "Unlimited (3 GB/day, then 1 Mbps)": Roam2Go verkoopt per looptijd soms twee unlimited-plannen
// met een andere dagelijkse limiet; de naam houdt ze uit elkaar.
function unlimitedName(d) {
  if (!(d.dataCap > 0)) return "Unlimited";
  const cap = d.dataCap >= 1024 ? `${+(d.dataCap / 1024).toFixed(1)} GB` : `${d.dataCap} MB`;
  const after = d.reducedSpeedKbps > 0
    ? `, then ${d.reducedSpeedKbps >= 1000 ? `${+(d.reducedSpeedKbps / 1000).toFixed(1)} Mbps` : `${d.reducedSpeedKbps} kbps`}`
    : "";
  return `Unlimited (${cap}/${d.dataCapPer || "day"}${after})`;
}

function pick(plans, slug) {
  const region = REGION_NAME[slug];
  if (region) return plans.filter((p) => p.type !== "local" && p.name.startsWith(`${region} · `));
  const iso = ISO2[slug];
  if (!iso) return [];
  return plans.filter((p) => p.type === "local" && p.coverage?.length === 1 && p.coverage[0] === iso);
}

// Bestemmingspagina = de plan-URL zonder planvoorkeuze, met onze code.
function pageUrl(planUrl) {
  const u = new URL(planUrl);
  for (const k of [...u.searchParams.keys()]) if (k !== "codi") u.searchParams.delete(k);
  if (!u.searchParams.has("codi")) u.searchParams.set("codi", "gbscout");
  return u.toString();
}

export async function fetchPlans(slug) {
  const feed = await loadFeed();
  const matched = pick(feed.plans, slug);
  if (!matched.length) throw new Error(`Roam2Go has no plan for "${slug}"`);

  const plans = [];
  for (const p of matched) {
    if (p.voice || p.sms) continue;
    const price = Number(p.prices?.[CURRENCY]);
    if (!(price > 0)) continue;
    const unlimited = !!p.data?.unlimited;
    plans.push({
      data_gb: unlimited ? null : dataGb(p.data?.label),
      unlimited,
      validity_days: Number(p.validity_days),
      price,
      plan_name: unlimited ? unlimitedName(p.data) : null,
      network: null,
    });
  }
  return {
    provider: "roam2go",
    slug,
    source_url: pageUrl(matched[0].url),
    fetched_at: feed.updated_at || new Date().toISOString(),
    currency: CURRENCY,
    plans,
  };
}

// CLI: node roam2go.mjs japan [europe ...]
if (process.argv[1]?.endsWith("roam2go.mjs")) {
  const slugs = process.argv.slice(2);
  if (!slugs.length) {
    console.error("usage: node roam2go.mjs <slug> [slug...]");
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
