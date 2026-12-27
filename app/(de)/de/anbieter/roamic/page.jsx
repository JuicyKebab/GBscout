// Duitse pagina over Roamic (/de/anbieter/roamic). Roamic staat NIET in data/plans.json: roamic.com zet een
// botcontrole voor de hele site en die omzeilen we niet. De Roamic-prijzen hieronder zijn daarom een handmatige,
// gedateerde momentopname. De prijzen van de andere aanbieders komen wel live uit onze dataset.
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import FaqList from "@/components/FaqList";
import JsonLd from "@/components/JsonLd";
import { planLabel } from "@/components/PlanTable";
import { getOffers } from "@/lib/data";
import { offersInEur } from "@/lib/fx";
import { deBySlug, money, gb, days, fullDate } from "@/lib/i18n";
import { outbound, providerName } from "@/lib/providers";
import { breadcrumbJsonLd } from "@/lib/schema";

// Bij een update: prijzen EN datum samen aanpassen, met bron.
const SNAPSHOT = "2026-11-19";
const SOURCES = {
  fox: "https://esimfox.com/de/blog/sim-cards/roamic-erfahrungen",
  teltarif: "https://www.teltarif.de/esim-roaming-blackfriday-mobilfunk/news/107859.html",
  giga: "https://www.giga.de/tech/ich-war-mit-roamic-in-thailand-so-zuverlaessig-hat-die-esim-wirklich-funktioniert--01KPWMBF3EKHNE2AGZN4FVV7TX",
};
const ROAMIC = [
  { slug: "turkey", plans: [[5, 21, 3.99], [10, 30, 6.49], [20, 30, 10.99]] },
  { slug: "united-states", plans: [[5, 21, 4.99], [10, 30, 7.99], [20, 30, 14.99]] },
  { slug: "thailand", plans: [[5, 21, 4.99], [10, 30, 8.99], [20, 30, 15.99]] },
];

export const metadata = {
  title: "Roamic Erfahrungen: Preise, Regeln und Alternativen",
  description:
    "Roamic im Preisvergleich: Was die eSIM für die Türkei, die USA und Thailand kostet, was „unbegrenzt“ heißt, was Kunden berichten und welche Anbieter günstiger sind.",
  alternates: { canonical: "/de/anbieter/roamic" },
  openGraph: { locale: "de_DE" },
};

const LINK = "underline underline-offset-2 hover:text-stone-900";
const Ext = ({ href, children }) => <a href={href} rel="noopener nofollow" target="_blank" className={LINK}>{children}</a>;

// Per Roamic-pakket: goedkoopste tarief per aanbieder met minstens evenveel GB en minstens even lang geldig.
function compare() {
  return ROAMIC.flatMap(({ slug, plans }) => {
    const o = offersInEur(getOffers(slug));
    const d = deBySlug(slug);
    if (!o?.hasPage || !d) return [];
    const rows = plans.map(([dataGb, validity, price]) => {
      const best = new Map();
      for (const r of o.fixed) {
        if (r.dataGb < dataGb || r.days < validity) continue;
        if (!best.has(r.provider) || r.price < best.get(r.provider).price) best.set(r.provider, r);
      }
      const all = [...best.values()].sort((a, b) => a.price - b.price);
      return { dataGb, validity, price, best: all[0] || null, cheaper: all.filter((r) => r.price < price).length, total: all.length };
    });
    return [{ d, o, rows }];
  });
}

export default function RoamicPage() {
  const groups = compare();
  const snapshot = fullDate(SNAPSHOT, "de");
  const checked = fullDate(groups[0]?.o.fetchedAt, "de");
  const tr = groups.find((g) => g.d.slug === "turkey");
  const tr10 = tr?.rows.find((r) => r.dataGb === 10);
  const trail = [
    { name: "Start", path: "/de" },
    { name: "Roamic", path: "/de/anbieter/roamic" },
  ];
  const cheaperText = tr10?.best
    ? tr10.cheaper
      ? `In unserem Vergleich sind ${tr10.cheaper} von ${tr10.total} Anbietern für mindestens 10 GB und 30 Tage günstiger, am günstigsten ist ${providerName(tr10.best.provider)} mit ${money(tr10.best.price, "EUR", "de")}.`
      : `In unserem Vergleich ist für mindestens 10 GB und 30 Tage kein Anbieter günstiger.`
    : "";
  const faqs = [
    {
      q: "Ist Roamic seriös?",
      a: "Hinter Roamic steht laut Impressum die Bytetravel S.A. aus Sant Cugat del Vallès bei Barcelona. AGB, Erstattungsregeln und Fair-Use-Richtlinie sind veröffentlicht. Wir haben selbst keine Roamic-eSIM gekauft.",
    },
    {
      q: "Was kostet Roamic für die Türkei?",
      a: `Am ${snapshot} kosteten 5 GB für 21 Tage 3,99 €, 10 GB für 30 Tage 6,49 € und 20 GB für 30 Tage 10,99 €. ${cheaperText}`,
    },
    {
      q: "Ist Roamic wirklich unbegrenzt?",
      a: "Nicht mit voller Geschwindigkeit. Laut Fair-Use-Richtlinie bekommst du in der Regel 3 GB pro 24 Stunden, danach sinkt das Tempo auf 1 Mbit/s bis zum nächsten Zeitraum.",
    },
    {
      q: "Bekomme ich bei Roamic mein Geld zurück?",
      a: "Für eine nicht aktivierte eSIM laut Erstattungsrichtlinie ja, bis 6 Monate nach dem Kauf. Nach der Aktivierung schließen die AGB eine Erstattung aus, außer wenn sie gesetzlich vorgeschrieben ist.",
    },
    {
      q: "Sind Roamic, Roamix und Roamless dasselbe?",
      a: "Nein, das sind drei verschiedene Anbieter. Roamix und Roamless stehen mit täglich geprüften Preisen in unserem Vergleich, Roamic nicht.",
    },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Breadcrumbs trail={trail} label="Brotkrumen-Navigation" />
      <h1 className="mt-6 text-3xl font-semibold text-balance text-stone-900 sm:text-4xl">
        Roamic Erfahrungen: Preise, Regeln und Alternativen
      </h1>
      <p className="mt-4 text-lg text-pretty text-stone-800">
        Roamic ist günstig, aber oft nicht am günstigsten. 10 GB für 30 Tage in der Türkei kosteten am {snapshot} 6,49 €. {cheaperText}
      </p>
      <p className="mt-3 text-sm text-pretty text-stone-600">
        Roamic lässt keine automatische Preisprüfung zu. Die Roamic-Preise auf dieser Seite sind deshalb eine Momentaufnahme vom{" "}
        {snapshot}, die Preise der anderen Anbieter wurden {checked ? `am ${checked}` : "zuletzt"} geprüft. Wir haben Roamic nicht selbst
        getestet und bekommen von Roamic keine Provision. Links zu anderen Anbietern können Affiliate-Links sein.
      </p>

      <section aria-labelledby="preise" className="mt-10">
        <h2 id="preise" className="text-2xl font-semibold text-balance text-stone-900">Roamic-Preise im Vergleich</h2>
        <p className="mt-3 text-pretty text-stone-700">
          Rechts steht jeweils der günstigste Tarif aus unserem Vergleich mit mindestens so viel Datenvolumen und mindestens so langer
          Laufzeit.
        </p>
        {groups.map(({ d, rows }) => (
          <div key={d.slug} className="mt-6">
            <h3 className="font-semibold text-stone-900">{d.name}</h3>
            <table className="mt-2 w-full text-left text-sm">
              <caption className="sr-only">Roamic und der günstigste andere Anbieter für {d.phrase}</caption>
              <thead className="border-b border-stone-200 text-stone-700">
                <tr>
                  <th scope="col" className="py-2 pr-3 font-semibold">Paket</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">Roamic</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">Günstigster im Vergleich</th>
                  <th scope="col" className="py-2 font-semibold">Günstiger als Roamic</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 text-stone-800">
                {rows.map((r) => {
                  const link = r.best && outbound(r.best.provider, { url: r.best.url, subid: "de-roamic" });
                  return (
                    <tr key={`${r.dataGb}-${r.validity}`}>
                      <th scope="row" className="py-2 pr-3 font-medium text-stone-900">{gb(r.dataGb, "de")}, {days(r.validity, "de")}</th>
                      <td className="py-2 pr-3 tabular-nums">{money(r.price, "EUR", "de")}</td>
                      <td className="py-2 pr-3 tabular-nums">
                        {r.best ? (
                          <>
                            {money(r.best.price, "EUR", "de")}{" "}
                            <a href={link.href} rel={link.rel} target="_blank" className={LINK}>{providerName(r.best.provider)}</a>
                            <span className="block text-xs text-stone-600">{planLabel(r.best, "de")}</span>
                          </>
                        ) : "kein passender Tarif"}
                      </td>
                      <td className="py-2 tabular-nums">{r.cheaper} von {r.total}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-2 text-sm">
              <Link href={`/de/esim/${d.de}`} className={LINK}>Alle Tarife für {d.phrase}</Link>
            </p>
          </div>
        ))}
        <p className="mt-4 text-xs text-pretty text-stone-600">
          Roamic-Preise: deutsche Produktseiten, abgelesen von <Ext href={SOURCES.fox}>eSIM FOX am {snapshot}</Ext>, einem
          Mitbewerber von Roamic. Den Türkei-Preis für 10 GB nennt auch{" "}
          <Ext href={SOURCES.teltarif}>teltarif.de am 27. November 2026</Ext>. Preise der anderen Anbieter: aus US-Dollar zum
          EZB-Kurs umgerechnet.
        </p>
      </section>

      <section aria-labelledby="regeln" className="mt-10">
        <h2 id="regeln" className="text-2xl font-semibold text-balance text-stone-900">Was du vor dem Kauf wissen solltest</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-pretty text-stone-700">
          <li><strong>Unbegrenzt hat ein Tageslimit:</strong> in der Regel 3 GB pro 24 Stunden mit vollem Tempo, danach 1 Mbit/s. Sieben Tage kosteten am {snapshot} 10,99 € für die Türkei, 18,99 € für die USA und 16,99 € für Thailand.</li>
          <li><strong>Hotspot:</strong> erlaubt. Bei unbegrenzten Tarifen verbietet Roamic „übermäßiges Tethering“, nennt aber keine Grenze.</li>
          <li><strong>Laufzeit:</strong> höchstens 30 Tage. Sie beginnt mit der ersten Datennutzung.</li>
          <li><strong>Telefonnummer:</strong> keine. Anrufe und SMS sind nicht enthalten.</li>
          <li><strong>Türkei:</strong> eSIM vor dem Abflug kaufen und installieren, weil viele Anbieterseiten dort gesperrt sind. Mehr zur <Link href="/de/esim/tuerkei#sperre" className={LINK}>eSIM-Sperre in der Türkei</Link>.</li>
        </ul>
        <p className="mt-3 text-xs text-stone-600">
          Quelle: Bedingungen von Roamic, zusammengefasst von <Ext href={SOURCES.fox}>eSIM FOX</Ext>, Stand {snapshot}.
        </p>
      </section>

      <section aria-labelledby="berichte" className="mt-10">
        <h2 id="berichte" className="text-2xl font-semibold text-balance text-stone-900">Was Kunden und Tester berichten</h2>
        <div className="mt-3 space-y-3 text-pretty text-stone-700">
          <p>
            Auf Trustpilot stand Roamic am {snapshot} bei 4,7 von 5 Sternen aus 23.383 Bewertungen. 3 % gaben nur einen Stern. In den 20
            neuesten Ein-Stern-Bewertungen ging es bei etwa der Hälfte um keine oder sehr schwache Verbindung, genannt wurden die Türkei,
            die Schweiz, Serbien und Ägypten. Andere klagten über die Drosselung oder den Support (
            <Ext href={SOURCES.fox}>Auswertung von eSIM FOX</Ext>).
          </p>
          <p>
            Ein Autor von GIGA nutzte Roamic zwei Wochen in Thailand. In Bangkok hatte er meist 5G, auf den Inseln größtenteils stabilen
            Empfang, bei langen Bootsfahrten wenig oder keinen. Den Support brauchte er nicht. Der Artikel enthält Affiliate-Links (
            <Ext href={SOURCES.giga}>GIGA, 6. Juni 2026</Ext>).
          </p>
        </div>
      </section>

      <FaqList faqs={faqs} heading="Häufige Fragen zu Roamic" />
      <JsonLd data={breadcrumbJsonLd(trail)} />
    </div>
  );
}
