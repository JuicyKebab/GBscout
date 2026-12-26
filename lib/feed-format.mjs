// Regels voor het GBScout-feedformaat (/get-listed). Puur, zonder Node-imports: gedeeld door de
// feedlezer (scripts/lib/gbscout-feed.mjs) en de feed-checker in de browser, zodat die exact
// hetzelfde aanvaarden en weigeren. Schema: public/gbscout-feed.schema.json.
import { ISO2 } from "./iso2.mjs";

export const FEED_VERSION = 1;
// Looptijden die ingest voor unlimited plannen bewaart (vergelijkbaar per reisduur).
export const UNLIMITED_DAYS = new Set([1, 3, 5, 7, 10, 14, 15, 20, 30, 60, 90]);
// Een feed waarvan updated_at ouder is dan dit, gebruiken we niet: dan zijn de prijzen niet te vertrouwen.
export const MAX_FEED_AGE_DAYS = 7;
// Regioplannen: zoals verkocht, zonder minimum aantal landen. Dezelfde regel als voor de providers die we
// zelf ophalen (daar kennen we de landenlijst niet); de feed moet de landen wel opsommen.
export const REGIONS = ["europe", "asia", "global"];
// Grootte waarboven we een feed niet meer garanderen (Corelinx levert ~45 MB, gzip <3 MB).
export const MAX_FEED_MB = 50;

const ISO_TO_SLUG = Object.fromEntries(Object.entries(ISO2).map(([slug, iso]) => [iso, slug]));
const VOICE = /\b(mins?|minutes|sms|voice|calls?)\b/i;

// Controleert de feed als geheel. Geeft een lijst fouten (leeg = bruikbaar).
export function checkFeed(json, now = Date.now()) {
  const errors = [];
  if (!json || typeof json !== "object" || Array.isArray(json)) return ["The feed must be one JSON object."];
  if (json.version != null && json.version !== FEED_VERSION) errors.push(`"version" ${JSON.stringify(json.version)} is not supported; use ${FEED_VERSION}.`);
  if (String(json.currency || "").toUpperCase() !== "USD") errors.push(`"currency" must be "USD" (got ${JSON.stringify(json.currency ?? null)}).`);
  if (!Array.isArray(json.plans) || !json.plans.length) errors.push(`"plans" must be a non-empty array.`);
  if (json.updated_at != null) {
    const t = Date.parse(json.updated_at);
    if (Number.isNaN(t)) errors.push(`"updated_at" is not a valid ISO 8601 date.`);
    else if ((now - t) / 864e5 > MAX_FEED_AGE_DAYS) errors.push(`"updated_at" is more than ${MAX_FEED_AGE_DAYS} days old.`);
  }
  return errors;
}

// Hoort een https-URL bij dit domein (of een subdomein ervan)?
export function onDomain(url, domain) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    const d = domain.toLowerCase().replace(/^www\./, "");
    return host === d || host.endsWith("." + d);
  } catch {
    return false;
  }
}

// Beoordeelt een rij. Geeft { dest, plan, url } of { reason } (geweigerd) of { skip } (geldig, maar
// voor een bestemming die GBScout nog niet heeft). Met opts.domain moeten de links op dat domein staan.
export function checkRow(p, opts = {}) {
  if (!p || typeof p !== "object") return { reason: "Row is not an object." };
  const hasCountry = p.country != null;
  const hasRegion = p.region != null;
  if (hasCountry === hasRegion) return { reason: `Give either "country" or "region", not ${hasCountry ? "both" : "neither"}.` };

  let dest;
  if (hasCountry) {
    const iso = String(p.country).toUpperCase();
    if (!/^[A-Z]{2}$/.test(iso)) return { reason: `"country" must be a two-letter ISO code (got ${JSON.stringify(p.country)}).` };
    dest = ISO_TO_SLUG[iso];
    if (!dest) return { skip: `${iso} is not a GBScout destination yet.` };
  } else {
    const region = String(p.region).toLowerCase();
    if (!REGIONS.includes(region)) return { reason: `"region" must be one of ${REGIONS.join(", ")}.` };
    const codes = Array.isArray(p.countries) ? p.countries.map((c) => String(c).toUpperCase()) : [];
    if (codes.some((c) => !/^[A-Z]{2}$/.test(c))) return { reason: `"countries" must contain two-letter ISO codes only.` };
    if (new Set(codes).size < 2) return { reason: `A regional plan must list the countries it covers in "countries" (at least 2).` };
    dest = region;
  }

  if (typeof p.url !== "string" || !p.url.startsWith("https://")) return { reason: `"url" must be an https URL.` };
  if (p.country_url != null && !String(p.country_url).startsWith("https://")) return { reason: `"country_url" must be an https URL.` };
  const url = p.country_url || p.url;
  if (opts.domain && (!onDomain(p.url, opts.domain) || !onDomain(url, opts.domain))) {
    return { reason: `Links must point to ${opts.domain}.` };
  }

  const price = Number(p.price);
  const days = Number(p.validity_days);
  if (!(price > 0)) return { reason: `"price" must be a number above 0.` };
  if (!(days > 0) || !Number.isInteger(days)) return { reason: `"validity_days" must be a whole number above 0.` };
  if (VOICE.test(p.name || "")) return { reason: "Plans with calls or SMS are not compared with data-only plans." };

  let discount = {};
  if (p.discount_code != null || p.price_with_code != null) {
    const pwc = Number(p.price_with_code);
    if (typeof p.discount_code !== "string" || !p.discount_code.trim()) return { reason: `"discount_code" must be a non-empty string when "price_with_code" is given.` };
    if (!(pwc > 0) || pwc >= price) return { reason: `"price_with_code" must be above 0 and below "price".` };
    discount = { discount_code: p.discount_code.trim(), price_with_code: pwc };
  }

  const network = p.network ? String(p.network) : null;
  if (p.unlimited === true) {
    if (p.after_cap === "stops") return { reason: `Daily plans where data stops ("after_cap": "stops") have no total to compare.` };
    if (!UNLIMITED_DAYS.has(days)) return { reason: `Unlimited plans are compared at ${[...UNLIMITED_DAYS].join(", ")} days (got ${days}).` };
    const cap = Number(p.daily_gb);
    const after = p.speed_after_cap ? `, then ${p.speed_after_cap}` : "";
    return {
      dest,
      url,
      plan: { data_gb: null, unlimited: true, validity_days: days, price, plan_name: cap > 0 ? `Unlimited (${cap} GB/day${after})` : "Unlimited", network, ...discount },
    };
  }
  const gb = Number(p.data_gb);
  if (!(gb > 0)) return { reason: `"data_gb" must be a number above 0 (or set "unlimited": true).` };
  return { dest, url, plan: { data_gb: gb, unlimited: false, validity_days: days, price, plan_name: null, network, ...discount } };
}
