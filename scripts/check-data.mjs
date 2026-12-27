// Veiligheidscontrole vóór een deploy: stopt (exit 1) als data/plans.json er verdacht dun uitziet.
// Zo zet een kapotte scraper nooit een bijna lege site live. De drempels staan bewust ruim onder
// de huidige stand (26 bestemmingen x 4 providers = 104 items).
import fs from "node:fs";

const MIN_ITEMS = 60;
const MIN_PROVIDERS = 3;
const MIN_DESTINATIONS = 15;
const MAX_AGE_DAYS = 3; // de nieuwste meting mag niet ouder zijn: anders is de ingest stilgevallen

const d = JSON.parse(fs.readFileSync("data/plans.json", "utf8"));
const items = d.items || [];
const providers = new Set(items.map((i) => i.provider));
const destinations = new Set(items.map((i) => i.slug));
const newest = Math.max(0, ...items.map((i) => new Date(i.fetched_at).getTime() || 0));
const ageDays = (Date.now() - newest) / 86400000;

const problems = [];
if (items.length < MIN_ITEMS) problems.push(`only ${items.length} items (min ${MIN_ITEMS})`);
if (providers.size < MIN_PROVIDERS) problems.push(`only ${providers.size} providers (min ${MIN_PROVIDERS})`);
if (destinations.size < MIN_DESTINATIONS) problems.push(`only ${destinations.size} destinations (min ${MIN_DESTINATIONS})`);
if (ageDays > MAX_AGE_DAYS) problems.push(`newest measurement is ${ageDays.toFixed(1)} days old (max ${MAX_AGE_DAYS})`);

console.log(`data check: ${items.length} items, ${providers.size} providers, ${destinations.size} destinations, newest ${ageDays.toFixed(1)} days old`);
// Per provider: valt een enkele scraper stil (Ubigi en Saily stonden eind november zo een week stil
// terwijl de rest gewoon doorliep), dan blokkeert dat de deploy niet, maar het moet wel zichtbaar zijn
// in de Actions-run. Hun items verdwijnen na de prune-termijn van de ingest (4 dagen) vanzelf.
const STALE_PROVIDER_DAYS = 2;
const newestBy = new Map();
for (const i of items) {
  const t = new Date(i.fetched_at).getTime() || 0;
  if (t > (newestBy.get(i.provider) || 0)) newestBy.set(i.provider, t);
}
for (const [p, t] of [...newestBy.entries()].sort()) {
  const age = (Date.now() - t) / 86400000;
  if (age > STALE_PROVIDER_DAYS) console.log(`::warning title=Stale provider::${p}: newest price is ${age.toFixed(1)} days old; its scraper is failing`);
}

// Providers die nu op hun laatst bekende prijzen draaien (zie `stale` in scripts/ingest.mjs).
const staleBy = new Map();
for (const i of d.stale || []) staleBy.set(i.provider, (staleBy.get(i.provider) || 0) + 1);
for (const [p, n] of [...staleBy.entries()].sort()) {
  const freshCount = items.filter((i) => i.provider === p).length;
  if (n > freshCount) console.log(`::warning title=Lapsed provider::${p}: ${n} destinations only have old prices (${freshCount} fresh); its pages show a notice`);
}

if (problems.length) {
  console.error("DATA CHECK FAILED:\n - " + problems.join("\n - "));
  process.exit(1);
}
