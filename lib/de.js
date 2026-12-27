// Gegevens voor de Duitse pagina's: welke van de Duitse reiseziele een vergelijking hebben, en hreflang.
import { DE_DESTINATIONS, deBySlug } from "./i18n";
import { getOffers } from "./data";
import { offersInEur } from "./fx";

/** Duitse bestemmingen met een eigen vergelijkingspagina (zelfde drempel als de Engelse site) en een koers. */
export function deDestinationsWithPage() {
  return DE_DESTINATIONS.filter((d) => getOffers(d.slug).hasPage && offersInEur(getOffers(d.slug)));
}

/** hreflang-paar voor een Engelse bestemmingspagina, of null als er geen Duitse versie is. */
export function destinationAlternates(slug) {
  const d = deBySlug(slug);
  if (!d || !deDestinationsWithPage().some((x) => x.slug === slug)) return null;
  return { en: `/esim/${slug}`, de: `/de/esim/${d.de}`, "x-default": `/esim/${slug}` };
}

export const HOME_ALTERNATES = { en: "/", de: "/de", "x-default": "/" };

// Netten per land: aanbieders schrijven dezelfde operator op veel manieren ("Tigo", "tiGO", "Yas"), vaak onder een
// oude merknaam. De regex telt ze samen; `note` legt een naamswijziging uit die in de lijst verwarrend is.
const NETWORKS = {
  turkey: { nets: [["Turkcell", /turkcell/i], ["Vodafone", /vodafone/i], ["Türk Telekom", /t[uü]rk tele[kc]om|avea/i]] },
  albania: { nets: [["One", /^one\b|^amc|albtelecom/i], ["Vodafone", /vodafone/i]], note: "One Albania ist 2023 aus One Telecommunications und ALBtelecom entstanden. AMC ist ein alter Name von One." },
  kosovo: { nets: [["Vala", /vala/i], ["IPKO", /ipko/i], ["Monaco Telecom", /monaco/i]], note: "Monaco Telecom ist der langjährige Partner von Vala." },
  montenegro: { nets: [["m:tel", /^m[:-]?tel/i], ["Crnogorski Telekom", /telekom|t-mobile|monet/i], ["One", /\bone\b|telenor/i]], note: "Telenor heißt in Montenegro seit März 2022 One." },
  serbia: { nets: [["Yettel", /yettel|telenor|mobtel/i], ["A1", /\ba1\b|vip/i], ["Telekom Srbija", /telekom|\bmts\b/i]], note: "Telenor heißt in Serbien seit März 2022 Yettel, Vip seit 2021 A1. In den Tarifdaten stehen oft noch die alten Namen." },
  "bosnia-and-herzegovina": { nets: [["BH Telecom", /^bh\b/i], ["HT Eronet", /eronet/i], ["m:tel", /^m[:-]?tel/i]] },
  "north-macedonia": { nets: [["A1", /\ba1\b|vip/i], ["Makedonski Telekom", /makedonski|t-mobile|telekom\.mk|mobimak/i]], note: "Vip heißt in Nordmazedonien seit 2019 A1." },
  india: { nets: [["Airtel", /airtel/i], ["Jio", /jio/i], ["Vi (Vodafone Idea)", /^vi\b|vodafone|idea/i]], note: "Vi ist die gemeinsame Marke von Vodafone und Idea." },
  brazil: { nets: [["TIM", /\btim\b/i], ["Vivo", /vivo/i], ["Claro", /claro/i]] },
  "costa-rica": { nets: [["Claro", /claro/i], ["Liberty", /liberty|movistar|telef[oó]nica/i], ["ICE (kölbi)", /\bice\b|k[oö]lbi/i]], note: "Movistar heißt in Costa Rica seit Juni 2022 Liberty. Manche Anbieter führen noch den alten Namen." },
  "dominican-republic": { nets: [["Altice", /altice/i], ["Claro", /claro/i]] },
  "new-zealand": { nets: [["Spark", /spark|nz telecom/i], ["One NZ", /one nz|vodafone/i], ["2degrees", /2 ?degrees/i]], note: "Vodafone Neuseeland heißt seit 2023 One NZ. In der Liste kommen beide Namen vor, das Netz ist dasselbe." },
  georgia: { nets: [["Magti", /magti/i], ["Silknet (Geocell)", /geocell|silknet/i], ["Cellfie", /cellfie|beeline|mobitel/i]], note: "Beeline heißt in Georgien inzwischen Cellfie, und Geocell gehört seit 2018 zu Silknet. Viele Anbieter führen noch die alten Namen." },
  "south-korea": { nets: [["SK Telecom", /^sk/i], ["LG U+", /^lg/i], ["KT", /^kt\b/i]] },
  "saudi-arabia": { nets: [["STC", /stc/i], ["Mobily", /mobily/i], ["Zain", /zain/i]] },
  tanzania: { nets: [["Yas (Tigo)", /tigo|\byas\b/i], ["Airtel", /airtel|zain|celtel/i], ["Halotel", /halotel/i], ["Vodacom", /vodacom/i]], note: "Tigo heißt in Tansania seit November 2024 Yas. Zain und Celtel sind alte Namen von Airtel." },
  kenya: { nets: [["Safaricom", /safaricom/i], ["Airtel", /airtel|zain|celtel/i]], note: "Zain und Celtel sind alte Namen von Airtel." },
  malaysia: { nets: [["Maxis", /maxis/i], ["CelcomDigi", /celcom|digi/i], ["U Mobile", /u[ -]?mobile/i]], note: "Celcom und Digi haben sich 2022 zu CelcomDigi zusammengeschlossen. In den Tarifdaten stehen oft noch die alten Namen." },
  peru: { nets: [["Movistar", /movistar|telef[oó]nica/i], ["Claro", /claro/i], ["Entel", /entel|nextel/i]], note: "Nextel ist in Peru der alte Name von Entel." },
  singapore: { nets: [["M1", /^m1/i], ["StarHub", /star ?hub/i], ["Singtel", /singtel/i], ["Simba", /simba/i]] },
  argentina: { nets: [["Movistar", /movistar|telef[oó]nica/i], ["Claro", /claro|^amx/i], ["Personal", /personal/i]] },
  "hong-kong": { nets: [["SmarTone", /smartone/i], ["csl", /csl|hkt/i], ["Hutchison", /^3|h3g|hutchi/i]], note: "3, 3HK und H3G stehen alle für das Netz von Hutchison." },
  colombia: { nets: [["Claro", /claro|comcel/i], ["Movistar", /movistar|telef[oó]nica/i], ["Tigo", /tigo/i]] },
  taiwan: { nets: [["Chunghwa Telecom", /chung ?h?wa|^cht/i], ["Taiwan Mobile", /taiwan mobile/i], ["Far EasTone", /far ?eas|^fet/i]] },
  chile: { nets: [["WOM", /wom|nextel/i], ["Movistar", /movistar|telef[oó]nica/i], ["Claro", /claro/i], ["Entel", /entel/i]], note: "Nextel ist in Chile der alte Name von WOM." },
  israel: { nets: [["Pelephone", /pelephone/i], ["Hot Mobile", /hot/i], ["Cellcom", /cellcom/i], ["Partner", /partner/i]] },
};

/** Hoeveel aanbieders elk netwerk noemen, meest genoemde eerst. `nets` komt uit networksByProvider(). */
export function networkCounts(slug, nets) {
  const counts = (NETWORKS[slug]?.nets || [])
    .map(([name, re]) => ({ name, count: nets.filter((n) => n.networks.some((x) => re.test(x))).length }))
    .filter((n) => n.count > 0);
  return { counts: counts.sort((a, b) => b.count - a.count), note: NETWORKS[slug]?.note || null };
}
