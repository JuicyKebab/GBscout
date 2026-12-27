import Link from "next/link";
import { money } from "@/lib/i18n";
import { providerName } from "@/lib/providers";
import { planLabel } from "@/components/PlanTable";

// Balkan: elke aanbieder verstaat er een andere landenlijst onder. Deze zes liggen buiten de EU-roamingzone en zijn
// dus de landen waarvoor iemand de bundel koopt. De dekking komt uit de plandata zelf (offers.coverage, ISO2).
export const WESTERN_BALKANS = [
  { iso: "XK", slug: "kosovo", en: "Kosovo", de: "Kosovo" },
  { iso: "AL", slug: "albania", en: "Albania", de: "Albanien" },
  { iso: "BA", slug: "bosnia-and-herzegovina", en: "Bosnia and Herzegovina", de: "Bosnien und Herzegowina" },
  { iso: "ME", slug: "montenegro", en: "Montenegro", de: "Montenegro" },
  { iso: "MK", slug: "north-macedonia", en: "North Macedonia", de: "Nordmazedonien" },
  { iso: "RS", slug: "serbia", en: "Serbia", de: "Serbien" },
];

/** Aanbieders waarvan de Balkanbundel dit land dekt. */
export const coveredBy = (offers, iso) => offers.providers.filter((p) => offers.coverage[p]?.includes(iso));

const TEXT = {
  en: {
    heading: "Check the country list before you buy",
    intro: (n, kosovo) =>
      `Every provider draws the Balkans differently. Of the ${n} providers with a Balkans plan, ${kosovo.length ? `only ${kosovo.join(" and ")} ${kosovo.length === 1 ? "covers" : "cover"} Kosovo` : "none covers Kosovo"}. The ranking on this page does not account for that: a cheap plan may leave out a country on your route.`,
    caption: "Balkan eSIM plans: countries covered and countries left out",
    provider: "Provider",
    countries: "Countries",
    missing: "Not included",
    none: "all six included",
    plan: "Cheapest, 5 GB+ and 7+ days",
    noPlan: "unlimited only",
    note: "We check six countries outside the EU roaming zone: Albania, Bosnia and Herzegovina, Kosovo, Montenegro, North Macedonia and Serbia. The lists come from the providers' own plan data.",
    singleHeading: "Visiting one country? Compare the single-country price",
    singleCaption: "Cheapest eSIM plan per Balkan country",
    country: "Country",
  },
  de: {
    heading: "Prüf vor dem Kauf die Länderliste",
    intro: (n, kosovo) =>
      `Jeder Anbieter versteht unter „Balkan“ etwas anderes. Von den ${n} Anbietern mit Balkan-Paket ${kosovo.length ? `${kosovo.length === 1 ? "deckt nur" : "decken nur"} ${kosovo.join(" und ")} den Kosovo ab` : "deckt keiner den Kosovo ab"}. Die Reihenfolge auf dieser Seite berücksichtigt das nicht: Einem günstigen Paket kann ein Land auf deiner Route fehlen.`,
    caption: "Balkan-eSIMs: enthaltene und fehlende Länder",
    provider: "Anbieter",
    countries: "Länder",
    missing: "Nicht dabei",
    none: "alle sechs dabei",
    plan: "Günstigster Tarif ab 5 GB und 7 Tagen",
    noPlan: "nur unbegrenzt",
    note: "Geprüft haben wir sechs Länder außerhalb der EU-Roaming-Zone: Albanien, Bosnien und Herzegowina, Kosovo, Montenegro, Nordmazedonien und Serbien. Die Listen stammen aus den Tarifdaten der Anbieter.",
    singleHeading: "Nur ein Land? Dann vergleich den Einzelpreis",
    singleCaption: "Günstigster eSIM-Tarif pro Balkanland",
    country: "Land",
  },
};

const th = "py-2 pr-3 font-semibold";

/** `singles`: [{ iso, href, offers }] met de losse landen in dezelfde munt als `offers`. */
export default function BalkanBlock({ offers, singles, lang = "en", id = "countries" }) {
  const t = TEXT[lang];
  const price = (r, cur) => `${money(r.price, cur, lang)} (${planLabel(r, lang)})`;
  const rows = offers.providers
    .filter((p) => offers.coverage[p])
    .map((provider) => ({
      provider,
      count: offers.coverage[provider].length,
      missing: WESTERN_BALKANS.filter((c) => !offers.coverage[provider].includes(c.iso)).map((c) => c[lang]),
      plan: offers.fixed
        .filter((r) => r.provider === provider && r.dataGb >= 5 && r.days >= 7)
        .reduce((best, r) => (!best || r.price < best.price ? r : best), null),
    }))
    .sort((a, b) => a.missing.length - b.missing.length || (a.plan?.price ?? Infinity) - (b.plan?.price ?? Infinity));
  if (!rows.length) return null;

  return (
    <section aria-labelledby={id} className="mt-6 rounded-xl border border-stone-300 bg-white px-4 py-4">
      <h2 id={id} className="scroll-mt-4 text-lg font-semibold text-stone-900">{t.heading}</h2>
      <p className="mt-2 text-sm text-pretty text-stone-700">{t.intro(rows.length, coveredBy(offers, "XK").map(providerName))}</p>
      <table className="mt-3 w-full text-left text-sm">
        <caption className="sr-only">{t.caption}</caption>
        <thead className="border-b border-stone-200 text-stone-700">
          <tr>
            <th scope="col" className={th}>{t.provider}</th>
            <th scope="col" className={th}>{t.countries}</th>
            <th scope="col" className={th}>{t.missing}</th>
            <th scope="col" className="py-2 font-semibold">{t.plan}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-200 text-stone-800">
          {rows.map((r) => (
            <tr key={r.provider}>
              <th scope="row" className="py-2 pr-3 font-medium text-stone-900">{providerName(r.provider)}</th>
              <td className="py-2 pr-3 tabular-nums">{r.count}</td>
              <td className="py-2 pr-3">{r.missing.join(", ") || t.none}</td>
              <td className="py-2 tabular-nums">{r.plan ? price(r.plan, offers.currency) : t.noPlan}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-stone-600">{t.note}</p>

      {singles.length ? (
        <>
          <h3 className="mt-5 text-base font-semibold text-stone-900">{t.singleHeading}</h3>
          <table className="mt-2 w-full text-left text-sm">
            <caption className="sr-only">{t.singleCaption}</caption>
            <thead className="border-b border-stone-200 text-stone-700">
              <tr>
                <th scope="col" className={th}>{t.country}</th>
                <th scope="col" className={th}>{t.provider}</th>
                <th scope="col" className="py-2 font-semibold">{t.plan}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 text-stone-800">
              {singles.map(({ iso, href, offers: s }) => {
                const best = s.verdicts.cheapest5gb;
                return (
                  <tr key={iso}>
                    <th scope="row" className="py-2 pr-3 font-medium text-stone-900">
                      <Link href={href} className="underline underline-offset-2">{WESTERN_BALKANS.find((c) => c.iso === iso)[lang]}</Link>
                    </th>
                    <td className="py-2 pr-3">{best ? providerName(best.provider) : ""}</td>
                    <td className="py-2 tabular-nums">{best ? price(best, s.currency) : t.noPlan}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      ) : null}
    </section>
  );
}
