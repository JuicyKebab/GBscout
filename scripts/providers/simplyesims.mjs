// Simply eSIMS: prijzen uit de productpagina https://simplyesims.com/ar/product/<land>/ (Next.js, server-HTML).
//
// USD: de Engelse pagina rendert GBP; de Arabische locale (/ar/) rendert server-side in USD
// (<html data-currency="USD">, kaartprijs "1.87 $"). Die getoonde USD-prijs nemen we over; zelf rekenen we niets om.
// Kaarten: <span class="font-display ...">1GB | 500MB | غير محدود</span><span data-price="true">1.87 $</span>
// + dagen ("7 أيام"). De site toont per (volume, dagen) alleen de goedkoopste bundel; het tabblad "Daily"
// (prijs per dag) wordt niet server-side gerenderd en slaan we over.
// Netwerk en soort onbeperkt halen we uit de RSC-payload ("packages": name, volume, duration,
// locationNetworkList); een kaart koppelen we aan de bundel met hetzelfde volume en aantal dagen.
// - "No-Throttling-Unlimited" = onbeperkt; "Unlimited-10Mbps" = Unlimited (10 Mbps).
// - Alleen bundels voor precies één land; source_url is de Engelse pagina (bezoekers kunnen daar USD kiezen).
//
//   node scripts/providers/simplyesims.mjs japan
import { ISO2 } from "../../lib/iso2.mjs";

const ORIGIN = "https://simplyesims.com";
const UA = "Mozilla/5.0 (compatible; GBScoutBot/1.0)";
// Onze slug -> Simply eSIMS-slug waar die afwijkt (rest is gelijk, zie sitemap.xml).
const SLUG_MAP = { uae: "united-arab-emirates" };
const UNLIMITED_LABEL = "غير محدود";

// Leest de RSC-chunks (self.__next_f.push([1,"..."])) en geeft de "packages"-array terug.
function rscPackages(html) {
  let rsc = "";
  for (const m of html.matchAll(/self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g)) rsc += JSON.parse(`"${m[1]}"`);
  const start = rsc.indexOf('{"packages":[');
  if (start < 0) return [];
  let depth = 0, inStr = false, esc = false, end = -1;
  for (let i = start; i < rsc.length; i++) {
    const c = rsc[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === "{" || c === "[") depth++;
    else if (c === "}" || c === "]") {
      if (--depth === 0) { end = i; break; }
    }
  }
  if (end < 0) return [];
  return JSON.parse(rsc.slice(start, end + 1)).packages || [];
}

const text = (s) => s.replace(/<[^>]+>/g, " ").replace(/[‎‏]/g, "").replace(/\s+/g, " ").trim();

function parseDays(t) {
  const n = t.match(/\d+/)?.[0];
  if (n) return Number(n);
  if (/يومان/.test(t)) return 2;
  if (/يوم/.test(t)) return 1;
  return null;
}

function parseVolume(label) {
  if (label === UNLIMITED_LABEL) return { unlimited: true };
  const m = label.match(/^([\d.]+)\s*(MB|GB)$/i);
  if (!m) return null;
  const n = Number(m[1]);
  return m[2].toUpperCase() === "GB" ? { gb: n, bytes: n * 2 ** 30 } : { gb: n / 1000, bytes: n * 2 ** 20 };
}

function unlimitedName(pkg) {
  const name = String(pkg.name || "");
  if (/no[- ]?throttl/i.test(name)) return { ok: true, plan_name: null };
  const sp = name.match(/(\d+(?:\.\d+)?)\s*(k|m)bps/i);
  if (sp) return { ok: true, plan_name: `Unlimited (${sp[1]} ${sp[2].toLowerCase() === "k" ? "kbps" : "Mbps"})` };
  return { ok: false };
}

export async function fetchPlans(slug) {
  const iso = ISO2[slug];
  if (!iso) throw new Error(`Simply eSIMS: no single-country plans for region "${slug}"`);
  const path = `/product/${SLUG_MAP[slug] || slug}/`;
  const res = await fetch(`${ORIGIN}/ar${path}`, { headers: { "user-agent": UA, accept: "text/html" }, redirect: "manual" });
  if (res.status === 404 || (res.status >= 300 && res.status < 400)) throw new Error(`Simply eSIMS has no page for "${slug}" (HTTP ${res.status})`);
  if (!res.ok) throw new Error(`Simply eSIMS ${ORIGIN}/ar${path} HTTP ${res.status}`);
  const html = await res.text();
  if (!/<html[^>]*data-currency="USD"/.test(html)) throw new Error("Simply eSIMS: /ar/ page is not rendered in USD");

  const pkgs = rscPackages(html).filter(
    (p) => p.locationCode === iso && p.locationNetworkList?.length === 1 && p.durationUnit === "DAY",
  );

  const plans = [];
  for (const card of html.split(/<button type="button" aria-pressed=/).slice(1)) {
    const label = card.match(/<span class="font-display[^"]*">([\s\S]*?)<\/span>/)?.[1];
    const priceHtml = card.match(/<span data-price="true"[^>]*>([\s\S]*?)<\/span>/)?.[1];
    const daysHtml = card.match(/tabler-icon-calendar[\s\S]*?<\/svg>([\s\S]*?)<\/span>/)?.[1];
    if (!label || !priceHtml || !daysHtml) continue;
    const pm = text(priceHtml).match(/^([\d,]+(?:\.\d+)?)\s*\$$/);
    if (!pm) throw new Error(`Simply eSIMS: price "${text(priceHtml)}" is not in USD`);
    const price = Number(pm[1].replace(/,/g, ""));
    const days = parseDays(text(daysHtml));
    const vol = parseVolume(text(label));
    if (!(price > 0) || !(days > 0) || !vol) continue;

    const same = pkgs.filter((p) =>
      Number(p.duration) === days && (vol.unlimited ? p.volume >= 999 * 2 ** 30 : Math.abs(p.volume - vol.bytes) < 1024),
    );
    if (!same.length) continue; // kaart hoort niet bij een eenlandsbundel
    // De kaart toont de goedkoopste bundel van dit volume/deze dagen; netwerk en soort komen van die bundel(s).
    const min = Math.min(...same.map((p) => Number(p.retailPrice)));
    const cheapest = same.filter((p) => Number(p.retailPrice) === min);
    const net = [...new Set(cheapest.flatMap((p) => p.locationNetworkList[0].operatorList?.map((o) => o.operatorName) || []))].join(", ") || null;
    if (vol.unlimited) {
      const kinds = cheapest.map(unlimitedName);
      if (!kinds.every((k) => k.ok) || new Set(kinds.map((k) => k.plan_name)).size !== 1) continue; // dubbelzinnig
      plans.push({ data_gb: null, unlimited: true, validity_days: days, price, plan_name: kinds[0].plan_name, network: net });
    } else {
      plans.push({ data_gb: vol.gb, unlimited: false, validity_days: days, price, plan_name: null, network: net });
    }
  }
  if (!plans.length) throw new Error(`Simply eSIMS has no plan for "${slug}"`);
  return {
    provider: "simplyesims",
    slug,
    source_url: `${ORIGIN}${path}?ref=gbscout`, // affiliate-ID (hun /r/gbscout/ wordt /?ref=gbscout), 30 dagen
    fetched_at: new Date().toISOString(),
    currency: "USD",
    plans,
  };
}

if (process.argv[1]?.endsWith("simplyesims.mjs")) {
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
