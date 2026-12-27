// AirPlans: prijzen uit de landpagina https://airplans.app/country-plans/<land> (Laravel, server-HTML).
//
// USD: de site toont standaard EUR; /set-currency/USD zet de valuta in de sessie (cookie airplans_session).
// We halen die cookie één keer op en controleren op elke pagina aria-label="Currency: USD" en "$"-prijzen.
// Elk plan is een <label class="ap-plan"> met een <input data-...>: data-validity (dagen), data-capacity
// ("500MB", "10GB", "1GB/day", "Unlimited"), data-fup, data-carriers, data-countries (JSON), data-package_type,
// data-voice_quantity/data-sms_quantity. Prijs = de getoonde .ap-plan__price.
// - "XGB/day" + fup "XGB/day, then 512 Kbps": dagbundel die vertraagt = unlimited.
// - "Unlimited" + "Up to 10 Mbps all plan long" = Unlimited (10 Mbps); "Full speed, no throttling" = onbeperkt.
// - Bundels met bellen/sms-tegoed (DATA-VOICE-SMS) en meerlandenbundels slaan we over.
//
//   node scripts/providers/airplans.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";

const ORIGIN = "https://airplans.app";
const UA = "Mozilla/5.0 (compatible; GBScoutBot/1.0)";
// Onze slug -> AirPlans-slug waar die afwijkt (rest is gelijk, zie sitemap.xml).
const SLUG_MAP = { uae: "united-arab-emirates" };
// Landcodes die AirPlans anders schrijft dan ISO2.
const CODE_ALIAS = { USPR: "PR" };

let _cookie = null;
function usdCookie() {
  _cookie ||= (async () => {
    const res = await fetch(`${ORIGIN}/set-currency/USD`, { headers: { "user-agent": UA }, redirect: "manual" });
    const jar = res.headers.getSetCookie().map((c) => c.split(";")[0]).filter(Boolean);
    if (!jar.some((c) => c.startsWith("airplans_session="))) throw new Error(`AirPlans: no session cookie from set-currency (HTTP ${res.status})`);
    return jar.join("; ");
  })();
  return _cookie;
}

const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const toGb = (n, unit) => (unit.toUpperCase() === "MB" ? Number(n) / 1000 : Number(n));
const fmtGb = (gb) => (gb < 1 ? `${Math.round(gb * 1000)} MB` : `${gb} GB`);
const fmtSpeed = (n, u) => `${n} ${u.toLowerCase() === "k" ? "kbps" : "Mbps"}`;

function toPlan(a, shown, iso) {
  let countries;
  try {
    countries = JSON.parse(decode(a.countries || "[]"));
  } catch {
    return null;
  }
  if (countries.length !== 1 || (CODE_ALIAS[countries[0].code] || countries[0].code) !== iso) return null;
  if (/VOICE/i.test(a.package_type || "") || a.voice_quantity || a.sms_quantity || a.has_talk_time) return null;
  // Effectieve prijs (na eventuele campagnekorting) staat in data-discounted_price; moet ook op de kaart staan.
  const priceText = decode(a.discounted_price || a.price || "").trim();
  const m = priceText.match(/^\$\s*([\d,]+(?:\.\d+)?)$/);
  if (!m) throw new Error(`AirPlans: price "${priceText}" is not in USD`);
  if (!shown.includes(priceText)) return null;
  const price = Number(m[1].replace(/,/g, ""));
  const days = Number(a.validity);
  if (!(price > 0) || !Number.isInteger(days) || !(days > 0)) return null;
  const network = decode(a.carriers || "").trim() || null;
  const cap = decode(a.capacity || "").trim();
  const fup = decode(a.fup || "").trim();

  let x;
  if ((x = cap.match(/^([\d.]+)\s*(MB|GB)$/i))) {
    if (a.unlimited === "1") return null;
    return { data_gb: toGb(x[1], x[2]), unlimited: false, validity_days: days, price, plan_name: null, network };
  }
  if ((x = cap.match(/^([\d.]+)\s*(MB|GB)\s*\/\s*day$/i))) {
    const gb = fmtGb(toGb(x[1], x[2]));
    const sp = fup.match(/then\s+([\d.]+)\s*(k|m)bps/i);
    if (sp) return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: `Unlimited (${gb}/day, then ${fmtSpeed(sp[1], sp[2])})`, network };
    if (/then reduced|then (slower|lower) speed/i.test(fup)) return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: `Unlimited (${gb}/day, then reduced speed)`, network };
    return null; // onbekend wat er na de daglimiet gebeurt
  }
  if (/^unlimited$/i.test(cap)) {
    if (/no throttling|full speed/i.test(fup) || !fup) return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: null, network };
    const d = fup.match(/^([\d.]+)\s*(MB|GB)\s*\/\s*day,?\s*then\s+([\d.]+)\s*(k|m)bps/i);
    if (d) return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: `Unlimited (${fmtGb(toGb(d[1], d[2]))}/day, then ${fmtSpeed(d[3], d[4])})`, network };
    const sp = fup.match(/^up to ([\d.]+)\s*(k|m)bps/i);
    if (sp) return { data_gb: null, unlimited: true, validity_days: days, price, plan_name: `Unlimited (${fmtSpeed(sp[1], sp[2])})`, network };
    return null;
  }
  return null;
}

export async function fetchPlans(slug) {
  const iso = ISO2[slug];
  if (!iso) throw new Error(`AirPlans: no single-country plans for region "${slug}"`);
  const url = `${ORIGIN}/country-plans/${SLUG_MAP[slug] || slug}`;
  const res = await fetch(url, { headers: { "user-agent": UA, accept: "text/html", cookie: await usdCookie() }, redirect: "manual" });
  if (res.status === 404 || (res.status >= 300 && res.status < 400)) throw new Error(`AirPlans has no page for "${slug}" (HTTP ${res.status})`);
  if (!res.ok) throw new Error(`AirPlans ${url} HTTP ${res.status}`);
  const html = await res.text();
  if (!html.includes('aria-label="Currency: USD"')) throw new Error("AirPlans: page is not in USD (currency cookie not applied)");

  const plans = [];
  for (const card of html.split(/<label[^>]*class="ap-plan"/).slice(1)) {
    const input = card.match(/<input[^>]*name="plan_id"[\s\S]*?\/?>/)?.[0];
    if (!input) continue;
    const a = {};
    for (const m of input.matchAll(/data-([a-z_]+)="([^"]*)"/g)) a[m[1]] = m[2];
    const shown = card.match(/class="ap-plan__price">([\s\S]*?)<\/span>/)?.[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (!shown) continue;
    const p = toPlan(a, shown, iso);
    if (p) plans.push(p);
  }
  if (!plans.length) throw new Error(`AirPlans has no plan for "${slug}"`);
  return {
    provider: "airplans",
    slug,
    source_url: `${url}?ref=gbscout`, // affiliate-ID, 30 dagen cookie
    fetched_at: new Date().toISOString(),
    currency: "USD",
    plans,
  };
}

if (process.argv[1]?.endsWith("airplans.mjs")) {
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
