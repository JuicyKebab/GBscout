// Taalondersteuning. Engels blijft de hoofdversie op "/"; Duits staat op "/de" voor een kleine set
// bestemmingen buiten de EU (binnen de EU roamen Duitse abonnees zonder meerkosten, daar is weinig vraag).
// Componenten nemen `lang` ("en" standaard) en halen hun teksten uit T[lang].

// Duitse bestemmingen: onze slug -> Duitse slug, naam en vorm in lopende zin ("eSIM für die Türkei").
// `search` = hoe Duitsers het land intypen (OpenSEO, 27 dec 2026: "esim dubai" 880/mnd tegen "esim vae" 90,
// "esim england" 480 tegen "großbritannien" 320, "esim bali" 590); komt vooraan in de titel.
// `where` = "im Kosovo" (anders "in <name>").
// `alias` = één zin die zegt dat de tarieven ook daar gelden.
export const DE_DESTINATIONS = [
  { slug: "turkey", de: "tuerkei", name: "Türkei", phrase: "die Türkei", to: "in die Türkei" },
  { slug: "united-states", de: "usa", name: "USA", phrase: "die USA", to: "in die USA" },
  { slug: "thailand", de: "thailand", name: "Thailand", phrase: "Thailand" },
  { slug: "egypt", de: "aegypten", name: "Ägypten", phrase: "Ägypten" },
  { slug: "united-kingdom", de: "grossbritannien", name: "Großbritannien", phrase: "Großbritannien", search: "England und UK", alias: "Die Tarife gelten im ganzen Vereinigten Königreich, also in England, Schottland, Wales und Nordirland." },
  { slug: "switzerland", de: "schweiz", name: "Schweiz", phrase: "die Schweiz", to: "in die Schweiz" },
  { slug: "japan", de: "japan", name: "Japan", phrase: "Japan" },
  { slug: "uae", de: "vae", name: "Vereinigte Arabische Emirate", phrase: "die VAE", to: "in die VAE", search: "Dubai und VAE", alias: "Die Tarife gelten in allen Emiraten, also auch in Dubai und Abu Dhabi." },
  { slug: "morocco", de: "marokko", name: "Marokko", phrase: "Marokko" },
  { slug: "indonesia", de: "indonesien", name: "Indonesien", phrase: "Indonesien", search: "Bali, Indonesien", alias: "Die Tarife gelten in ganz Indonesien, also auch auf Bali." },
  { slug: "canada", de: "kanada", name: "Kanada", phrase: "Kanada" },
  { slug: "mexico", de: "mexiko", name: "Mexiko", phrase: "Mexiko" },
  { slug: "vietnam", de: "vietnam", name: "Vietnam", phrase: "Vietnam" },
  { slug: "australia", de: "australien", name: "Australien", phrase: "Australien" },
  { slug: "south-africa", de: "suedafrika", name: "Südafrika", phrase: "Südafrika" },
  { slug: "tunisia", de: "tunesien", name: "Tunesien", phrase: "Tunesien" },
  { slug: "sri-lanka", de: "sri-lanka", name: "Sri Lanka", phrase: "Sri Lanka" },
  { slug: "maldives", de: "malediven", name: "Malediven", phrase: "die Malediven", to: "auf die Malediven" },
  { slug: "philippines", de: "philippinen", name: "Philippinen", phrase: "die Philippinen", to: "auf die Philippinen" },
  { slug: "china", de: "china", name: "China", phrase: "China" },
  // Uitbreiding 27 dec 2026, op Duits zoekvolume ("esim albanien" 1.900/mnd tot "esim israel" 210).
  { slug: "albania", de: "albanien", name: "Albanien", phrase: "Albanien" },
  { slug: "india", de: "indien", name: "Indien", phrase: "Indien" },
  { slug: "brazil", de: "brasilien", name: "Brasilien", phrase: "Brasilien" },
  { slug: "costa-rica", de: "costa-rica", name: "Costa Rica", phrase: "Costa Rica" },
  { slug: "dominican-republic", de: "dominikanische-republik", name: "Dominikanische Republik", phrase: "die Dominikanische Republik", to: "in die Dominikanische Republik", alias: "Die Tarife gelten im ganzen Land, also auch in Punta Cana." },
  { slug: "new-zealand", de: "neuseeland", name: "Neuseeland", phrase: "Neuseeland" },
  { slug: "georgia", de: "georgien", name: "Georgien", phrase: "Georgien" },
  { slug: "south-korea", de: "suedkorea", name: "Südkorea", phrase: "Südkorea" },
  { slug: "saudi-arabia", de: "saudi-arabien", name: "Saudi-Arabien", phrase: "Saudi-Arabien" },
  { slug: "tanzania", de: "tansania", name: "Tansania", phrase: "Tansania", search: "Tansania und Sansibar", alias: "Sansibar gehört zu Tansania, die Tarife gelten also auch dort." },
  { slug: "kenya", de: "kenia", name: "Kenia", phrase: "Kenia" },
  { slug: "malaysia", de: "malaysia", name: "Malaysia", phrase: "Malaysia" },
  { slug: "peru", de: "peru", name: "Peru", phrase: "Peru" },
  { slug: "singapore", de: "singapur", name: "Singapur", phrase: "Singapur" },
  { slug: "argentina", de: "argentinien", name: "Argentinien", phrase: "Argentinien" },
  { slug: "hong-kong", de: "hongkong", name: "Hongkong", phrase: "Hongkong", alias: "Für Festlandchina haben wir eine eigene Seite." },
  { slug: "colombia", de: "kolumbien", name: "Kolumbien", phrase: "Kolumbien" },
  { slug: "taiwan", de: "taiwan", name: "Taiwan", phrase: "Taiwan" },
  { slug: "chile", de: "chile", name: "Chile", phrase: "Chile" },
  { slug: "israel", de: "israel", name: "Israel", phrase: "Israel" },
  // Balkan, 27 dec 2026: "esim kosovo" 1.600/mnd, "esim balkan", "esim montenegro" en "esim serbien" elk 1.000.
  { slug: "balkans", de: "balkan", name: "Balkan", phrase: "den Balkan", to: "auf den Balkan", where: "auf dem Balkan" },
  { slug: "kosovo", de: "kosovo", name: "Kosovo", phrase: "den Kosovo", to: "in den Kosovo", where: "im Kosovo" },
  { slug: "montenegro", de: "montenegro", name: "Montenegro", phrase: "Montenegro" },
  { slug: "serbia", de: "serbien", name: "Serbien", phrase: "Serbien" },
  { slug: "bosnia-and-herzegovina", de: "bosnien-herzegowina", name: "Bosnien und Herzegowina", phrase: "Bosnien und Herzegowina" },
  { slug: "north-macedonia", de: "nordmazedonien", name: "Nordmazedonien", phrase: "Nordmazedonien" },
];

export const deBySlug = (slug) => DE_DESTINATIONS.find((d) => d.slug === slug) || null;
export const deByDeSlug = (de) => DE_DESTINATIONS.find((d) => d.de === de) || null;

const LOCALE = { en: "en-US", de: "de-DE" };

export function money(value, currency = "USD", lang = "en") {
  if (typeof value !== "number" || !Number.isFinite(value)) return "n/a";
  return new Intl.NumberFormat(LOCALE[lang] || "en-US", { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
}

export function gb(value, lang = "en") {
  if (typeof value !== "number") return "";
  const n = Number.isInteger(value) ? String(value) : value.toFixed(1);
  return `${lang === "de" ? n.replace(".", ",") : n} GB`;
}

export function days(value, lang = "en") {
  if (lang === "de") return `${value} ${value === 1 ? "Tag" : "Tage"}`;
  return `${value} day${value === 1 ? "" : "s"}`;
}

export function fullDate(iso, lang = "en") {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(lang === "de" ? "de-DE" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

// Teksten van gedeelde componenten. Engels is identiek aan wat er stond.
export const T = {
  en: {
    unlimited: "Unlimited",
    perDay: "per day",
    perGb: "per GB",
    pricePerDay: "Price per day",
    pricePerGb: "Price per GB",
    cheapest: "Cheapest",
    lowest: "Lowest",
    fairUseCap: "daily fair-use cap",
    fairUseTitle: "The provider publishes a daily high-speed allowance; speed is throttled after it.",
    fairUseNote: "Daily fair-use cap: the provider publishes a daily high-speed allowance, and speed is throttled after it.",
    buyOn: (p) => `Buy on ${p}`,
    buyAria: (p, plan) => `Buy on ${p}, ${plan} plan (opens in a new tab)`,
    noPlans: "No plans on file for this destination yet.",
    colProvider: "Provider",
    colData: "Data",
    colValidity: "Validity",
    colPrice: "Price",
    colAction: "Action",
    scrollable: (c) => `${c}, scrollable table`,
    showMore: (n) => `Show ${n} more plans`,
    continued: (c) => `${c} (continued)`,
    affiliateNote: "Some buy links are affiliate links; ranking uses price only.",
    dataNeeded: "Data needed",
    anyAmount: "Any amount",
    gbOrMore: (g) => `${g} GB or more`,
    tripLength: "Trip length",
    anyLength: "Any length",
    daysOrMore: (d) => `${d} days or more`,
    clearFilters: "Clear filters",
    showing: (a, b) => `Showing ${a} of ${b} plans.`,
    filterNote: " Filters only narrow the list; plans stay ordered by price per GB. The highlighted row is the lowest price per GB among the plans shown, not necessarily on the whole page.",
    noMatch: "No plans match these filters. Try a lower data amount or a shorter trip length.",
    vLowest: "Lowest price per GB",
    vLowestNote: "Plans of 3 GB or more.",
    v5: "Cheapest 5 GB+ plan",
    v5Note: "Valid for 7 days or longer.",
    vUnl: "Cheapest unlimited plan",
    vUnlNote: "Valid for 7 days or longer, at least 1 GB a day at full speed. Check the provider's fair-use terms.",
    freshness: (d) => `Oldest price checked ${d}.`,
    refreshes: "Data refreshes daily.",
    faq: "Frequently asked questions",
    breadcrumb: "Breadcrumb",
  },
  de: {
    unlimited: "Unbegrenzt",
    perDay: "pro Tag",
    perGb: "pro GB",
    pricePerDay: "Preis pro Tag",
    pricePerGb: "Preis pro GB",
    cheapest: "Günstigster",
    lowest: "Günstigster",
    fairUseCap: "tägliches Fair-Use-Limit",
    fairUseTitle: "Der Anbieter nennt ein tägliches Highspeed-Volumen; danach wird gedrosselt.",
    fairUseNote: "Tägliches Fair-Use-Limit: Der Anbieter nennt ein tägliches Highspeed-Volumen, danach wird die Geschwindigkeit gedrosselt.",
    buyOn: (p) => `Bei ${p} kaufen`,
    buyAria: (p, plan) => `Bei ${p} kaufen, Tarif ${plan} (öffnet in neuem Tab)`,
    noPlans: "Für dieses Reiseziel haben wir noch keine Tarife.",
    colProvider: "Anbieter",
    colData: "Datenvolumen",
    colValidity: "Laufzeit",
    colPrice: "Preis",
    colAction: "Aktion",
    scrollable: (c) => `${c}, scrollbare Tabelle`,
    showMore: (n) => `${n} weitere Tarife anzeigen`,
    continued: (c) => `${c} (Fortsetzung)`,
    affiliateNote: "Einige Kauf-Links sind Affiliate-Links; die Reihenfolge richtet sich nur nach dem Preis.",
    dataNeeded: "Datenvolumen",
    anyAmount: "Beliebig",
    gbOrMore: (g) => `ab ${g} GB`,
    tripLength: "Reisedauer",
    anyLength: "Beliebig",
    daysOrMore: (d) => `ab ${d} Tagen`,
    clearFilters: "Filter zurücksetzen",
    showing: (a, b) => `${a} von ${b} Tarifen.`,
    filterNote: " Die Filter grenzen nur die Liste ein; die Reihenfolge bleibt nach Preis pro GB. Die markierte Zeile ist der günstigste Preis pro GB unter den angezeigten Tarifen, nicht unbedingt auf der ganzen Seite.",
    noMatch: "Kein Tarif passt zu diesen Filtern. Versuch es mit weniger Datenvolumen oder einer kürzeren Reisedauer.",
    vLowest: "Günstigster Preis pro GB",
    vLowestNote: "Tarife ab 3 GB.",
    v5: "Günstigster Tarif ab 5 GB",
    v5Note: "Mindestens 7 Tage gültig.",
    vUnl: "Günstigster unbegrenzter Tarif",
    vUnlNote: "Mindestens 7 Tage gültig, mindestens 1 GB pro Tag mit voller Geschwindigkeit. Lies die Fair-Use-Bedingungen des Anbieters.",
    freshness: (d) => `Älteste Preisprüfung: ${d}.`,
    refreshes: "Die Daten werden täglich aktualisiert.",
    faq: "Häufige Fragen",
    breadcrumb: "Brotkrumen-Navigation",
  },
};
