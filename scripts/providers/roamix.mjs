// Roamix: prijzen uit de landpagina https://roamix.app/<land>-esim (Next.js, server-rendered, prijzen in USD).
//
// Twee bronnen op dezelfde pagina, gekoppeld via plan-id:
// - JSON-LD ProductGroup.hasVariant: de prijzen zoals de site ze toont (offers.price, priceCurrency "USD").
//   Dagbundels staan erin per looptijd, met sku "<plan-id>-<N>d" (prijs voor N dagen, niet lineair).
// - RSC-payload (self.__next_f) "initialPlans": details per plan-id (locationCode, volume, dataType 1=vast /
//   2=dagbundel, fupPolicy = snelheid na de daglimiet, features.trueUnlimited, operators).
// Pay-as-you-go (sku "omni-..", Roamix Omni-tegoed) en regioplannen (locationCode != land) overgeslagen.
// /api/ staat in robots.txt op disallow; we lezen alleen de publieke HTML-pagina.
//
//   node scripts/providers/roamix.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";

const BASE = "https://roamix.app";
const UA = "Mozilla/5.0 (compatible; GBScoutBot/1.0)";
const PAGE = { china: "china-mainland", "hong-kong": "hong-kong-china", uae: "united-arab-emirates" };
const MIN_INTERVAL_MS = 1500;

let _last = 0;
async function getHtml(url) {
  const wait = _last + MIN_INTERVAL_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  _last = Date.now();
  const res = await fetch(url, { headers: { "user-agent": UA, accept: "text/html" }, redirect: "follow" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Roamix HTTP ${res.status} for ${url}`);
  return res.text();
}

function productGroup(html) {
  for (const m of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
    try {
      const j = JSON.parse(m[1]);
      if (j["@type"] === "ProductGroup") return j;
    } catch {}
  }
  return null;
}

function rscPlans(html) {
  const rsc = [...html.matchAll(/self\.__next_f\.push\(\[1,"(.*?)"\]\)<\/script>/gs)]
    .map((m) => JSON.parse(`"${m[1]}"`))
    .join("");
  const s = rsc.indexOf('"initialPlans":[');
  if (s < 0) return [];
  const start = rsc.indexOf("[", s);
  let depth = 0;
  let inStr = false;
  for (let i = start; i < rsc.length; i++) {
    const ch = rsc[i];
    if (inStr) {
      if (ch === "\\") i++;
      else if (ch === '"') inStr = false;
    } else if (ch === '"') inStr = true;
    else if (ch === "[" || ch === "{") depth++;
    else if (ch === "]" || ch === "}") {
      if (--depth === 0) return resolveRefs(JSON.parse(rsc.slice(start, i + 1)));
    }
  }
  return [];
}

// React dedupliceert herhaalde waarden als "$86:...:initialPlans:0:locationNetworkList": terugzetten.
function resolveRefs(arr) {
  const walk = (path) => path.split(":").reduce((o, k) => (o == null ? o : o[k]), arr);
  const fix = (v, seen = 0) => {
    if (typeof v === "string") {
      const m = v.match(/^\$[0-9a-f]+:.*?initialPlans:(.+)$/);
      return m && seen < 5 ? fix(walk(m[1]), seen + 1) : v;
    }
    if (Array.isArray(v)) return v.map((x) => fix(x, seen));
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x, seen)]));
    return v;
  };
  return fix(arr);
}

const GB = 2 ** 30;
const dailyLabel = (vol) => (vol < GB ? `${Math.round(vol / 2 ** 20)} MB` : `${+(vol / GB).toFixed(2)} GB`);
const fixedGb = (vol) => (vol < GB ? Math.round(vol / 2 ** 20) / 1000 : +(vol / GB).toFixed(2));
// "384 Kbps" / "384Kbps" / "1 Mbps" -> "384 kbps" / "1 Mbps"
function speed(s) {
  const m = String(s || "").match(/([\d.]+)\s*([kKmM])bps/);
  return m ? `${m[1]} ${m[2].toLowerCase() === "k" ? "kbps" : "Mbps"}` : null;
}

function toPlan(v, p) {
  const price = Number(v.offers?.price);
  if (v.offers?.priceCurrency !== "USD") throw new Error(`Roamix offer currency ${v.offers?.priceCurrency}`);
  if (!(price > 0)) return null;
  if (p.features?.voice || /calls|sms|texts/i.test(p.name)) return null; // bundels met bellen/sms
  const lists = Array.isArray(p.locationNetworkList) ? p.locationNetworkList : [];
  const ops = lists.flatMap((l) => (Array.isArray(l.operatorList) ? l.operatorList : []));
  const network = [...new Set(ops.map((o) => o.operatorName).filter(Boolean))].join(", ") || null;
  const nd = v.sku.match(/-(\d+)d$/);
  if (p.dataType === 2) {
    // Dagbundel: X per dag op volle snelheid, daarna fupPolicy tot de volgende dag.
    const days = nd ? Number(nd[1]) : Number(p.duration);
    const after = speed(p.fupPolicy || p.features?.reducedSpeed);
    if (!after || !(days > 0)) return null; // stopt na de daglimiet: niet vergelijkbaar
    return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: `Unlimited (${dailyLabel(p.volume)}/day, then ${after})`, network };
  }
  const days = Number(p.duration);
  if (!(days > 0)) return null;
  if (p.features?.trueUnlimited || /unlimited/i.test(p.name)) {
    const cap = p.features?.speedCapMbps || p.name.match(/Unlimited-(\d+)\s*Mbps/i)?.[1];
    return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: cap ? `Unlimited (${cap} Mbps)` : null, network };
  }
  const gb = fixedGb(p.volume);
  if (!(gb > 0)) return null;
  return { data_gb: gb, unlimited: false, validity_days: days, price, plan_name: null, network };
}

export async function fetchPlans(slug) {
  const iso = ISO2[slug];
  if (!iso) throw new Error(`Roamix: no single-country plans for region "${slug}"`);
  const url = `${BASE}/${PAGE[slug] || slug}-esim`;
  const html = await getHtml(url);
  if (!html) throw new Error(`Roamix has no page for "${slug}" (${url})`);
  const pg = productGroup(html);
  if (!pg?.hasVariant?.length) throw new Error(`Roamix: no JSON-LD plans on ${url}`);
  const byId = new Map(rscPlans(html).map((p) => [p.id, p]));
  if (!byId.size) throw new Error(`Roamix: plan details (initialPlans) not found on ${url}`);
  const plans = [];
  for (const v of pg.hasVariant) {
    if (String(v.sku).startsWith("omni-")) continue; // pay-as-you-go tegoed
    const p = byId.get(String(v.sku).replace(/-\d+d$/, ""));
    if (!p || p.locationCode !== iso || p.regional) continue;
    const plan = toPlan(v, p);
    if (plan) plans.push(plan);
  }
  if (!plans.length) throw new Error(`Roamix has no single-country plan for "${slug}"`);
  return { provider: "roamix", slug, source_url: url, fetched_at: new Date().toISOString(), currency: "USD", plans };
}

if (process.argv[1]?.endsWith("roamix.mjs")) {
  for (const s of process.argv.slice(2)) {
    try {
      const r = await fetchPlans(s);
      console.log(JSON.stringify({ ...r, plans: r.plans.length, sample: r.plans.slice(0, 4) }, null, 2));
    } catch (e) {
      console.error(e.message);
      process.exitCode = 1;
    }
  }
}
