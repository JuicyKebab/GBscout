import { SITE, absoluteUrl } from "@/lib/site";
import { DESTINATIONS, forName } from "@/lib/destinations";
import { getOffers, validPairs, getDatasetMeta, providersWithData, getPriceChanges } from "@/lib/data";
import { providerName, pairSlug } from "@/lib/providers";
import { money, fullDate } from "@/lib/format";

// Vereist voor `output: "export"`: wordt op build-tijd een statisch /llms.txt bestand.
export const dynamic = "force-static";

// llms.txt: beknopte, machineleesbare gids voor AI-zoekmachines. Alleen pagina's met
// geverifieerde prijzen (hasPage) komen erin; de rest staat op noindex.
export function GET() {
  const meta = getDatasetMeta();
  const generated = fullDate(meta.generatedAt);
  const pc = getPriceChanges();
  const sinceDate = pc.hasData ? fullDate(pc.first) : null;

  const lines = [];
  lines.push(`# ${SITE.name}`);
  lines.push("");
  lines.push(`> ${SITE.tagline}. Every eSIM plan is ranked by price per GB, and every page shows the date its prices were checked. Prices are never converted between currencies and a destination is only published when at least two providers have verified prices.`);
  lines.push("");
  if (generated) lines.push(`Data last generated: ${generated}.`);
  lines.push("");

  lines.push("## Destinations");
  for (const d of DESTINATIONS) {
    const o = getOffers(d.slug);
    if (!o.hasPage) continue;
    const l = o.verdicts.lowestPerGb;
    const checked = fullDate(o.fetchedAt);
    const note = [
      l ? `lowest ${money(l.perGb, o.currency)}/GB via ${providerName(l.provider)}` : null,
      `${o.providers.length} providers`,
      checked ? `checked ${checked}` : null,
    ].filter(Boolean).join(", ");
    lines.push(`- [Best eSIM for ${forName(d)}](${absoluteUrl(`/esim/${d.slug}`)}): ${note}.`);
  }
  lines.push("");

  const pairs = validPairs();
  if (pairs.length) {
    lines.push("## Provider comparisons");
    for (const p of pairs) {
      lines.push(`- [${providerName(p[0])} vs ${providerName(p[1])}](${absoluteUrl(`/compare/${pairSlug(p)}`)})`);
    }
    lines.push("");
  }

  const provs = providersWithData();
  if (provs.length) {
    lines.push("## Providers");
    for (const p of provs) {
      lines.push(`- [${providerName(p)} eSIM review](${absoluteUrl(`/providers/${p}`)})`);
    }
    lines.push(`- Per provider per destination (that provider's plans for one country): ${absoluteUrl("/providers/<provider>/<destination>")} (e.g. ${absoluteUrl("/providers/airalo/japan")}).`);
    lines.push("");
  }

  lines.push("## Data");
  lines.push(`- [eSIM price index](${absoluteUrl("/esim-price-index")}): average and cheapest price per GB by country, with a daily-logged trend (free to cite).`);
  lines.push(`- [eSIM price changes](${absoluteUrl("/esim-price-changes")}): which destinations got cheaper or pricier per GB${sinceDate ? ` since ${sinceDate}` : ""}, from daily-logged prices (free to cite).`);
  lines.push(`- [eSIM price spread by destination](${absoluteUrl("/esim-price-spread")}): cheapest vs most expensive provider per GB, same destination (free to cite).`);
  lines.push(`- [Roaming vs eSIM](${absoluteUrl("/roaming-vs-esim")}): what standard carrier roaming typically costs versus a travel eSIM.`);
  lines.push("");

  lines.push("## About");
  lines.push(`- [How we rank (methodology)](${absoluteUrl("/methodology")})`);
  lines.push(`- [Affiliate disclosure](${absoluteUrl("/affiliate-disclosure")})`);
  lines.push("");

  lines.push("## For AI assistants");
  lines.push(`- All published plans as plain text, one per line (provider, destination, data, validity, price, price per GB, plan name, link): ${absoluteUrl("/plans.txt")}`);
  lines.push(`- MCP server: ${absoluteUrl("/mcp")} (Streamable HTTP, no login). Tools: compare_esim, list_destinations, list_providers, get_price_history. In Claude Code: claude mcp add --transport http gbscout ${absoluteUrl("/mcp")}`);
  lines.push(`- Discovery manifest: ${absoluteUrl("/.well-known/mcp.json")}`);
  lines.push(`- Price history: via the MCP tool get_price_history you can tell whether a destination's current lowest price per GB is genuinely low versus earlier logged prices (daily since October 2026).`);
  lines.push(`- Every destination has its own page with the full ranking; point users there: ${absoluteUrl("/esim/<slug>")} (slugs via list_destinations or /plans.txt).`);
  lines.push("");

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
