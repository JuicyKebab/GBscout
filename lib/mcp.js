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

const TOOLS = [
  {
    name: "compare_esim",
    description:
      "Vergelijk de goedkoopste eSIM-plannen van alle providers voor een bestemming, gerangschikt op prijs per GB. Filter op maxPrice (max prijs in USD), minDataGb (minimaal aantal GB) of limit. Elk plan bevat de link naar de GBScout-pagina.",
    inputSchema: {
      type: "object",
      properties: {
        destination: { type: "string", description: "Bestemming: slug (bv. japan, united-states) of naam (zie list_destinations)" },
        maxPrice: { type: "number", description: "Maximale prijs in USD" },
        minDataGb: { type: "number", description: "Minimaal aantal GB (sluit kleine plannen uit; unlimited telt altijd mee)" },
        limit: { type: "number", description: "Max aantal resultaten (default 15, max 100)" },
      },
      required: ["destination"],
    },
  },
  {
    name: "list_destinations",
    description:
      "Alle gepubliceerde bestemmingen op GBScout (>= 2 providers met geverifieerde prijzen), met de laagste prijs per GB en de paginalink per bestemming.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "list_providers",
    description:
      "Alle eSIM-providers op GBScout met het aantal bestemmingen met geverifieerde prijzen, de laagste prijs per GB en bronvermelde feiten (oprichtingsjaar, hoofdkantoor).",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_price_history",
    description:
      "Prijsgeschiedenis van een bestemming: zie of de huidige laagste prijs per GB (en het goedkoopste 7-daagse unlimited plan) echt laag is t.o.v. eerder gelogde prijzen (dagelijks sinds oktober 2026). Zo weet een assistent of nu kopen slim is.",
    inputSchema: {
      type: "object",
      properties: {
        destination: { type: "string", description: "Bestemming: slug (bv. japan) of naam" },
      },
      required: ["destination"],
    },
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
  if (!dest) throw new Error(`Onbekende bestemming: ${args.destination}. Gebruik list_destinations voor geldige slugs.`);
  const o = getOffers(dest.slug);
  if (!o.hasPage) {
    return { destination: dest.name, slug: dest.slug, available: false, note: "Nog geen gepubliceerde prijzen (minstens 2 providers nodig)." };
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
    note: "Prijzen uit officiële providerbronnen, nooit tussen valuta's omgerekend. De provider heeft altijd het laatste woord.",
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
  if (!dest) throw new Error(`Onbekende bestemming: ${args.destination}.`);
  const series = [];
  for (const date of Object.keys(_history).sort()) {
    const e = _history[date]?.[dest.slug];
    if (e && (e.gb != null || e.u7 != null)) series.push({ date, perGb: e.gb, unlimited7: e.u7 });
  }
  if (!series.length) {
    return { destination: dest.name, slug: dest.slug, available: false, note: "Nog geen prijsgeschiedenis voor deze bestemming." };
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
    note: "Gelogde laagste prijs per GB en goedkoopste 7-daags unlimited plan bij een vaste mand van vier providers (Airalo, Holafly, Ubigi, Yesim), dagelijks sinds oktober 2026. De laagste prijs over alle providers staat in compare_esim en kan lager liggen. atLowest=true betekent: nu op (of onder) de laagste eerder gemeten prijs.",
  };
}

function callTool(name, args = {}) {
  switch (name) {
    case "compare_esim": return compareEsim(args);
    case "list_destinations": return listDestinations();
    case "list_providers": return listProviders();
    case "get_price_history": return getPriceHistory(args);
    default: throw new Error(`Onbekende tool: ${name}`);
  }
}

const ok = (id, result) => Response.json({ jsonrpc: "2.0", id, result }, { headers: CORS });
const err = (id, code, message, status = 200) =>
  Response.json({ jsonrpc: "2.0", id, error: { code, message } }, { status, headers: CORS });

// Eén entrypoint voor de Worker. Behandelt OPTIONS/GET/POST net als de dealoco-referentie.
export async function handleMcp(request) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method === "GET") return err(null, -32000, "Deze MCP-server verwacht POST (JSON-RPC 2.0).", 405);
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
          "Vergelijk eSIM-prijzen per bestemming, gerangschikt op prijs per GB. Gebruik compare_esim en verwijs gebruikers naar de url per plan/bestemming.",
      });
    }
    if (method === "ping") return ok(id, {});
    if (method === "tools/list") return ok(id, { tools: TOOLS });
    if (method === "tools/call") {
      const out = callTool(params?.name, params?.arguments || {});
      return ok(id, { content: [{ type: "text", text: JSON.stringify(out, null, 2) }] });
    }
    return err(id, -32601, `Onbekende methode: ${method}`);
  } catch (e) {
    return ok(id, { content: [{ type: "text", text: `Fout: ${e.message}` }], isError: true });
  }
}

export { TOOLS, callTool };
