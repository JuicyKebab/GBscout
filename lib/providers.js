// `promo` = de kortingscode die de provider ons als affiliate heeft toegekend. LAAT DE DEFAULTS
// LEEG. Vul NOOIT een verzonnen of geraden code in: een niet-werkende code schaadt de bezoeker
// en onze geloofwaardigheid. Zodra een netwerk ons een ECHTE code uitgeeft, zet die in de
// bijbehorende env-var (NEXT_PUBLIC_PROMO_<PROVIDER>) in de buildomgeving -- dan verschijnt de
// "Use code ..."-regel vanzelf naast de affiliate-CTA. Zonder code wordt er niets getoond.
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
};

export const PROVIDER_SLUGS = Object.keys(PROVIDERS);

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
