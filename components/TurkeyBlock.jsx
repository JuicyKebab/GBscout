import { money, fullDate } from "@/lib/i18n";
import { providerName } from "@/lib/providers";
import { planLabel } from "@/components/PlanTable";

// Aanbieders uit onze vergelijking die op de lijst van EngelliWeb staan, zoals bne IntelliNews die op
// 21 juli 2025 publiceerde (35 namen, BTK-besluiten van 10 en 17 juli 2025). Momentopname: een naam die
// hier ontbreekt kan intussen ook geblokkeerd zijn. Alleen aanpassen met een nieuwe bron erbij.
const LISTED = new Set(["saily", "airalo", "holafly", "roamless", "yesim", "ubigi"]);
const SOURCE = "https://www.intellinews.com/turkey-blocks-e-sim-providers-392021/";

const TEXT = {
  en: {
    heading: "Turkey blocks many eSIM shops: buy before you fly",
    p1: (n, listed) =>
      `In July 2025 the Turkish telecom regulator BTK blocked access to at least 35 eSIM providers, in two rulings dated 10 and 17 July. ${listed} of the ${n} providers we compare were on that list. The block covers their websites and apps on Turkish networks. eSIM technology itself is not banned.`,
    sourceLabel: "Source:",
    source: "bne IntelliNews, 21 July 2025, citing EngelliWeb",
    p2: "Buy and install your eSIM at home, and pick a plan that lasts the whole trip, because topping up from Turkey can fail. Several sellers say an eSIM installed before arrival keeps working. We have not tested that ourselves.",
    caption: "eSIM providers for Turkey and whether they were on the July 2025 block list",
    provider: "Provider",
    status: "On the July 2025 list",
    plan: "Cheapest plan, 5 GB+ and 7+ days",
    yes: "Yes",
    no: "No",
    none: "no such plan",
    note: (date) =>
      `Prices checked ${date}. The list is a snapshot from July 2025 and there is no official public one. A provider marked "No" may have been blocked since, so check its own Turkey page before you travel.`,
    summary: "Block list and prices per provider",
  },
  de: {
    heading: "eSIM-Sperre in der Türkei: vor der Abreise kaufen",
    p1: (n, listed) =>
      `Die türkische Aufsichtsbehörde BTK hat im Juli 2025 den Zugang zu mindestens 35 eSIM-Anbietern gesperrt, mit zwei Beschlüssen vom 10. und 17. Juli. ${listed} der ${n} Anbieter in diesem Vergleich standen auf der Liste. Gesperrt sind ihre Webseiten und Apps in türkischen Netzen, nicht die eSIM-Technik.`,
    sourceLabel: "Quelle:",
    source: "bne IntelliNews, 21. Juli 2025, mit Verweis auf EngelliWeb",
    p2: "Kauf und installier die eSIM zu Hause und nimm einen Tarif, der für die ganze Reise reicht: Nachbuchen kann vor Ort scheitern. Mehrere Anbieter schreiben, dass eine vorher installierte eSIM in der Türkei weiter funktioniert; selbst geprüft haben wir das nicht.",
    caption: "eSIM-Anbieter für die Türkei und ob sie im Juli 2025 auf der Sperrliste standen",
    provider: "Anbieter",
    status: "Auf der Liste vom Juli 2025",
    plan: "Günstigster Tarif ab 5 GB und 7 Tagen",
    yes: "Ja",
    no: "Nein",
    none: "kein solcher Tarif",
    note: (date) =>
      `Preise geprüft am ${date}. Die Liste ist eine Momentaufnahme vom Juli 2025, eine offizielle gibt es nicht. Auch ein Anbieter mit „Nein“ kann inzwischen gesperrt sein. Schau vor der Reise auf seine Türkei-Seite.`,
    summary: "Sperrliste und Preise pro Anbieter",
  },
};

export default function TurkeyBlock({ offers, lang = "en", id = "block" }) {
  const t = TEXT[lang];
  const rows = offers.providers
    .map((provider) => ({
      provider,
      listed: LISTED.has(provider),
      plan: offers.fixed
        .filter((r) => r.provider === provider && r.dataGb >= 5 && r.days >= 7)
        .reduce((best, r) => (!best || r.price < best.price ? r : best), null),
    }))
    .sort((a, b) => (a.plan?.price ?? Infinity) - (b.plan?.price ?? Infinity));
  const listed = rows.filter((r) => r.listed).length;
  return (
    <section aria-labelledby={id} className="mt-6 rounded-xl border border-stone-300 bg-white px-4 py-4">
      <h2 id={id} className="scroll-mt-4 text-lg font-semibold text-stone-900">{t.heading}</h2>
      <p className="mt-2 text-sm text-pretty text-stone-700">
        {t.p1(rows.length, listed)} {t.sourceLabel}{" "}
        <a href={SOURCE} rel="noopener nofollow" target="_blank" className="underline underline-offset-2 hover:text-stone-900">{t.source}</a>.
      </p>
      <p className="mt-2 text-sm text-pretty text-stone-700">{t.p2}</p>
      <details className="mt-3">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-stone-900">{t.summary}</summary>
        <table className="mt-2 w-full text-left text-sm">
          <caption className="sr-only">{t.caption}</caption>
          <thead className="border-b border-stone-200 text-stone-700">
            <tr>
              <th scope="col" className="py-2 pr-3 font-semibold">{t.provider}</th>
              <th scope="col" className="py-2 pr-3 font-semibold">{t.status}</th>
              <th scope="col" className="py-2 font-semibold">{t.plan}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200 text-stone-800">
            {rows.map((r) => (
              <tr key={r.provider}>
                <th scope="row" className="py-2 pr-3 font-medium text-stone-900">{providerName(r.provider)}</th>
                <td className="py-2 pr-3">{r.listed ? t.yes : t.no}</td>
                <td className="py-2 tabular-nums">
                  {r.plan ? `${money(r.plan.price, offers.currency, lang)} (${planLabel(r.plan, lang)})` : t.none}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      <p className="mt-2 text-xs text-stone-600">{t.note(fullDate(offers.fetchedAt, lang))}</p>
    </section>
  );
}
