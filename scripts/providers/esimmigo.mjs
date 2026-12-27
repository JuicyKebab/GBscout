// eSIMMigo: prijzen uit de landpagina https://esimmigo.com/esims/<land> (Next.js, server-rendered).
//
// De JSON-LD ItemList toont maar een handvol plannen; de volledige lijst zit in de RSC-payload
// (self.__next_f) als groepen met varianten: { price, plan: { id, planName, validity, dataCap, dataUnit,
//   coverageType: LOCAL|REGIONAL|GLOBAL, coverages: [ISO2], dataType: TOTAL|DAILY|UNLIMITED,
//   prices: { USD, EUR? }, reducedSpeed (kbps na de limiet), capacityInfo, operators, available } }.
// - We nemen prices.USD (nooit zelf omrekenen); plannen zonder USD-prijs vallen weg.
// - TOTAL: vaste GB. DAILY: X GB/dag, daarna reducedSpeed = onbeperkt met vertraging.
// - UNLIMITED: capacityInfo "2GB/day high-speed, then speed is reduced to 5Mbps" = dagbundel met
//   vertraging; zonder daglimiet en zonder reducedSpeed = echt onbeperkt.
// Alleen coverageType LOCAL met precies ons land; regio- en globale plannen op de pagina overgeslagen.
// De /api/plans van de site vraagt een CSRF-token; die gebruiken we niet.
//
//   node scripts/providers/esimmigo.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";
import { sameCoverage } from "../lib/region.mjs";

const BASE = "https://esimmigo.com/esims";
const UA = "Mozilla/5.0 (compatible; GBScoutBot/1.0)";
const MIN_INTERVAL_MS = 1500;

let _last = 0;
async function getHtml(url) {
  const wait = _last + MIN_INTERVAL_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  _last = Date.now();
  const res = await fetch(url, { headers: { "user-agent": UA, accept: "text/html" }, redirect: "follow" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`eSIMMigo HTTP ${res.status} for ${url}`);
  return res.text();
}

function rscPayload(html) {
  return [...html.matchAll(/self\.__next_f\.push\(\[1,"(.*?)"\]\)<\/script>/gs)].map((m) => JSON.parse(`"${m[1]}"`)).join("");
}

// JSON-object vanaf positie s (op een "{"), met strings correct overgeslagen.
function objAt(src, s) {
  let depth = 0;
  let inStr = false;
  for (let i = s; i < src.length; i++) {
    const ch = src[i];
    if (inStr) {
      if (ch === "\\") i++;
      else if (ch === '"') inStr = false;
    } else if (ch === '"') inStr = true;
    else if (ch === "{" || ch === "[") depth++;
    else if (ch === "}" || ch === "]") {
      if (--depth === 0) return JSON.parse(src.slice(s, i + 1));
    }
  }
  return null;
}

function allPlans(rsc) {
  const byId = new Map();
  const key = '"plan":{"id":';
  for (let i = rsc.indexOf(key); i > -1; i = rsc.indexOf(key, i + 1)) {
    try {
      const p = objAt(rsc, i + 7);
      if (p?.id) byId.set(p.id, p);
    } catch {}
  }
  return [...byId.values()];
}

const kbps = (k) => (k >= 1000 ? `${+(k / 1000).toFixed(1)} Mbps` : `${k} kbps`);
const fmtGb = (gb) => (gb < 1 ? `${Math.round(gb * 1000)} MB` : `${gb} GB`);
const toGb = (n, unit) => (/^MB$/i.test(unit) ? Number(n) / 1000 : Number(n));

function toPlan(p) {
  const price = Number(p.prices?.USD);
  const days = Number(p.validity);
  if (!(price > 0) || !(days > 0) || p.available === false) return null;
  if (p.hasLocalNumber || /\b(mins?|minutes|sms|voice|calls?)\b/i.test(p.planName || "")) return null;
  const network = (p.operators || []).filter(Boolean).join(", ") || null;
  const slow = Number(p.reducedSpeed) > 0 ? kbps(Number(p.reducedSpeed)) : null;
  if (p.dataType === "TOTAL") {
    const gb = toGb(p.dataCap, p.dataUnit);
    if (!(gb > 0)) return null;
    return { data_gb: gb, unlimited: false, validity_days: days, price, plan_name: null, network };
  }
  if (p.dataType === "DAILY") {
    const gb = toGb(p.dataCap, p.dataUnit);
    if (!(gb > 0) || !slow) return null; // stopt na de daglimiet: niet vergelijkbaar
    return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: `Unlimited (${fmtGb(gb)}/day, then ${slow})`, network };
  }
  if (p.dataType === "UNLIMITED") {
    const m = String(p.capacityInfo || "").match(/([\d.]+)\s*(GB|MB)\/day high-speed/i);
    if (m && slow) {
      return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: `Unlimited (${fmtGb(toGb(m[1], m[2]))}/day, then ${slow})`, network };
    }
    if (!m && !slow) return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: null, network };
    return null; // onduidelijke beperking: liever weglaten dan fout vergelijken
  }
  return null;
}

export async function fetchPlans(slug) {
  const iso = ISO2[slug];
  if (!iso && slug !== "balkans") throw new Error(`eSIMMigo: no single-country plans for region "${slug}"`);
  const url = `${BASE}/${slug}`;
  const link = `${url}?partner=gbscout`; // affiliate-ID (10%, 30 dagen); fetch blijft zonder
  const html = await getHtml(url);
  if (!html) throw new Error(`eSIMMigo has no page for "${slug}" (${url})`);
  const all = allPlans(rscPayload(html));
  if (!all.length) throw new Error(`eSIMMigo: no plan data found on ${url}`);
  if (!iso) {
    const region = sameCoverage(all.filter((p) => p.coverageType === "REGIONAL" && /^balkans-/.test(p.slug)).map((p) => ({ plan: toPlan(p), countries: p.coverages })));
    if (!region) throw new Error(`eSIMMigo has no regional plan for "${slug}"`);
    return { provider: "esimmigo", slug, source_url: link, fetched_at: new Date().toISOString(), currency: "USD", ...region };
  }
  const seen = new Set();
  const plans = [];
  for (const p of all) {
    if (p.coverageType !== "LOCAL" || p.coverages?.length !== 1 || p.coverages[0] !== iso) continue;
    const plan = toPlan(p);
    if (!plan) continue;
    const k = JSON.stringify(plan);
    if (seen.has(k)) continue;
    seen.add(k);
    plans.push(plan);
  }
  if (!plans.length) throw new Error(`eSIMMigo has no single-country plan for "${slug}"`);
  return { provider: "esimmigo", slug, source_url: link, fetched_at: new Date().toISOString(), currency: "USD", plans };
}

if (process.argv[1]?.endsWith("esimmigo.mjs")) {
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
