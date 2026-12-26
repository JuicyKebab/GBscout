// RedSim: prijzen uit de server-HTML van hun landpagina's, bv. https://redsim.app/japan-esim
// (Next.js; robots.txt staat alles toe behalve /api, /checkout e.d.).
//
// De pagina streamt de pakketten mee in de RSC-payload (self.__next_f.push). Daarin staan objecten
//   {"id":"<uuid>","slug":"JP_10_30_IIJ","title":"Japan 10GB 30Days (IIJ)","dataAmount":"10 GB","dataMb":10240,
//    "validityDays":30,"price":"11.40","currency":"USD","type":"local"|"regional","isUnlimited":false,
//    "isFairUsagePolicy":..,"fairUsagePolicy":"Lower speed rate of 1 Mbps after 1 GB usage per day.",
//    "noDailyLimit":..,"countryCode":"JP","coverage":["JP"],"voiceMinutes":0,"smsCount":0,"operator":"au",..}
// Het aantal "local"-pakketten klopt met offerCount in de JSON-LD AggregateOffer van dezelfde pagina.
// - Valuta: de site toont standaard USD; currency per pakket wordt gecontroleerd.
// - Dagbundels ("1GB/Day FUP1Mbps", geen isUnlimited) vertragen na de daglimiet = onbeperkt.
// - Regiopakketten (type "regional", meerdere landen) en pakketten met bellen/sms slaan we over.
// - compare/<land>-esim is hun vergelijkingspagina met maar 6 plannen; we gebruiken de volledige landpagina.
//
//   node scripts/providers/redsim.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";

const BASE = "https://redsim.app";
const UA = "Mozilla/5.0 (compatible; GBScoutBot/1.0)";
const PAGE = { uae: "united-arab-emirates" };

function flight(html) {
  let s = "";
  for (const m of html.matchAll(/self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g)) s += JSON.parse(`"${m[1]}"`);
  return s;
}

function packages(s) {
  const out = new Map();
  const re = /\{"id":"[0-9a-f-]{36}","slug":"/g;
  let m;
  while ((m = re.exec(s))) {
    let depth = 0;
    let i = m.index;
    let inStr = false;
    for (; i < s.length; i++) {
      const c = s[i];
      if (inStr) {
        if (c === "\\") i++;
        else if (c === '"') inStr = false;
      } else if (c === '"') inStr = true;
      else if (c === "{") depth++;
      else if (c === "}" && !--depth) break;
    }
    try {
      const o = JSON.parse(s.slice(m.index, i + 1));
      out.set(o.id, o);
    } catch {
      // onvolledig object: overslaan
    }
  }
  return [...out.values()];
}

function toGb(p) {
  const m = String(p.dataAmount || "").match(/^([\d.]+)\s*(MB|GB|TB)$/i);
  if (m) {
    const n = Number(m[1]);
    const u = m[2].toUpperCase();
    return Math.round((u === "MB" ? n / 1000 : u === "TB" ? n * 1000 : n) * 1000) / 1000;
  }
  return p.dataMb > 0 ? Math.round((p.dataMb / 1024) * 1000) / 1000 : null;
}
const fmtGb = (gb) => (gb < 1 ? `${Math.round(gb * 1000)} MB` : `${gb} GB`);
const fmtSpeed = (n, u) => `${n} ${/^m/i.test(u) ? "Mbps" : "kbps"}`;

function toPlan(p) {
  const price = Number(p.price);
  const days = Number(p.validityDays ?? p.validity);
  if (!(price > 0) || !(days > 0) || p.isEnabled === false) return null;
  if (p.voiceMinutes > 0 || p.smsCount > 0) return null;
  const network = p.operator || null;
  const fup = String(p.fairUsagePolicy || "");
  if (p.isUnlimited) {
    const cap = fup.match(/up to ([\d.]+)\s*GB\s*(?:\/|a |per )day/i);
    const speed = fup.match(/([\d.]+)\s*(Kbps|Mbps)/i);
    const plan_name = cap && !p.noDailyLimit
      ? `Unlimited (${cap[1]} GB/day, then ${speed ? fmtSpeed(speed[1], speed[2]) : "reduced speed"})`
      : null;
    return { data_gb: null, unlimited: true, validity_days: days, price, plan_name, network };
  }
  const gb = toGb(p);
  if (!(gb > 0)) return null;
  const daily = fup.match(/Lower speed rate of ([\d.]+)\s*(Kbps|Mbps) after .* per day/i);
  if (p.isFairUsagePolicy && daily) {
    return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: `Unlimited (${fmtGb(gb)}/day, then ${fmtSpeed(daily[1], daily[2])})`, network };
  }
  if (p.isFairUsagePolicy && /per day|\/day/i.test(fup + p.title)) return null; // onbekende dagregel
  return { data_gb: gb, unlimited: false, validity_days: days, price, plan_name: null, network };
}

const _pages = new Map();
function loadPage(page) {
  if (!_pages.has(page)) {
    _pages.set(page, (async () => {
      const url = `${BASE}/${page}-esim`;
      const res = await fetch(url, { headers: { "user-agent": UA, accept: "text/html" }, redirect: "manual", signal: AbortSignal.timeout(60_000) });
      if (res.status === 404 || res.status === 410 || (res.status >= 300 && res.status < 400)) throw new Error(`RedSim has no page for "${page}" (HTTP ${res.status})`);
      if (!res.ok) throw new Error(`RedSim page HTTP ${res.status} for ${url}`);
      const html = await res.text();
      const pkgs = packages(flight(html));
      if (!pkgs.length && /No plans available right now/i.test(html)) throw new Error(`RedSim has no plans for "${page}" right now`);
      if (!pkgs.length) throw new Error("RedSim page has no package data (markup changed)");
      return pkgs;
    })());
  }
  return _pages.get(page);
}

export async function fetchPlans(slug) {
  const iso = ISO2[slug];
  if (!iso) throw new Error(`RedSim: no single-country plans for region "${slug}"`);
  const page = PAGE[slug] || slug;
  const pkgs = await loadPage(page);
  const best = new Map();
  for (const p of pkgs) {
    if (p.type !== "local" || p.countryCode !== iso) continue;
    if (Array.isArray(p.coverage) && (p.coverage.length !== 1 || p.coverage[0] !== iso)) continue;
    if (p.currency !== "USD") throw new Error(`RedSim package currency ${p.currency}`);
    const plan = toPlan(p);
    if (!plan) continue;
    const key = `${plan.data_gb}|${plan.unlimited}|${plan.validity_days}|${plan.plan_name}`;
    if (!best.has(key) || best.get(key).price > plan.price) best.set(key, plan);
  }
  const plans = [...best.values()].sort((a, b) => a.validity_days - b.validity_days || a.price - b.price);
  if (!plans.length) throw new Error(`RedSim has no plan for "${slug}"`);
  return {
    provider: "redsim",
    slug,
    source_url: `${BASE}/${page}-esim`,
    fetched_at: new Date().toISOString(),
    currency: "USD",
    plans,
  };
}

if (process.argv[1]?.endsWith("redsim.mjs")) {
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
