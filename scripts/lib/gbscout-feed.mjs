// Leest een provider-feed in het GBScout-formaat (zie /get-listed en public/gbscout-feed.schema.json)
// en maakt er een fetchPlans van. De regels zelf staan in lib/feed-format.mjs, gedeeld met de
// feed-checker op /get-listed. Een nieuwe provider met zo'n feed = een bestand van drie regels in
// scripts/providers/:
//
//   import { makeFeedProvider } from "../lib/gbscout-feed.mjs";
//   export const { fetchPlans } = makeFeedProvider({ id: "example", domain: "example.com",
//     feedUrl: process.env.EXAMPLE_FEED_URL || "https://example.com/gbscout-feed.json" });
//
// domain is verplicht: de feed en alle koop-links moeten op het eigen domein van de provider staan,
// zodat niemand anders (reseller, namaak, concurrent) prijzen namens een merk kan aanleveren.
//
// plus een regel in lib/providers.js. Staat buiten scripts/providers/, anders ziet ingest het als provider.
import { readFile } from "node:fs/promises";
import { checkFeed, checkRow, onDomain } from "../../lib/feed-format.mjs";

const UA = "GBScoutBot/1.0";

export async function loadFeed(feedUrl, label = "feed", domain) {
  if (!feedUrl.startsWith("file:") && !onDomain(feedUrl, domain)) throw new Error(`${label}: feed URL is not on ${domain}`);
  let json;
  if (feedUrl.startsWith("file:")) {
    json = JSON.parse(await readFile(new URL(feedUrl), "utf8"));
  } else {
    const res = await fetch(feedUrl, { headers: { "user-agent": UA, accept: "application/json" } });
    if (!res.ok) throw new Error(`${label} HTTP ${res.status}`);
    json = await res.json();
  }
  const errors = checkFeed(json);
  if (errors.length) throw new Error(`${label}: ${errors.join(" ")}`);
  // Elke rij een keer beoordelen; per bestemming bewaren.
  const byDest = new Map();
  for (const row of json.plans) {
    const r = checkRow(row, { domain });
    if (!r.plan) continue;
    if (!byDest.has(r.dest)) byDest.set(r.dest, { plans: [], url: r.url });
    byDest.get(r.dest).plans.push(r.plan);
  }
  return byDest;
}

export function makeFeedProvider({ id, feedUrl, domain }) {
  if (!domain) throw new Error(`${id}: makeFeedProvider needs the provider's own domain`);
  let cached = null;
  const feed = () => (cached ||= loadFeed(feedUrl, id, domain));

  async function fetchPlans(slug) {
    const hit = (await feed()).get(slug);
    if (!hit) throw new Error(`${id} has no usable plan for "${slug}"`);
    return { provider: id, slug, source_url: hit.url, fetched_at: new Date().toISOString(), currency: "USD", plans: hit.plans };
  }

  return { fetchPlans };
}
