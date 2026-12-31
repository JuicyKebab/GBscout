// `promo` = de kortingscode die de provider ons als affiliate heeft toegekend. LAAT DE DEFAULTS
// LEEG. Vul NOOIT een verzonnen of geraden code in: een niet-werkende code schaadt de bezoeker
// en onze geloofwaardigheid. Zodra een netwerk ons een ECHTE code uitgeeft, zet die in de
// bijbehorende env-var (NEXT_PUBLIC_PROMO_<PROVIDER>) in de buildomgeving -- dan verschijnt de
// "Use code ..."-regel vanzelf naast de affiliate-CTA. Zonder code wordt er niets getoond.

// Travelpayouts biedt voor GigSky alleen deze vaste link (opent app.gigsky.com, geen deeplink of sub-id).
const GIGSKY_AFF = "https://gigsky.tpk.ro/HZrlOsC1";

export const PROVIDERS = {
  airalo: { name: "Airalo", site: "https://www.airalo.com", affEnv: "AFF_AIRALO", promo: process.env.NEXT_PUBLIC_PROMO_AIRALO || "" },
  holafly: { name: "Holafly", site: "https://esim.holafly.com", affEnv: "AFF_HOLAFLY", promo: process.env.NEXT_PUBLIC_PROMO_HOLAFLY || "" },
  saily: { name: "Saily", site: "https://saily.com", affEnv: "AFF_SAILY", promo: process.env.NEXT_PUBLIC_PROMO_SAILY || "" },
  nomad: { name: "Nomad", site: "https://www.nomadesim.com", affEnv: "AFF_NOMAD", promo: process.env.NEXT_PUBLIC_PROMO_NOMAD || "" },
  ubigi: { name: "Ubigi", site: "https://www.ubigi.com", affEnv: "AFF_UBIGI", promo: process.env.NEXT_PUBLIC_PROMO_UBIGI || "" },
  yesim: { name: "Yesim", site: "https://yesim.app", affEnv: "AFF_YESIM", promo: process.env.NEXT_PUBLIC_PROMO_YESIM || "" },
  jetpac: { name: "Jetpac", site: "https://www.jetpacglobal.com", affEnv: "AFF_JETPAC", promo: process.env.NEXT_PUBLIC_PROMO_JETPAC || "" },
  // Roam2Go: de affiliate-code zit al in elke URL (?codi=gbscout, uit hun feed), dus geen
  // AFF-template nodig. Code GBSCOUT uitgegeven door Roam2Go (mail 21 dec 2026), via env gezet.
  roam2go: { name: "Roam2Go", site: "https://roam2go.com/en/?codi=gbscout", affEnv: "AFF_ROAM2GO", affiliateInUrl: true, promo: process.env.NEXT_PUBLIC_PROMO_ROAM2GO || "" },
  // shibaSIM en Corelinx (afspraak 26 dec 2026): de code zit al in elke feed-URL (?ref=gbscout,
  // ?aff=GBSCOUT), dus geen AFF-template nodig.
  shibasim: { name: "shibaSIM", site: "https://shibasim.net/en?ref=gbscout", affEnv: "AFF_SHIBASIM", affiliateInUrl: true, promo: process.env.NEXT_PUBLIC_PROMO_SHIBASIM || "" },
  corelinx: { name: "Corelinx", site: "https://corelinx.net/?aff=GBSCOUT", affEnv: "AFF_CORELINX", affiliateInUrl: true, promo: process.env.NEXT_PUBLIC_PROMO_CORELINX || "" },
  // ChoEsim (27 dec 2026): code ANTHONYS50 zit in elke URL, zie scripts/providers/choesim.mjs.
  choesim: { name: "ChoEsim", site: "https://choesim.com/r/ANTHONYS50", affEnv: "AFF_CHOESIM", affiliateInUrl: true, promo: process.env.NEXT_PUBLIC_PROMO_CHOESIM || "" },
  // Roamfly (31 dec 2026): partnerfeed + aff-code, zie scripts/providers/roamfly.mjs. ANTHONY10 = 10% eerste bestelling.
  roamfly: { name: "Roamfly", site: "https://www.roamfly.co/?aff=uZyKCMRNduo9", affEnv: "AFF_ROAMFLY", affiliateInUrl: true, promo: process.env.NEXT_PUBLIC_PROMO_ROAMFLY || "ANTHONY10" },
  // Batch 27 dec 2026 (bouwlijst prio 1): publieke prijzen van de eigen site, nog zonder affiliate.
  roamix: { name: "Roamix", site: "https://roamix.app", affEnv: "AFF_ROAMIX", promo: process.env.NEXT_PUBLIC_PROMO_ROAMIX || "" },
  redex: { name: "RedEx", site: "https://www.redex.vip/?partnerId=63", affEnv: "AFF_REDEX", affiliateInUrl: true, promo: process.env.NEXT_PUBLIC_PROMO_REDEX || "" },
  roamless: { name: "Roamless", site: "https://roamless.com", affEnv: "AFF_ROAMLESS", promo: process.env.NEXT_PUBLIC_PROMO_ROAMLESS || "" },
  esimmigo: { name: "eSIMMigo", site: "https://esimmigo.com/?partner=gbscout", affEnv: "AFF_ESIMMIGO", affiliateInUrl: true, promo: process.env.NEXT_PUBLIC_PROMO_ESIMMIGO || "" },
  stixrs: { name: "Stixrs", site: "https://stixrs.com", affEnv: "AFF_STIXRS", promo: process.env.NEXT_PUBLIC_PROMO_STIXRS || "" },
  // ZIWM (31 dec 2026): 10%, 30 dagen, partner=gbscout in elke URL, zie scripts/providers/ziwm.mjs.
  ziwm: { name: "ZIWM", site: "https://esim.ziwm.com/?partner=gbscout", affEnv: "AFF_ZIWM", affiliateInUrl: true, promo: process.env.NEXT_PUBLIC_PROMO_ZIWM || "" },
  airplans: { name: "AirPlans", site: "https://airplans.app/?ref=gbscout", affEnv: "AFF_AIRPLANS", affiliateInUrl: true, promo: process.env.NEXT_PUBLIC_PROMO_AIRPLANS || "" },
  simplyesims: { name: "Simply eSIMs", site: "https://simplyesims.com/?ref=gbscout", affEnv: "AFF_SIMPLYESIMS", affiliateInUrl: true, promo: process.env.NEXT_PUBLIC_PROMO_SIMPLYESIMS || "" },
  redsim: { name: "Redsim", site: "https://redsim.app", affEnv: "AFF_REDSIM", promo: process.env.NEXT_PUBLIC_PROMO_REDSIM || "" },
  telcomia: { name: "Telcomia", site: "https://www.telcomia.com", affEnv: "AFF_TELCOMIA", promo: process.env.NEXT_PUBLIC_PROMO_TELCOMIA || "" },
  esimx: { name: "eSIMX", site: "https://esimx.com", affEnv: "AFF_ESIMX", promo: process.env.NEXT_PUBLIC_PROMO_ESIMX || "" },
  microesim: { name: "MicroEsim", site: "https://www.microesim.com", affEnv: "AFF_MICROESIM", promo: process.env.NEXT_PUBLIC_PROMO_MICROESIM || "" },
  abestesim: { name: "abesteSIM", site: "https://abestesim.com/?currency=USD", affEnv: "AFF_ABESTESIM", promo: process.env.NEXT_PUBLIC_PROMO_ABESTESIM || "" },
  purasim: { name: "Purasim", site: "https://purasim.com/en?currency=USD", affEnv: "AFF_PURASIM", promo: process.env.NEXT_PUBLIC_PROMO_PURASIM || "" },
  alooui: { name: "AloOui", site: "https://www.alooui.com", affEnv: "AFF_ALOOUI", promo: process.env.NEXT_PUBLIC_PROMO_ALOOUI || "" },
  gigsky: { name: "GigSky", site: GIGSKY_AFF, affEnv: "AFF_GIGSKY", affiliateInUrl: true, promo: process.env.NEXT_PUBLIC_PROMO_GIGSKY || "" },
};

export const PROVIDER_SLUGS = Object.keys(PROVIDERS);

// Providers that get a page per destination (/providers/<provider>/<destination>). Every other
// provider has one review page and its plans on the destination pages. In Search Console these
// pages only draw impressions for brands people search by name, so a provider is added here once
// its review page shows demand (rule of thumb: more than 50 impressions in three months).
const DESTINATION_PAGE_PROVIDERS = new Set(["airalo", "holafly", "saily", "ubigi", "yesim", "roam2go", "shibasim", "corelinx"]);
export const hasDestinationPages = (slug) => DESTINATION_PAGE_PROVIDERS.has(slug);

/** De (echte, via env gezette) kortingscode van een provider, of "" als er geen is. */
export function providerPromo(slug) {
  return PROVIDERS[slug]?.promo || "";
}

// Mensvriendelijke bestemmingspagina per provider. De `source_url` in data/plans.json is de
// URL waar het scraperscript de data haalde (bij Airalo een JSON-API) en mag nooit als link
// naar bezoekers dienen. Providers zonder sjabloon vallen terug op hun eigen `source_url`.
// Ubigi heeft sinds eind november 2026 een eigen winkelpagina per bestemming
// (cellulardata.ubigi.com/esim-<land>/); de oude catalogus voor alle landen leidt nu om naar een
// lijst. Paginaslugs die van de onze afwijken: sync houden met scripts/providers/ubigi.mjs.
const UBIGI_PAGE_SLUG = { "hong-kong": "hong-kong-sar-china", uae: "united-arab-emirates", global: "world" };

// Saily's land-slug wijkt soms af van de onze (sync houden met scripts/providers/saily.mjs).
const SAILY_PAGE_SLUG = { uae: "united-arab-emirates" };

const DESTINATION_PAGE = {
  airalo: (slug) => `https://www.airalo.com/${slug}-esim`,
  ubigi: (slug) => `https://cellulardata.ubigi.com/esim-${UBIGI_PAGE_SLUG[slug] || slug}/?wmc-currency=USD`,
  saily: (slug) => `https://saily.com/esim-${SAILY_PAGE_SLUG[slug] || slug}/`,
  gigsky: () => GIGSKY_AFF, // source_url is hun API; elke knop gaat via de affiliatelink
};

export function destinationUrl(provider, slug) {
  const build = DESTINATION_PAGE[provider];
  return build ? build(slug) : null;
}

export function providerName(slug) {
  return PROVIDERS[slug]?.name || slug;
}

// Canoniek paar -> "a-vs-b". Alleen paren waarvoor beide providers prijsdata hebben worden
// geindexeerd (zie lib/data.js). De omgekeerde volgorde redirect via next.config.mjs.
export const PAIRS = [
  ["airalo", "holafly"],
  ["saily", "airalo"],
  ["airalo", "nomad"],
  ["airalo", "ubigi"],
  ["roamless", "airalo"],
  ["airalo", "yesim"],
  ["airalo", "jetpac"],
  ["holafly", "saily"],
  ["ubigi", "yesim"],
];

export const pairSlug = ([a, b]) => `${a}-vs-${b}`;

export function parsePair(slug) {
  const hit = PAIRS.find((p) => pairSlug(p) === slug);
  return hit || null;
}

/**
 * Uitgaande link. Met een affiliate-template in de omgeving (AFF_<PROVIDER>) gaat de klik via
 * de affiliate-URL en krijgt de link rel="sponsored". Zonder template: gewone provider-URL.
 * `subid` = paginanaam, zodat het netwerk de omzet per pagina kan toewijzen.
 */
export function outbound(providerSlug, { url, subid }) {
  const p = PROVIDERS[providerSlug];
  const target = url || p?.site || "#";
  const template = p ? process.env[p.affEnv] : "";
  if (template) {
    const href = template
      .replaceAll("{url}", encodeURIComponent(target))
      .replaceAll("{subid}", encodeURIComponent(subid || "site"));
    return { href, rel: "sponsored nofollow noopener", affiliate: true };
  }
  if (p?.affiliateInUrl) return { href: target, rel: "sponsored nofollow noopener", affiliate: true };
  return { href: target, rel: "noopener", affiliate: false };
}
