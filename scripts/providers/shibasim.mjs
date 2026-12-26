// shibaSIM: prijzen uit hun publieke planfeed (mail Ha, 26 dec 2026). Opname afgesproken in ruil
// voor een gewone link vanaf shibasim.net/en/partners naar /providers/shibasim.
//
// Feed: [{ planId, planName, validity, dataCap, dataUnit: "GB", dataCapPer?: "day", prices: { USD },
// link, coverages: [{ code: ISO2 }], afterAllowance?: throttled|stops|unrestricted }]. Alleen USD.
// De feed-URL met ?ref=gbscout zet onze code in elke plan-link (10%, 30 dagen cookie). Hij is
// publiek en wordt één keer per run opgehaald voor alle bestemmingen.
//
//   node scripts/providers/shibasim.mjs japan
import { readFile } from "node:fs/promises";
import { ISO2 } from "../../lib/iso2.mjs";

const FEED_URL = process.env.SHIBASIM_FEED_URL || "https://shibasim.net/api/plans/feed?ref=gbscout";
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
      const res = await fetch(FEED_URL, { headers: { "user-agent": UA, accept: "application/json" } });
      if (!res.ok) throw new Error(`shibaSIM feed HTTP ${res.status}`);
      json = await res.json();
    }
    const plans = Array.isArray(json) ? json : json.plans;
    if (!Array.isArray(plans) || !plans.length) throw new Error("shibaSIM feed has no plans");
    return plans;
  })();
  return _feed;
}

const gb = (amount, unit) => (String(unit).toUpperCase() === "MB" ? +(amount / 1000).toFixed(2) : Number(amount));

// Alleen plannen voor precies dit ene land; regioplannen (Europe, Asia...) nemen we niet mee.
function pick(plans, slug) {
  const iso = ISO2[slug];
  if (!iso) return [];
  return plans.filter((p) => p.coverages?.length === 1 && p.coverages[0].code === iso);
}

export async function fetchPlans(slug) {
  const feed = await loadFeed();
  const matched = pick(feed, slug);
  if (!matched.length) throw new Error(`shibaSIM has no plan for "${slug}"`);

  const plans = [];
  for (const p of matched) {
    const price = Number(p.prices?.[CURRENCY]);
    if (!(price > 0)) continue;
    let unlimited = false;
    let name = null;
    if (p.dataCapPer) {
      // Dagbundel die stopt na de daglimiet: geen totaal en geen unlimited, dus niet vergelijkbaar.
      if (p.afterAllowance === "stops") continue;
      unlimited = true;
      const after = p.afterAllowanceKbps > 0
        ? `, then ${p.afterAllowanceKbps >= 1000 ? `${+(p.afterAllowanceKbps / 1000).toFixed(1)} Mbps` : `${p.afterAllowanceKbps} kbps`}`
        : "";
      name = `Unlimited (${gb(p.dataCap, p.dataUnit)} GB/${p.dataCapPer}${after})`;
    }
    plans.push({
      data_gb: unlimited ? null : gb(p.dataCap, p.dataUnit),
      unlimited,
      validity_days: Number(p.validity),
      price,
      plan_name: name,
      network: p.coverages?.[0]?.networks?.map((n) => n.name).join(", ") || null,
    });
  }
  return {
    provider: "shibasim",
    slug,
    // Landpagina met onze code: ?ref zet een cookie van 30 dagen en stuurt door naar /en/plans/<land>.
    source_url: `https://shibasim.net/en/plans/${ISO2[slug].toLowerCase()}?ref=gbscout`,
    fetched_at: new Date().toISOString(),
    currency: CURRENCY,
    plans,
  };
}

// CLI: node shibasim.mjs japan [italy ...]
if (process.argv[1]?.endsWith("shibasim.mjs")) {
  const slugs = process.argv.slice(2);
  if (!slugs.length) {
    console.error("usage: node shibasim.mjs <slug> [slug...]");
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
