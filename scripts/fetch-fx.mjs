// Haalt de ECB-referentiekoers EUR/USD op en schrijft data/fx.json. Alleen voor de weergave van de
// Duitse pagina's (prijzen in euro); rangschikking en opgeslagen prijzen blijven in USD.
// Mislukt het ophalen, dan blijft het vorige bestand staan (de pagina toont de datum van de koers).
//
//   node scripts/fetch-fx.mjs
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "fx.json");
const SOURCE = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml";

try {
  const res = await fetch(SOURCE, { headers: { "user-agent": "GBScoutBot/1.0" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const xml = await res.text();
  const date = xml.match(/time=['"](\d{4}-\d{2}-\d{2})['"]/)?.[1];
  const rate = Number(xml.match(/currency=['"]USD['"]\s+rate=['"]([\d.]+)['"]/)?.[1]);
  if (!date || !(rate > 0.5 && rate < 2)) throw new Error("no USD rate in ECB feed");
  await fs.writeFile(OUT, JSON.stringify({ base: "EUR", usd_per_eur: rate, date, source: SOURCE }, null, 2) + "\n");
  console.log(`fx: 1 EUR = ${rate} USD (${date})`);
} catch (e) {
  console.error(`fx: kept previous data/fx.json (${e.message})`);
}
