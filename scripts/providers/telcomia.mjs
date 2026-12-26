// Telcomia: prijzen uit de server-HTML van hun Engelse vergelijkingspagina's, bv.
// https://www.telcomia.com/en/compare/japan (robots.txt staat /en/compare/ toe; /api/ en /esim/ niet).
//
// Waarom deze pagina: de JSON-LD (Product.offers) en de winkelpagina /en/pricing?country=JP staan in EUR;
// USD haalt de winkel pas in de browser op via /api/pricing?currency=USD (verboden in robots.txt). De
// vergelijkingspagina rendert elke prijs in beide valuta's: <span class="ce">€7.20</span>
// <span class="cu">$8.00</span>; de $/€-knop wisselt alleen de zichtbare span. We lezen de "cu"-span.
// - Tabel "every plan" (onder <summary>Show all plans</summary>): rijen "10 GB · 30 days" en
//   "Unlimited · 7 days", kolommen per aanbieder; we nemen de kolom met kop "Telcomia". Kleine landen hebben
//   die tabel niet; dan lezen we de tabellen "Data plans" en "Unlimited plans" (zelfde opmaak).
// - Snelheidsregels voor onbeperkt staan in de rij "Speed" van de tabel "Unlimited plans", per groep dagen
//   ("3, 5, 7 and 10 days: Unlimited, no daily cap, at up to 10 Mbps."). "X GB at full speed for the whole
//   plan, then another X GB at 2 Mbps" heeft een totaalplafond: niet onbeperkt, overgeslagen.
// - Netwerken staan niet in deze tabel: network = null.
//
//   node scripts/providers/telcomia.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";

const BASE = "https://www.telcomia.com";
const UA = "Mozilla/5.0 (compatible; GBScoutBot/1.0)";
const PAGE = { uae: "united-arab-emirates" };

const text = (s) => s.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const cells = (row) => [...row.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/g)].map((m) => m[1]);
const fmtSpeed = (n, u) => `${n} ${/^m/i.test(u) ? "Mbps" : "kbps"}`;

// "3, 5, 7 and 10 days: <regel>" -> Map(dagen -> plan_name | "skip")
function speedRules(html, col) {
  const rules = new Map();
  const i = html.search(/<td[^>]*>Speed<\/td>/);
  if (i < 0) return rules;
  const row = html.slice(i, html.indexOf("</tr>", i));
  const cell = cells(`<tr>${row}`)[col];
  if (!cell) return rules;
  for (const m of cell.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/g)) {
    const line = text(m[1]);
    const g = line.match(/^([\d,\sand]+) days?:\s*(.*)$/i);
    if (!g) continue;
    const days = g[1].match(/\d+/g).map(Number);
    const rule = g[2];
    let name = null;
    if (/for the whole plan, then another/i.test(rule)) name = "skip";
    else {
      const daily = rule.match(/([\d.]+)\s*(GB|MB) a day at full speed, then .*?([\d.]+)\s*(Mbps|kbps)/i);
      const cap = rule.match(/no daily cap, at up to ([\d.]+)\s*(Mbps|kbps)/i);
      if (daily) name = `Unlimited (${daily[1]} ${daily[2].toUpperCase()}/day, then ${fmtSpeed(daily[3], daily[4])})`;
      else if (cap) name = `Unlimited (${fmtSpeed(cap[1], cap[2])})`;
    }
    for (const d of days) rules.set(d, name);
  }
  return rules;
}

// Leest de Telcomia-kolom uit een tabel. Rijlabels: "10 GB · 30 days", "Unlimited · 7 days", of in de
// tabel "Unlimited plans" (eerste kolomkop "Days") gewoon "7 days".
function parseTable(table, rulesFor) {
  const rows = table.split(/<tr\b/).slice(1);
  if (!rows.length) return [];
  const head = cells(`<tr${rows[0]}`).map(text);
  const col = head.indexOf("Telcomia");
  if (col < 1) return [];
  const unlTable = /^days$/i.test(head[0]);
  const rules = rulesFor(col);
  const plans = [];
  for (const r of rows.slice(1)) {
    const c = cells(`<tr${r}`);
    const label = text(c[0] || "");
    const usd = c[col]?.match(/<span class="cu">[\s\S]*?\$([\d.,]+)/)?.[1];
    if (!usd) continue; // geen Telcomia-plan in deze rij
    const price = Number(usd.replace(/,/g, ""));
    const m = unlTable
      ? label.match(/^()()(\d+)\s*days?$/i)
      : label.match(/^(?:([\d.]+)\s*(MB|GB)|Unlimited)\s*·\s*(\d+)\s*days?$/i);
    if (!m || !(price > 0)) continue;
    const days = Number(m[3]);
    if (!m[1]) {
      const name = rules.get(days) ?? null;
      if (name === "skip") continue;
      plans.push({ data_gb: null, unlimited: true, validity_days: days, price, plan_name: name, network: null });
    } else {
      const gb = m[2].toUpperCase() === "MB" ? Number(m[1]) / 1000 : Number(m[1]);
      plans.push({ data_gb: gb, unlimited: false, validity_days: days, price, plan_name: null, network: null });
    }
  }
  return plans;
}

// Volledige tabel ("Show all plans") als die er is; anders (kleine landen) de tabellen "Data plans" en
// "Unlimited plans", die dan alle plannen van Telcomia tonen.
function parsePage(html) {
  const rulesFor = (col) => speedRules(html, col);
  const start = html.indexOf("Show all plans");
  const tables = start >= 0
    ? [html.slice(start, html.indexOf("</table>", start))]
    : [...html.matchAll(/<table\b[\s\S]*?<\/table>/g)].map((m) => m[0]);
  const best = new Map();
  for (const t of tables) {
    for (const p of parseTable(t, rulesFor)) {
      const key = `${p.data_gb}|${p.validity_days}`;
      if (!best.has(key) || best.get(key).price > p.price) best.set(key, p);
    }
  }
  if (!best.size && !/<table\b/.test(html)) throw new Error("Telcomia page has no plan table (markup changed)");
  return [...best.values()];
}

const _pages = new Map();
function loadPage(page) {
  if (!_pages.has(page)) {
    _pages.set(page, (async () => {
      const url = `${BASE}/en/compare/${page}`;
      const res = await fetch(url, { headers: { "user-agent": UA, accept: "text/html" }, redirect: "manual", signal: AbortSignal.timeout(60_000) });
      if (res.status === 404 || res.status === 410 || (res.status >= 300 && res.status < 400)) throw new Error(`Telcomia has no compare page for "${page}" (HTTP ${res.status})`);
      if (!res.ok) throw new Error(`Telcomia page HTTP ${res.status} for ${url}`);
      return parsePage(await res.text());
    })());
  }
  return _pages.get(page);
}

export async function fetchPlans(slug) {
  const iso = ISO2[slug];
  if (!iso) throw new Error(`Telcomia: no single-country plans for region "${slug}"`);
  const plans = await loadPage(PAGE[slug] || slug);
  if (!plans.length) throw new Error(`Telcomia has no plan for "${slug}"`);
  return {
    provider: "telcomia",
    slug,
    source_url: `${BASE}/en/pricing?country=${iso}`,
    fetched_at: new Date().toISOString(),
    currency: "USD",
    plans,
  };
}

if (process.argv[1]?.endsWith("telcomia.mjs")) {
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
