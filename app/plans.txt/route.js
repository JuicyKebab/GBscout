import { SITE, absoluteUrl } from "@/lib/site";
import { DESTINATIONS } from "@/lib/destinations";
import { getOffers, getDatasetMeta } from "@/lib/data";
import { providerName } from "@/lib/providers";
import { isoDay } from "@/lib/format";

// Platte-tekst feed van alle gepubliceerde eSIM-plannen, één per regel. Machineleesbaar pad voor
// AI-assistenten/crawlers die eerst /plans.txt proberen. Vereist voor output: "export" dat dit
// force-static is: wordt op build-tijd een statisch out/plans.txt bestand (reuse van lib/data.js).
export const dynamic = "force-static";

const clean = (v) => (v == null ? "" : String(v).replace(/[|\r\n]+/g, " ").trim());

export function GET() {
  const meta = getDatasetMeta();
  const lines = [];
  let count = 0;
  const slugs = [];

  for (const d of DESTINATIONS) {
    const o = getOffers(d.slug);
    if (!o.hasPage) continue;
    slugs.push(d.slug);
    const url = absoluteUrl(`/esim/${d.slug}`);
    const rows = [...o.fixed, ...o.unlimited];
    for (const r of rows) {
      const data = r.unlimited ? "unlimited" : `${r.dataGb} GB`;
      lines.push([
        providerName(r.provider),
        d.name,
        data,
        `${r.days} days`,
        `${o.currency} ${r.price.toFixed(2)}`,
        r.unlimited ? "" : `${o.currency} ${r.perGb.toFixed(2)}/GB`,
        clean(r.name),
        url,
      ].join(" | "));
      count++;
    }
  }

  const header = [
    `# ${SITE.name}: all published eSIM plans`,
    ``,
    `updated: ${isoDay(meta.generatedAt) || new Date().toISOString().slice(0, 10)}`,
    `plans: ${count}`,
    `destinations: ${slugs.length}`,
    `currency: ${SITE.currency} (prices are never converted between currencies)`,
    `source: official provider pages/APIs, checked daily; the provider always has the final word`,
    `only destinations with >= 2 providers with verified prices are published (the rest are noindex)`,
    `price history per destination via the MCP tool get_price_history (${SITE.url}/mcp)`,
    `columns (separated by |): provider | destination | data | validity | price | price per GB | plan name | link`,
    ``,
  ].join("\n");

  return new Response(header + lines.join("\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
