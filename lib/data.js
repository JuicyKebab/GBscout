// Data-laag. Leest data/plans.json (geschreven door scripts/ingest.mjs) en data/providers-facts.json
// (bronvermelde feiten per provider) op build-tijd. Er zit GEEN verzonnen prijs in: zonder data
// tonen pagina's een lege toestand en worden ze niet geindexeerd (zie `hasPage`).
import fs from "node:fs";
import path from "node:path";
import { SITE } from "./site";
import { DESTINATIONS } from "./destinations";
import { PROVIDER_SLUGS, PAIRS, destinationUrl, hasDestinationPages } from "./providers";

// Standaard 2: een vergelijking heeft minstens twee providers nodig. Alleen voor een lokale
// preview met een enkele provider kan dit via MIN_PROVIDERS_FOR_PAGE=1 omlaag.
const MIN_PROVIDERS_FOR_PAGE = Number(process.env.MIN_PROVIDERS_FOR_PAGE) || 2;
const MIN_SHARED_DESTINATIONS = 3;

function readJson(rel, fallback) {
  try {
    return JSON.parse(fs.readFileSync(path.join(/*turbopackIgnore: true*/ process.cwd(), rel), "utf8"));
  } catch {
    return fallback;
  }
}

let _plans = null;
function dataset() {
  if (!_plans) _plans = readJson("data/plans.json", { generated_at: null, items: [] });
  return _plans;
}

let _facts = null;
export function getFacts() {
  if (!_facts) _facts = readJson("data/providers-facts.json", { providers: {} }).providers || {};
  return _facts;
}

// Data-injectie voor runtimes zonder bestandssysteem (de Cloudflare Worker die /mcp bedient
// importeert de JSON rechtstreeks en voedt ze hier binnen, zodat alle vergelijk-logica hieronder
// -- getOffers, getComparison, getProviderOverview -- ongewijzigd hergebruikt wordt zonder fs.
// Bij de statische build wordt dit nooit aangeroepen en blijft het fs-pad gelden.
let _themes;
/** Terugkerende thema's uit recente Trustpilot-reviews, per provider, met tellingen (data/review-themes.json). */
export function getReviewThemes(provider) {
  if (!_themes) _themes = readJson("data/review-themes.json", {});
  const t = _themes[provider];
  return t?.positive?.themes?.length || t?.negative?.themes?.length ? t : null;
}

export function provideDataset(ds) {
  if (ds) {
    _plans = ds;
    _offers.clear();
    _lapsed = null;
  }
}
export function provideFacts(f) {
  if (f) {
    _facts = f.providers || f;
    _capCache = null;
  }
}

export function getDatasetMeta() {
  const d = dataset();
  return { generatedAt: d.generated_at || null, items: (d.items || []).length };
}

function mostCommon(list) {
  const counts = new Map();
  for (const v of list) counts.set(v, (counts.get(v) || 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

// "Krappe dagelijkse fair-use-cap": de provider PUBLICEERT zelf een vaste dagelijkse
// high-speed-hoeveelheid waarna de snelheid wordt geknepen. We verzinnen geen cijfer -- we
// detecteren alleen dat de provider in zijn eigen fair-use-tekst zo'n dagelijkse cap met een
// concreet getal (GB of Mbps) vermeldt. Providers die expliciet zeggen geen gepubliceerde
// drempel te hebben (Holafly, Yesim) of een cap per plan i.p.v. per dag (Ubigi, 60 GB) blijven
// ongevlagd. Zo wordt een zwaar-geknepen "unlimited"-plan niet als zonder meer het beste getoond.
const FU_DAILY = /(per ?day|\/ ?day|per 24|every 24|24[- ]?hour|24 ?h\b|rest of (?:that|the) (?:day|24))/i;
const FU_THROTTLE = /(throttl|reduc|slow|drop|\d+ ?mbps|optimi[sz]ed)/i;
const FU_NUMBER = /\b\d+(?:\.\d+)?\s?(?:gb|mbps)\b/i;
const FU_NOCAP = /(no numeric threshold|no fixed data cap|does not enforce|no published)/i;

let _capCache = null;
/** True als de provider een krappe dagelijkse fair-use-cap publiceert (zie uitleg hierboven). */
export function fairUseCapped(provider) {
  if (!_capCache) _capCache = new Map();
  if (_capCache.has(provider)) return _capCache.get(provider);
  const v = getFacts()[provider]?.unlimited_fair_use?.value;
  const flag =
    typeof v === "string" && !FU_NOCAP.test(v) && FU_DAILY.test(v) && FU_THROTTLE.test(v) && FU_NUMBER.test(v);
  _capCache.set(provider, flag);
  return flag;
}

function dailyGbOf(name) {
  const m = /^Unlimited \(([\d.]+)\s*(MB|GB)\/day/i.exec(name || "");
  if (!m) return null;
  return m[2].toUpperCase() === "MB" ? Number(m[1]) / 1000 : Number(m[1]);
}

// Een "onbeperkt" plan dat na 500 MB per dag naar 128 kbps zakt, is voor de kaart "goedkoopste
// onbeperkte" geen eerlijke winnaar. Die kaart telt alleen plannen zonder daglimiet of met minstens 1 GB per dag.
const MIN_DAILY_GB_FOR_VERDICT = 1;

function toRows(item) {
  const rows = [];
  for (const p of item.plans || []) {
    const price = Number(p.price);
    const validity = Number(p.validity_days);
    const dataGb = p.data_gb == null ? null : Number(p.data_gb);
    const unlimited = !!p.unlimited;
    if (!(price > 0) || !(validity > 0)) continue;
    if (!unlimited && !(dataGb > 0)) continue;
    rows.push({
      provider: item.provider,
      slug: item.slug,
      currency: item.currency,
      sourceUrl: destinationUrl(item.provider, item.slug) || item.source_url,
      fetchedAt: item.fetched_at,
      name: p.plan_name || null,
      network: p.network || null,
      dataGb,
      unlimited,
      days: validity,
      price,
      perGb: !unlimited ? price / dataGb : null,
      perDay: price / validity,
      // Alleen voor unlimited zinvol: publiceert deze provider een krappe dagelijkse fair-use-cap?
      fairUseCap: unlimited ? fairUseCapped(item.provider) : false,
      // Dagbundel ("Unlimited (500 MB/day, then 128 kbps)"): het dagvolume in GB, anders null.
      dailyGb: unlimited ? dailyGbOf(p.plan_name) : null,
    });
  }
  return rows;
}

// --- Tijdelijk geen prijzen -------------------------------------------------------------------
// `stale` in plans.json bevat prijzen die te oud zijn om nog mee te rangschikken. Een provider is
// "lapsed" als hij meer van zulke oude dan verse bestemmingen heeft: zijn eigen pagina's (review,
// alternatives, compare) blijven dan bestaan op de laatst bekende prijzen, met een melding. Zijn
// combinatiepagina's doen dat per bestemming. Bestemmingspagina's, ranglijsten, prijsindex, embeds
// en compare_esim (MCP) gebruiken altijd alleen verse prijzen.
let _lapsed = null;
function lapsedMap() {
  if (_lapsed) return _lapsed;
  _lapsed = new Map();
  const count = (list, p) => list.filter((i) => i.provider === p).length;
  const items = dataset().items || [];
  const stale = dataset().stale || [];
  for (const p of new Set(stale.map((i) => i.provider))) {
    if (!PROVIDER_SLUGS.includes(p) || count(stale, p) <= count(items, p)) continue;
    _lapsed.set(p, stale.filter((i) => i.provider === p).map((i) => i.fetched_at).sort().at(-1));
  }
  return _lapsed;
}

/** Datum van de laatste geslaagde prijscontrole als deze provider lapsed is, anders null. */
export function lapsedSince(provider) {
  return lapsedMap().get(provider) || null;
}

/** Voor <LapsedNotice>: de lapsed providers uit een lijst, met hun datum. */
export function lapsedOf(providers) {
  return providers.filter(lapsedSince).map((provider) => ({ provider, since: lapsedSince(provider) }));
}

/** Verse prijzen, plus de laatst bekende van de genoemde providers voor zover die lapsed zijn. */
function offersFor(slug, providers) {
  return getOffers(slug, providers.filter(lapsedSince));
}

const _offers = new Map();

/**
 * Alle vergelijkbare plannen voor een bestemming, gerangschikt op prijs per GB. `withStale`: providers
 * waarvan een oude prijs meetelt als er geen verse is. Alleen voor hun eigen pagina's.
 */
export function getOffers(slug, withStale = []) {
  const cacheKey = [slug, ...withStale].join("|");
  if (_offers.has(cacheKey)) return _offers.get(cacheKey);
  const items = (dataset().items || []).filter((i) => i.slug === slug);
  for (const p of withStale) {
    const old = items.some((i) => i.provider === p) ? null : (dataset().stale || []).find((i) => i.provider === p && i.slug === slug);
    if (old) items.push(old);
  }
  const all = items.flatMap(toRows);
  const cur = all.some((r) => r.currency === SITE.currency) ? SITE.currency : mostCommon(all.map((r) => r.currency));
  const rows = all.filter((r) => r.currency === cur);
  const excluded = [...new Set(all.filter((r) => r.currency !== cur).map((r) => r.provider))];
  const fixed = rows
    .filter((r) => !r.unlimited)
    .sort((a, b) => a.perGb - b.perGb || a.price - b.price);
  // Unlimited: op reisduur, daarbinnen de goedkoopste eerst. Rangschikken op prijs per dag zou
  // altijd een 60- of 90-daags plan bovenaan zetten, wat niemand helpt die 7 dagen reist.
  // Unlimited: op reisduur, dan prijs. Fair-use-cap is een lichte tie-break: bij gelijke duur
  // EN prijs komt het ongevlagde plan eerst (een geknepen plan wint geen gelijkspel). De prijs
  // blijft leidend -- we verbergen nooit een goedkoper plan -- de zichtbare vlag doet de rest.
  const unlimited = rows
    .filter((r) => r.unlimited)
    .sort((a, b) => a.days - b.days || a.price - b.price || (a.fairUseCap ? 1 : 0) - (b.fairUseCap ? 1 : 0));
  const providers = [...new Set(rows.map((r) => r.provider))];
  // Oudste meting telt: een pagina is zo oud als haar oudste bron.
  const fetchedAt = items.map((i) => i.fetched_at).filter(Boolean).sort()[0] || null;
  const verdicts = {
    lowestPerGb: fixed.find((r) => r.dataGb >= 3) || fixed[0] || null,
    cheapest5gb: rows.filter((r) => !r.unlimited && r.dataGb >= 5 && r.days >= 7).sort((a, b) => a.price - b.price)[0] || null,
    cheapestUnlimited: unlimited.filter((r) => r.days >= 7 && (r.dailyGb == null || r.dailyGb >= MIN_DAILY_GB_FOR_VERDICT)).sort((a, b) => a.price - b.price || (a.fairUseCap ? 1 : 0) - (b.fairUseCap ? 1 : 0))[0] || null,
  };
  const result = {
    slug,
    currency: cur || SITE.currency,
    rows,
    fixed,
    unlimited,
    providers,
    excluded,
    // Alleen regiobundels met een landenlijst (balkans): aanbieder -> gedekte landen (ISO2).
    coverage: Object.fromEntries(items.filter((i) => i.countries).map((i) => [i.provider, i.countries])),
    fetchedAt,
    verdicts,
    hasPage: providers.length >= MIN_PROVIDERS_FOR_PAGE,
  };
  _offers.set(cacheKey, result);
  return result;
}

/**
 * Wat een bestemmingspagina toont. Met 20+ aanbieders had Japan ~1.600 rijen (4 MB HTML). Vast:
 * alleen plannen die door geen ander plan verslagen worden (minstens even veel GB en dagen, niet
 * duurder, en ergens echt beter), plus het beste plan per GB van elke aanbieder. Voor elke filter op
 * minimale GB en dagen zit het goedkoopste passende plan er dus altijd in. Onbeperkt: per looptijd de
 * 3 goedkoopste, plus per aanbieder zijn goedkoopste 7-daagse (of anders kortste) plan. Alle plannen
 * staan op /providers/<p>/<slug>.
 */
export function shownRows(o) {
  const byPrice = [...o.fixed].sort((a, b) => a.price - b.price);
  const front = [];
  for (const p of byPrice) {
    const beaten = front.some((q) => q.dataGb >= p.dataGb && q.days >= p.days && q.price <= p.price && (q.dataGb > p.dataGb || q.days > p.days || q.price < p.price));
    if (!beaten) front.push(p);
  }
  const keep = new Set(front);
  for (const prov of o.providers) {
    const best = o.fixed.find((r) => r.provider === prov);
    if (best) keep.add(best);
  }
  const unl = new Set();
  const seen = new Map();
  for (const r of o.unlimited) {
    const k = r.days;
    const n = seen.get(k) || 0;
    if (n < 3) unl.add(r);
    seen.set(k, n + 1);
  }
  for (const prov of o.providers) {
    const own = o.unlimited.filter((r) => r.provider === prov);
    const pick = own.find((r) => r.days === 7) || own[0];
    if (pick) unl.add(pick);
  }
  return {
    fixed: o.fixed.filter((r) => keep.has(r)),
    unlimited: o.unlimited.filter((r) => unl.has(r)),
    hiddenFixed: o.fixed.length - keep.size,
    hiddenUnlimited: o.unlimited.length - unl.size,
  };
}

/** Beste (laagste per GB) vast plan van een provider in een bestemming. */
export function bestFixed(offers, provider) {
  return offers.fixed.find((r) => r.provider === provider) || null;
}

// Minimum aantal plannen van een provider in een bestemming om de combinatiepagina te indexeren.
// Met één enkel plan is er niets te vergelijken (geen prijs-per-GB-reeks) -> noindex,follow.
const MIN_PLANS_FOR_COMBO_INDEX = 2;

/**
 * Eén provider x één bestemming. Isoleert de plannen van die ene provider voor die bestemming
 * uit getOffers (single-currency, nooit verzonnen) en berekent hoe die provider zich binnen de
 * bestemming verhoudt. Reden hergebruik: getOffers doet al de valuta- en validatielogica.
 */
export function getProviderDestination(provider, slug) {
  const o = getOffers(slug, [provider]);
  // Geen verse prijs voor deze combinatie: de pagina toont de laatst bekende, zonder rang.
  const old = (dataset().items || []).some((i) => i.provider === provider && i.slug === slug)
    ? null
    : (dataset().stale || []).find((i) => i.provider === provider && i.slug === slug);
  const mine = o.rows.filter((r) => r.provider === provider);
  const fixed = mine.filter((r) => !r.unlimited).sort((a, b) => a.perGb - b.perGb || a.price - b.price);
  const unlimited = mine
    .filter((r) => r.unlimited)
    .sort((a, b) => a.days - b.days || a.price - b.price || (a.fairUseCap ? 1 : 0) - (b.fairUseCap ? 1 : 0));
  const cheapestPerGb = fixed[0] || null;
  const cheapestPlan = mine.length ? [...mine].sort((a, b) => a.price - b.price)[0] : null;
  const cheapestUnlimited7 = unlimited.filter((r) => r.days >= 7).sort((a, b) => a.price - b.price || (a.fairUseCap ? 1 : 0) - (b.fairUseCap ? 1 : 0))[0] || null;
  // Ladder: elke provider op zijn eigen laagste prijs per GB voor deze bestemming. Alleen vaste
  // plannen (onbeperkt heeft geen GB om door te delen). Hiermee toont de pagina de rang van DEZE
  // provider zonder iets te verzinnen.
  const byProvider = new Map();
  for (const r of o.fixed) {
    if (!(r.perGb > 0)) continue;
    if (!byProvider.has(r.provider) || r.perGb < byProvider.get(r.provider)) byProvider.set(r.provider, r.perGb);
  }
  const ladder = old ? [] : [...byProvider.entries()]
    .map(([p, perGb]) => ({ provider: p, perGb }))
    .sort((a, b) => a.perGb - b.perGb);
  const rankIdx = ladder.findIndex((x) => x.provider === provider);
  return {
    provider,
    slug,
    offers: o,
    currency: o.currency,
    fetchedAt: old ? old.fetched_at : o.fetchedAt,
    lapsed: old ? [{ provider, since: old.fetched_at }] : [],
    mine,
    fixed,
    unlimited,
    cheapestPerGb,
    cheapestPlan,
    cheapestUnlimited7,
    ladder,
    rank: rankIdx >= 0 ? rankIdx + 1 : null,
    ladderSize: ladder.length,
    plans: mine.length,
    hasData: mine.length >= 1,
    // Substantieel genoeg om te indexeren: >=2 plannen van deze provider en de bestemming heeft
    // zelf een gepubliceerde pagina (>=2 providers). Anders rendert de pagina wel, maar noindex.
    indexable: mine.length >= MIN_PLANS_FOR_COMBO_INDEX && o.hasPage,
  };
}

/** Provider x bestemming-combinaties met echte data (>=1 plan), alleen voor providers die zulke pagina's krijgen. */
export function providerDestinationPairs() {
  const pairs = [];
  for (const d of DESTINATIONS) {
    const o = getOffers(d.slug);
    const old = (dataset().stale || []).filter((i) => i.slug === d.slug && PROVIDER_SLUGS.includes(i.provider)).map((i) => i.provider);
    for (const provider of new Set([...o.providers, ...old])) {
      if (hasDestinationPages(provider) && getProviderDestination(provider, d.slug).hasData) pairs.push({ provider, slug: d.slug });
    }
  }
  return pairs;
}

/** Enkel de combinaties die substantieel genoeg zijn om te indexeren (voor de sitemap). */
export function indexableProviderDestinations() {
  return providerDestinationPairs().filter(({ provider, slug }) => getProviderDestination(provider, slug).indexable);
}

/**
 * Prijs-per-GB-spreiding per bestemming: goedkoopste vs duurste provider (elk op zijn eigen
 * laagste prijs/GB). Alleen bestemmingen met >=2 providers en echte data. Gesorteerd op ratio.
 * Geen verzonnen cijfers: alles uit data/plans.json via getOffers (single-currency, vaste plannen).
 */
export function getPriceSpread(limit = 12) {
  const rows = [];
  for (const d of DESTINATIONS) {
    const o = getOffers(d.slug);
    if (!o.hasPage) continue;
    const minByProvider = new Map();
    for (const r of o.fixed) {
      if (!(r.perGb > 0)) continue;
      if (!minByProvider.has(r.provider) || r.perGb < minByProvider.get(r.provider)) minByProvider.set(r.provider, r.perGb);
    }
    if (minByProvider.size < 2) continue;
    const arr = [...minByProvider.entries()].map(([provider, perGb]) => ({ provider, perGb })).sort((a, b) => a.perGb - b.perGb);
    const lo = arr[0], hi = arr[arr.length - 1];
    rows.push({ slug: d.slug, name: d.name, currency: o.currency, lo, hi, ratio: hi.perGb / lo.perGb, providers: arr.length });
  }
  rows.sort((a, b) => b.ratio - a.ratio);
  return limit ? rows.slice(0, limit) : rows;
}

/**
 * Prijsindex: per bestemming de goedkoopste EN de gemiddelde prijs per GB over alle providers
 * (elk op zijn eigen laagste prijs/GB, vaste plannen). Alleen gepubliceerde bestemmingen met
 * >=2 providers (USD). Gesorteerd van goedkoopst naar duurst per GB. Geen verzonnen cijfers:
 * alles komt uit data/plans.json via getOffers. Levert ook de mediaan en de uiterste bestemmingen,
 * zodat de datastory-pagina elke genoemde waarde direct uit deze functie haalt.
 */
export function getPriceIndex() {
  const rows = [];
  for (const d of DESTINATIONS) {
    const o = getOffers(d.slug);
    if (!o.hasPage) continue;
    const minByProvider = new Map();
    for (const r of o.fixed) {
      if (!(r.perGb > 0)) continue;
      if (!minByProvider.has(r.provider) || r.perGb < minByProvider.get(r.provider)) minByProvider.set(r.provider, r.perGb);
    }
    if (minByProvider.size < 2) continue;
    const arr = [...minByProvider.entries()].map(([provider, perGb]) => ({ provider, perGb })).sort((a, b) => a.perGb - b.perGb);
    const cheapest = arr[0];
    const average = arr.reduce((s, x) => s + x.perGb, 0) / arr.length;
    rows.push({ slug: d.slug, name: d.name, type: d.type, currency: o.currency, cheapest, average, providers: arr.length });
  }
  rows.sort((a, b) => a.cheapest.perGb - b.cheapest.perGb);
  const cheapestVals = rows.map((r) => r.cheapest.perGb).sort((a, b) => a - b);
  const median = cheapestVals.length ? cheapestVals[Math.floor(cheapestVals.length / 2)] : null;
  return {
    rows,
    count: rows.length,
    currency: rows[0]?.currency || SITE.currency,
    median,
    cheapestDestination: rows[0] || null,
    priciestDestination: rows[rows.length - 1] || null,
  };
}

// De prijsgeschiedenis volgt een vaste mand providers (sync houden met INDEX_PROVIDERS in
// scripts/log-prices.mjs), zodat een nieuwe provider niet als prijsdaling in de reeks komt.
export const PRICE_INDEX_BASKET = ["airalo", "holafly", "ubigi", "yesim"];

/**
 * Trend uit de dagelijks gelogde prijsgeschiedenis (data/price-history.json). Vergelijkt de
 * mediaan van de gelogde laagste prijs per GB (`gb`) op de eerste vs de laatste logdatum, over
 * exact de bestemmingen die op BEIDE dagen aanwezig zijn (appels met appels). Geen interpolatie,
 * geen verzonnen cijfers: ontbreekt het bestand of is er maar één dag, dan is er geen trend en
 * toont de pagina alleen de momentopname. Levert ook hoeveel bestemmingen daalden/stegen/gelijk.
 */
export function getPriceTrend() {
  const hist = readJson("data/price-history.json", {});
  const dates = Object.keys(hist).filter((d) => hist[d] && typeof hist[d] === "object").sort();
  if (dates.length < 2) {
    return { hasTrend: false, days: dates.length, firstDate: dates[0] || null, lastDate: dates[dates.length - 1] || null };
  }
  const first = dates[0], last = dates[dates.length - 1];
  const common = Object.keys(hist[last]).filter(
    (s) => typeof hist[first][s]?.gb === "number" && typeof hist[last][s]?.gb === "number"
  );
  if (common.length < 2) {
    return { hasTrend: false, days: dates.length, firstDate: first, lastDate: last };
  }
  const medianOf = (day) => {
    const v = common.map((s) => hist[day][s].gb).sort((a, b) => a - b);
    return v[Math.floor(v.length / 2)];
  };
  let up = 0, down = 0, flat = 0;
  for (const s of common) {
    const delta = hist[last][s].gb - hist[first][s].gb;
    if (Math.abs(delta) < 0.005) flat += 1;
    else if (delta > 0) up += 1;
    else down += 1;
  }
  const medFirst = medianOf(first);
  const medLast = medianOf(last);
  return {
    hasTrend: true,
    days: dates.length,
    firstDate: first,
    lastDate: last,
    tracked: common.length,
    medianFirst: medFirst,
    medianLast: medLast,
    up, down, flat,
  };
}

/** Per bestemming: laagste prijs per GB eerste vs laatste gelogde dag. Alleen echte historie. */
export function getPriceChanges() {
  const hist = readJson("data/price-history.json", {});
  const dates = Object.keys(hist).filter((d) => hist[d] && typeof hist[d] === "object").sort();
  if (dates.length < 2) return { hasData: false };
  const first = dates[0], last = dates[dates.length - 1];
  const name = (slug) => DESTINATIONS.find((d) => d.slug === slug)?.name || slug;
  const rows = [];
  for (const slug of Object.keys(hist[last])) {
    const a = hist[first][slug]?.gb, b = hist[last][slug]?.gb;
    if (typeof a !== "number" || typeof b !== "number") continue;
    rows.push({ slug, name: name(slug), from: a, to: b, pct: ((b - a) / a) * 100 });
  }
  const moved = rows.filter((r) => Math.abs(r.to - r.from) >= 0.005).sort((x, y) => x.pct - y.pct);
  return {
    hasData: true, first, last, days: dates.length, tracked: rows.length,
    down: moved.filter((r) => r.to < r.from), up: moved.filter((r) => r.to > r.from),
    flat: rows.length - moved.length,
  };
}

/** Homepage: bestemmingen op zoekvolume, met de laagste prijs per GB als er data is. */
export function getPopular(limit = 12) {
  return [...DESTINATIONS]
    .sort((a, b) => b.volume - a.volume)
    .slice(0, limit)
    .map((d) => {
      const o = getOffers(d.slug);
      return { ...d, hasPage: o.hasPage, from: o.hasPage ? o.verdicts.lowestPerGb : null, currency: o.currency };
    });
}

/** Het 7-daagse onbeperkte plan van een provider (de gangbare reisduur, vergelijkbaar over providers). */
function unlimited7(offers, provider) {
  return offers.unlimited.find((r) => r.provider === provider && r.days === 7) || null;
}

const MODES = {
  // Beide verkopen vaste GB-plannen: vergelijk de laagste prijs per GB.
  perGb: { pick: bestFixed, value: (r) => r.perGb },
  // Eén van beide verkoopt alleen onbeperkt (bv. Holafly): vergelijk de prijs van het 7-daagse plan.
  unlimited7: { pick: unlimited7, value: (r) => r.price },
};

/**
 * Vergelijking A vs B. Eerst per GB (beide hebben vaste plannen), anders op de prijs van het
 * 7-daagse onbeperkte plan. `mode` zegt welke gebruikt is, zodat de pagina eerlijk kan benoemen
 * wat er vergeleken wordt.
 */
export function getComparison(a, b, modes = Object.keys(MODES)) {
  for (const mode of modes) {
    const { pick, value } = MODES[mode];
    const shared = [];
    for (const d of DESTINATIONS) {
      const o = offersFor(d.slug, [a, b]);
      const ra = pick(o, a);
      const rb = pick(o, b);
      if (ra && rb) {
        const va = value(ra);
        const vb = value(rb);
        shared.push({ destination: d, a: ra, b: rb, winner: va === vb ? null : va < vb ? a : b, currency: o.currency });
      }
    }
    if (shared.length >= MIN_SHARED_DESTINATIONS) {
      const wins = { [a]: 0, [b]: 0 };
      for (const s of shared) if (s.winner) wins[s.winner] += 1;
      const dates = shared.flatMap((s) => [s.a.fetchedAt, s.b.fetchedAt]).filter(Boolean).sort();
      return { a, b, mode, shared, wins, fetchedAt: dates[0] || null, hasPage: true };
    }
  }
  return { a, b, mode: "perGb", shared: [], wins: { [a]: 0, [b]: 0 }, fetchedAt: null, hasPage: false };
}

export function validPairs() {
  return PAIRS.filter(([a, b]) => getComparison(a, b).hasPage);
}

/** Alternatieven voor een provider: andere providers die genoeg bestemmingen delen. */
export function getAlternatives(provider) {
  const list = [];
  for (const other of PROVIDER_SLUGS) {
    // Een lapsed ander telt niet mee: dit is een ranglijst, en die draait alleen op verse prijzen.
    if (other === provider || lapsedSince(other)) continue;
    const c = getComparison(provider, other);
    if (c.hasPage) list.push({ provider: other, comparison: c });
  }
  list.sort((x, y) => y.comparison.shared.length - x.comparison.shared.length);
  return list;
}

export function providersWithAlternatives() {
  return PROVIDER_SLUGS.filter((p) => getAlternatives(p).length >= 1);
}

/** Providers die in minstens één gepubliceerde bestemming geverifieerde prijzen hebben (of lapsed zijn). */
export function providersWithData() {
  const set = new Set(lapsedMap().keys());
  for (const d of DESTINATIONS) {
    const o = getOffers(d.slug);
    if (o.hasPage) o.providers.forEach((p) => set.add(p));
  }
  return PROVIDER_SLUGS.filter((p) => set.has(p));
}

/** Overzicht van één provider over alle bestemmingen: dekking, goedkoopste per GB, prijsbereik. */
export function getProviderOverview(provider) {
  const rows = [];
  let hasFixed = false;
  let hasUnlimited = false;
  let cheapestUnlimited7 = null;
  for (const d of DESTINATIONS) {
    const o = offersFor(d.slug, [provider]);
    if (!o.hasPage) continue;
    const mine = o.rows.filter((r) => r.provider === provider);
    if (!mine.length) continue;
    const fixed = mine.filter((r) => !r.unlimited).sort((a, b) => a.perGb - b.perGb);
    const unl = mine.filter((r) => r.unlimited);
    if (fixed.length) hasFixed = true;
    if (unl.length) hasUnlimited = true;
    const u7 = unl.filter((r) => r.days === 7).sort((a, b) => a.price - b.price || (a.fairUseCap ? 1 : 0) - (b.fairUseCap ? 1 : 0))[0];
    if (u7 && (!cheapestUnlimited7 || u7.price < cheapestUnlimited7.price)) {
      cheapestUnlimited7 = { ...u7, destination: d.name, slug: d.slug };
    }
    rows.push({
      slug: d.slug,
      name: d.name,
      type: d.type,
      currency: o.currency,
      fetchedAt: o.fetchedAt,
      bestPerGb: fixed[0] ? fixed[0].perGb : null,
      cheapestPrice: Math.min(...mine.map((r) => r.price)),
    });
  }
  const withPerGb = rows.filter((r) => r.bestPerGb != null).sort((a, b) => a.bestPerGb - b.bestPerGb);
  const dates = rows.map((r) => r.fetchedAt).filter(Boolean).sort();
  rows.sort((a, b) => (a.bestPerGb ?? Infinity) - (b.bestPerGb ?? Infinity) || a.cheapestPrice - b.cheapestPrice);
  return {
    provider,
    destinations: rows.length,
    rows,
    lowestPerGb: withPerGb[0] || null,
    cheapestUnlimited7,
    hasFixed,
    hasUnlimited,
    currency: rows[0]?.currency || SITE.currency,
    fetchedAt: dates[0] || null,
  };
}

/**
 * Hoe een provider per bestemming scoort tegen de rest: op prijs per GB als hij vaste plannen
 * verkoopt, anders op het 7-daagse onbeperkte plan. Alleen bestemmingen waar minstens één andere
 * provider meedoet. Basis voor het oordeel (voor- en nadelen) op de reviewpagina.
 */
export function getProviderStanding(provider) {
  const ov = getProviderOverview(provider);
  const mode = ov.hasFixed ? "perGb" : "unlimited7";
  const { value } = MODES[mode];
  // Onbeperkt: alleen plannen met minstens 1 GB/dag op volle snelheid (zelfde regel als de verdict-
  // kaarten), anders "wint" een 0,5 GB/dag-plan van een echt onbeperkt plan.
  const pick = mode === "perGb"
    ? bestFixed
    : (o, p) => o.unlimited.find((r) => r.provider === p && r.days === 7 && (r.dailyGb == null || r.dailyGb >= MIN_DAILY_GB_FOR_VERDICT)) || null;
  const rows = [];
  for (const r of ov.rows) {
    const o = offersFor(r.slug, [provider]);
    const own = pick(o, provider);
    if (!own) continue;
    const others = o.providers
      .filter((p) => p !== provider)
      .map((p) => ({ provider: p, row: pick(o, p) }))
      .filter((x) => x.row)
      .sort((a, b) => value(a.row) - value(b.row));
    if (!others.length) continue;
    const mine = value(own);
    const best = others[0];
    rows.push({
      slug: r.slug,
      name: r.name,
      currency: o.currency,
      mine,
      rank: others.filter((x) => value(x.row) < mine).length + 1,
      of: others.length + 1,
      cheapestOther: best.provider,
      cheapestOtherValue: value(best.row),
      // >0: zoveel procent duurder dan de goedkoopste andere; <0: zoveel goedkoper dan de beste andere.
      gapPct: ((mine - value(best.row)) / value(best.row)) * 100,
    });
  }
  const cheapest = rows.filter((r) => r.rank === 1).sort((a, b) => a.gapPct - b.gapPct);
  const pricier = rows.filter((r) => r.gapPct > 0).sort((a, b) => b.gapPct - a.gapPct);
  const ranks = rows.map((r) => r.rank).sort((a, b) => a - b);
  const fields = rows.map((r) => r.of).sort((a, b) => a - b);
  return {
    // In de goedkoopste helft van de aanbieders in die bestemming.
    topHalf: rows.filter((r) => r.rank <= Math.ceil(r.of / 2)).length,
    medianOf: fields.length ? fields[Math.floor(fields.length / 2)] : null,
    mode,
    compared: rows.length,
    cheapest,
    pricier,
    medianRank: ranks.length ? ranks[Math.floor(ranks.length / 2)] : null,
  };
}

/**
 * Goedkoopste plan per reisduur en datahoeveelheid: het plan moet minstens zo lang geldig zijn als de
 * reis en minstens zoveel GB hebben. Onbeperkt volgt dezelfde regel als de kaart "goedkoopste
 * onbeperkte": geen daglimiet, of minstens 1 GB per dag op volle snelheid.
 */
export function durationMatrix(o, durations = [7, 10, 14, 30], sizes = [3, 10, 20]) {
  // Goedkoopste plan, plus het goedkoopste van een ANDERE aanbieder: één merk wint anders elke cel.
  const cheapest = (list) => {
    const sorted = [...list].sort((a, b) => a.price - b.price);
    const best = sorted[0] || null;
    return best ? { ...best, next: sorted.find((r) => r.provider !== best.provider) || null } : null;
  };
  return durations.map((d) => ({
    days: d,
    fixed: sizes.map((s) => cheapest(o.fixed.filter((r) => r.days >= d && r.dataGb >= s))),
    unlimited: cheapest(o.unlimited.filter((r) => r.days >= d && (r.dailyGb == null || r.dailyGb >= MIN_DAILY_GB_FOR_VERDICT))),
  }));
}
