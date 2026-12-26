// Leest een provider-feed in het GBScout-formaat (zie /get-listed) en maakt er een fetchPlans van.
// Een nieuwe provider met zo'n feed = een bestand van drie regels in scripts/providers/:
//
//   import { makeFeedProvider } from "../lib/gbscout-feed.mjs";
//   export const { fetchPlans } = makeFeedProvider({
//     id: "example", feedUrl: process.env.EXAMPLE_FEED_URL || "https://example.com/gbscout-feed.json" });
//
// plus een regel in lib/providers.js. Staat buiten scripts/providers/, anders ziet ingest het als provider.
//
// Formaat (v1):
// { "provider": "Example", "currency": "USD", "updated_at": "2026-12-26T06:00:00Z", "plans": [
//   { "country": "JP", "data_gb": 10, "validity_days": 30, "price": 12.5, "network": "NTT Docomo", "url": "https://..." },
//   { "country": "JP", "unlimited": true, "daily_gb": 2, "after_cap": "slowed", "speed_after_cap": "512 kbps",
//     "validity_days": 7, "price": 9.9, "network": "SoftBank", "url": "https://..." } ] }
import { readFile } from "node:fs/promises";
import { ISO2 } from "../../lib/iso2.mjs";

const UA = "GBScoutBot/1.0";

// Haalt de feed op (http(s) of file:) en controleert de basis. Gooit bij een onbruikbare feed.
export async function loadFeed(feedUrl, label = "feed") {
  let json;
  if (feedUrl.startsWith("file:")) {
    json = JSON.parse(await readFile(new URL(feedUrl), "utf8"));
  } else {
    const res = await fetch(feedUrl, { headers: { "user-agent": UA, accept: "application/json" } });
    if (!res.ok) throw new Error(`${label} HTTP ${res.status}`);
    json = await res.json();
  }
  const currency = String(json.currency || "").toUpperCase();
  if (currency !== "USD") throw new Error(`${label}: currency must be USD, got "${json.currency}"`);
  if (!Array.isArray(json.plans) || !json.plans.length) throw new Error(`${label} has no plans`);
  return { currency, plans: json.plans };
}

// Zet een feedrij om naar het interne planformaat, of null als de rij niet vergelijkbaar is.
export function toPlan(p) {
  const price = Number(p.price);
  const days = Number(p.validity_days);
  if (!(price > 0) || !(days > 0) || !Number.isInteger(days)) return null;
  const unlimited = p.unlimited === true;
  if (unlimited) {
    // Stopt de data na de daglimiet, dan is het geen unlimited en zonder totaal niet te vergelijken.
    if (p.after_cap === "stops") return null;
    const cap = Number(p.daily_gb);
    const after = p.speed_after_cap ? `, then ${p.speed_after_cap}` : "";
    return {
      data_gb: null,
      unlimited: true,
      validity_days: days,
      price,
      plan_name: cap > 0 ? `Unlimited (${cap} GB/day${after})` : "Unlimited",
      network: p.network ? String(p.network) : null,
    };
  }
  const gb = Number(p.data_gb);
  if (!(gb > 0)) return null;
  return { data_gb: gb, unlimited: false, validity_days: days, price, plan_name: null, network: p.network ? String(p.network) : null };
}

export function makeFeedProvider({ id, feedUrl }) {
  let cached = null;
  const feed = () => (cached ||= loadFeed(feedUrl, id));

  async function fetchPlans(slug) {
    const iso = ISO2[slug];
    if (!iso) throw new Error(`${id}: no ISO code for "${slug}"`);
    const { currency, plans: rows } = await feed();
    const mine = rows.filter((p) => String(p.country || "").toUpperCase() === iso);
    const plans = mine.map(toPlan).filter(Boolean);
    if (!plans.length) throw new Error(`${id} has no usable plan for "${slug}"`);
    const url = mine.find((p) => typeof p.url === "string" && p.url.startsWith("https://"))?.url;
    if (!url) throw new Error(`${id}: no https url for "${slug}"`);
    return { provider: id, slug, source_url: url, fetched_at: new Date().toISOString(), currency, plans };
  }

  return { fetchPlans };
}
