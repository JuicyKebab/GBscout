// MCP-server voor GBScout (Streamable HTTP, stateless JSON-RPC 2.0 over POST). Hand-gerold,
// geen mcp-sdk -> geen edge/bundel-gedoe in de Cloudflare Worker. Omdat de site een statische
// Next-export is (output: "export") kan dit GEEN app/-route zijn; het leeft in worker.js, dat
// deze handler aanroept. Alle vergelijk-logica wordt hergebruikt uit lib/data.js (geen fs: de
// Worker voedt de dataset via provideDataset/provideFacts/provideHistory).
import { SITE } from "./site";
import { DESTINATIONS, getDestination, forName } from "./destinations";
import { PROVIDER_SLUGS, providerName, PROVIDERS } from "./providers";
import { getOffers, getProviderOverview, getFacts, getDatasetMeta, lapsedSince } from "./data";

export const PROTO = "2025-06-18";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Mcp-Session-Id, Mcp-Protocol-Version",
};

// Prijsgeschiedenis (datum -> slug -> {gb, u7}) wordt door de Worker ingevoed; zonder injectie leeg.
let _history = {};
export function provideHistory(h) {
  if (h) _history = h;
}

// Alle tools lezen alleen gepubliceerde GBScout-data: niets wijzigt, niets gaat naar derden.
const ro = (title) => ({ title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false });

const TOOLS = [
  {
    name: "compare_esim",
    description:
      "Compare the cheapest travel eSIM plans from all providers for one destination, ranked by price per GB. Filter with maxPrice (USD), minDataGb or limit. Each plan links to its GBScout comparison page.",
    inputSchema: {
      type: "object",
      properties: {
        destination: { type: "string", description: "Destination: slug (e.g. japan, united-states) or name (see list_destinations)" },
        maxPrice: { type: "number", description: "Maximum price in USD" },
        minDataGb: { type: "number", description: "Minimum data in GB (drops small plans; unlimited plans always count)" },
        limit: { type: "number", description: "Maximum number of plans to return (default 15, max 100)" },
      },
      required: ["destination"],
    },
    annotations: ro("Compare eSIM prices"),
  },
  {
    name: "list_destinations",
    description:
      "All destinations published on GBScout (at least 2 providers with checked prices), with the lowest price per GB and the page link for each.",
    inputSchema: { type: "object", properties: {} },
    annotations: ro("List destinations"),
  },
  {
    name: "list_providers",
    description:
      "All eSIM providers on GBScout, with the number of destinations that have checked prices, the lowest price per GB, and sourced facts (year founded, headquarters).",
    inputSchema: { type: "object", properties: {} },
    annotations: ro("List eSIM providers"),
  },
  {
    name: "get_price_history",
    description:
      "Price history for one destination: shows whether today's lowest price per GB (and the cheapest 7-day unlimited plan) is low compared with prices logged daily since October 2026, so an assistant can tell whether now is a good time to buy.",
    inputSchema: {
      type: "object",
      properties: {
        destination: { type: "string", description: "Destination: slug (e.g. japan) or name" },
      },
      required: ["destination"],
    },
    annotations: ro("Get price history"),
  },
];

// Bestemming vergevingsgezind oplossen: slug, naam, of vrije tekst ("United States", "usa-ish").
function resolveDestination(input) {
  if (!input) return null;
  const raw = String(input).trim();
  const direct = getDestination(raw);
  if (direct) return direct;
  const norm = raw.toLowerCase().replace(/\s+/g, "-");
  const bySlug = getDestination(norm);
  if (bySlug) return bySlug;
  const low = raw.toLowerCase();
  return (
    DESTINATIONS.find((d) => d.name.toLowerCase() === low) ||
    DESTINATIONS.find((d) => d.slug.replace(/-/g, " ") === low) ||
    DESTINATIONS.find((d) => d.name.toLowerCase().includes(low)) ||
    null
  );
}

function planUrl(slug) {
  return `${SITE.url}/esim/${slug}`;
}

function rowOut(r) {
  return {
    provider: providerName(r.provider),
    plan: r.name || undefined,
    network: r.network || undefined,
    dataGb: r.unlimited ? "unlimited" : r.dataGb,
    validityDays: r.days,
    price: r.price,
    currency: r.currency,
    perGb: r.unlimited ? undefined : Math.round(r.perGb * 100) / 100,
    perDay: Math.round(r.perDay * 100) / 100,
    url: planUrl(r.slug),
  };
}

function compareEsim(args) {
  const dest = resolveDestination(args.destination);
  if (!dest) throw new Error(`Unknown destination: ${args.destination}. Use list_destinations for valid slugs.`);
  const o = getOffers(dest.slug);
  if (!o.hasPage) {
    return { destination: dest.name, slug: dest.slug, available: false, note: "No published prices yet (at least 2 providers needed)." };
  }
  const minGb = Number(args.minDataGb) > 0 ? Number(args.minDataGb) : 0;
  const maxPrice = Number(args.maxPrice) > 0 ? Number(args.maxPrice) : Infinity;
  const limit = Math.min(Math.max(parseInt(args.limit) || 15, 1), 100);

  let rows = [...o.fixed, ...o.unlimited].filter((r) => r.price <= maxPrice);
  if (minGb > 0) rows = rows.filter((r) => r.unlimited || r.dataGb >= minGb);
  // Vaste plannen op prijs/GB, unlimited daarna op prijs; goedkoopste bovenaan.
  rows.sort((a, b) => {
    if (a.unlimited !== b.unlimited) return a.unlimited ? 1 : -1;
    if (!a.unlimited) return a.perGb - b.perGb || a.price - b.price;
    return a.days - b.days || a.price - b.price;
  });

  return {
    destination: dest.name,
    slug: dest.slug,
    currency: o.currency,
    checkedAt: o.fetchedAt,
    providers: o.providers.map(providerName),
    count: rows.length,
    returned: Math.min(rows.length, limit),
    page: planUrl(dest.slug),
    plans: rows.slice(0, limit).map(rowOut),
    note: "Prices come from official provider sources and are never converted between currencies. The provider always has the final word.",
  };
}

function listDestinations() {
  const items = [];
  for (const d of DESTINATIONS) {
    const o = getOffers(d.slug);
    if (!o.hasPage) continue;
    const l = o.verdicts.lowestPerGb;
    items.push({
      slug: d.slug,
      name: d.name,
      type: d.type,
      providers: o.providers.length,
      lowestPerGb: l ? Math.round(l.perGb * 100) / 100 : undefined,
      lowestPerGbProvider: l ? providerName(l.provider) : undefined,
      currency: o.currency,
      checkedAt: o.fetchedAt,
      url: planUrl(d.slug),
    });
  }
  items.sort((a, b) => (a.lowestPerGb ?? Infinity) - (b.lowestPerGb ?? Infinity));
  return { count: items.length, currency: SITE.currency, destinations: items };
}

function listProviders() {
  const facts = getFacts();
  const out = PROVIDER_SLUGS.map((slug) => {
    const ov = getProviderOverview(slug);
    const f = facts[slug] || {};
    return {
      slug,
      name: providerName(slug),
      site: PROVIDERS[slug]?.site,
      destinationsWithData: ov.destinations,
      lowestPerGb: ov.lowestPerGb ? Math.round(ov.lowestPerGb.bestPerGb * 100) / 100 : undefined,
      lowestPerGbDestination: ov.lowestPerGb ? ov.lowestPerGb.name : undefined,
      currency: ov.currency,
      pricesNotRefreshedSince: lapsedSince(slug) || undefined, // dan zijn dit de laatst bekende prijzen
      sellsFixedPlans: ov.hasFixed,
      sellsUnlimited: ov.hasUnlimited,
      foundedYear: f.founded_year?.value,
      hqCountry: f.hq_country?.value,
    };
  });
  out.sort((a, b) => b.destinationsWithData - a.destinationsWithData);
  return { count: out.length, providers: out };
}

function getPriceHistory(args) {
  const dest = resolveDestination(args.destination);
  if (!dest) throw new Error(`Unknown destination: ${args.destination}.`);
  const series = [];
  for (const date of Object.keys(_history).sort()) {
    const e = _history[date]?.[dest.slug];
    if (e && (e.gb != null || e.u7 != null)) series.push({ date, perGb: e.gb, unlimited7: e.u7 });
  }
  if (!series.length) {
    return { destination: dest.name, slug: dest.slug, available: false, note: "No price history for this destination yet." };
  }
  const gbVals = series.map((p) => p.perGb).filter((v) => v != null);
  const u7Vals = series.map((p) => p.unlimited7).filter((v) => v != null);
  const last = series[series.length - 1];
  const stat = (vals, cur) => (vals.length ? { min: Math.min(...vals), max: Math.max(...vals), current: cur, atLowest: cur != null && cur <= Math.min(...vals) + 1e-9 } : null);

  return {
    destination: dest.name,
    slug: dest.slug,
    currency: SITE.currency,
    points: series.length,
    firstLogged: series[0].date,
    lastLogged: last.date,
    perGb: stat(gbVals, last.perGb),
    unlimited7: stat(u7Vals, last.unlimited7),
    recent: series.slice(-14),
    page: planUrl(dest.slug),
    note: "Logged lowest price per GB and cheapest 7-day unlimited plan across a fixed basket of four providers (Airalo, Holafly, Ubigi, Yesim), daily since October 2026. The lowest price across all providers is in compare_esim and can be lower. atLowest=true means: now at (or below) the lowest price measured before.",
  };
}

function callTool(name, args = {}) {
  switch (name) {
    case "compare_esim": return compareEsim(args);
    case "list_destinations": return listDestinations();
    case "list_providers": return listProviders();
    case "get_price_history": return getPriceHistory(args);
    default: throw new Error(`Unknown tool: ${name}`);
  }
}

const ok = (id, result) => Response.json({ jsonrpc: "2.0", id, result }, { headers: CORS });
const err = (id, code, message, status = 200) =>
  Response.json({ jsonrpc: "2.0", id, error: { code, message } }, { status, headers: CORS });

// Eén entrypoint voor de Worker. Behandelt OPTIONS/GET/POST net als de dealoco-referentie.
export async function handleMcp(request) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method === "GET") return err(null, -32000, "This MCP server expects POST (JSON-RPC 2.0).", 405);
  if (request.method !== "POST") return err(null, -32000, "Method not allowed", 405);

  let msg;
  try {
    msg = await request.json();
  } catch {
    return err(null, -32700, "Parse error");
  }
  const { id = null, method, params } = msg || {};

  if (typeof method === "string" && method.startsWith("notifications/")) {
    return new Response(null, { status: 202, headers: CORS });
  }

  try {
    if (method === "initialize") {
      return ok(id, {
        protocolVersion: params?.protocolVersion || PROTO,
        capabilities: { tools: {} },
        serverInfo: { name: "gbscout", version: "1.0.0" },
        instructions:
          "Compare travel eSIM prices per destination, ranked by price per GB. Use compare_esim and point users to the url given for each plan or destination.",
      });
    }
    if (method === "ping") return ok(id, {});
    if (method === "tools/list") return ok(id, { tools: TOOLS });
    if (method === "tools/call") {
      const out = callTool(params?.name, params?.arguments || {});
      return ok(id, { content: [{ type: "text", text: JSON.stringify(out, null, 2) }] });
    }
    return err(id, -32601, `Unknown method: ${method}`);
  } catch (e) {
    return ok(id, { content: [{ type: "text", text: `Error: ${e.message}` }], isError: true });
  }
}

export { TOOLS, callTool };
