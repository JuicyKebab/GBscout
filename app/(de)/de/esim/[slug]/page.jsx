// Duitse bestemmingspagina (/de/esim/<duitse-slug>). Zelfde data en rangschikking als /esim/<slug>,
// prijzen omgerekend naar euro tegen de ECB-referentiekoers (lib/fx.js). Teksten in het Duits (du-vorm).
import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import FaqList from "@/components/FaqList";
import JsonLd from "@/components/JsonLd";
import PlanTable, { planLabel } from "@/components/PlanTable";
import FilteredPlanTable from "@/components/FilteredPlanTable";
import Verdicts from "@/components/Verdicts";
import Freshness from "@/components/Freshness";
import TurkeyBlock from "@/components/TurkeyBlock";
import BalkanBlock, { WESTERN_BALKANS, coveredBy } from "@/components/BalkanBlock";
import DurationMatrix from "@/components/DurationMatrix";
import { getOffers, shownRows, durationMatrix } from "@/lib/data";
import { networksByProvider } from "@/components/DestinationGuide";
import { offersInEur } from "@/lib/fx";
import { deByDeSlug, deBySlug, money, days, fullDate } from "@/lib/i18n";
import { deDestinationsWithPage, networkCounts } from "@/lib/de";
import { outbound, providerName } from "@/lib/providers";
import { breadcrumbJsonLd, itemListJsonLd } from "@/lib/schema";

export const dynamicParams = false;

export function generateStaticParams() {
  return deDestinationsWithPage().map((d) => ({ slug: d.de }));
}

const BALKAN_EU =
  "In Kroatien, Slowenien, Griechenland, Bulgarien und Rumänien gilt das EU-Roaming, dort surfst du mit deinem deutschen Vertrag wie zu Hause. In Albanien, Bosnien und Herzegowina, Montenegro, Nordmazedonien, Serbien und im Kosovo gilt es nicht.";

const anbieter = (n) => `${n} Anbieter`;
const anbieternDat = (n) => `${n} ${n === 1 ? "Anbieter" : "Anbietern"}`;
const tarife = (n) => `${n} ${n === 1 ? "Tarif" : "Tarife"}`;

function load(slug) {
  const d = deByDeSlug(slug);
  if (!d) return null;
  const o = offersInEur(getOffers(d.slug));
  if (!o || !o.hasPage) return null;
  return { d, o };
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const x = load(slug);
  if (!x) return {};
  const { d, o } = x;
  const l = o.verdicts.lowestPerGb;
  const date = fullDate(o.fetchedAt, "de");
  return {
    // Zoekvorm vooraan ("eSIM Türkei"): zo typen mensen het, en zo beginnen de titels die in Duitsland ranken.
    title: `eSIM ${d.search || d.name}: ${anbieter(o.providers.length)} im Preisvergleich (${new Date().getFullYear()})`,
    description: `${tarife(o.rows.length)} für ${d.phrase} verglichen.${l ? ` Günstigster Preis pro GB: ${providerName(l.provider)} mit ${money(l.perGb, "EUR", "de")}.` : ""}${date ? ` Preise geprüft am ${date}.` : ""}`,
    alternates: {
      canonical: `/de/esim/${d.de}`,
      languages: { en: `/esim/${d.slug}`, de: `/de/esim/${d.de}`, "x-default": `/esim/${d.slug}` },
    },
    openGraph: { locale: "de_DE" },
  };
}

function answerText(d, o) {
  const date = fullDate(o.fetchedAt, "de");
  const { lowestPerGb: l, cheapest5gb: c5, cheapestUnlimited: cu } = o.verdicts;
  const parts = [
    `${date ? `Stand ${date}: Wir` : "Wir"} vergleichen ${tarife(o.rows.length)} von ${anbieternDat(o.providers.length)} für ${d.phrase}, sortiert nach dem Preis pro GB.`,
  ];
  if (l) parts.push(`Am günstigsten ist ${providerName(l.provider)} mit ${money(l.perGb, "EUR", "de")} pro GB: der Tarif ${planLabel(l, "de")} für ${money(l.price, "EUR", "de")}.`);
  if (c5) parts.push(`Mindestens 5 GB und 7 Tage Laufzeit bekommst du am günstigsten bei ${providerName(c5.provider)}: ${planLabel(c5, "de")} für ${money(c5.price, "EUR", "de")}.`);
  if (cu) parts.push(`Der günstigste unbegrenzte Tarif ab 7 Tagen mit mindestens 1 GB pro Tag bei voller Geschwindigkeit kommt von ${providerName(cu.provider)}: ${money(cu.price, "EUR", "de")} für ${days(cu.days, "de")}.`);
  parts.push("Die Preise ändern sich oft. Prüf den Preis beim Anbieter, bevor du kaufst.");
  return parts.join(" ");
}

function faqsFor(d, o) {
  const where = d.where || `in ${d.name}`;
  const fixedPrices = o.fixed.map((r) => r.price);
  const perGb = o.fixed.map((r) => r.perGb);
  const faqs = [{ q: `Welche eSIM ist für ${d.phrase} am günstigsten?`, a: answerText(d, o) }];
  if (d.slug === "turkey") {
    faqs.push({
      q: "Ist eine eSIM in der Türkei erlaubt?",
      a: "Ja, die eSIM-Technik ist nicht verboten. Die türkische Aufsichtsbehörde BTK sperrt aber seit Juli 2025 die Webseiten und Apps vieler internationaler eSIM-Anbieter, darunter Airalo, Holafly und Saily. Kauf und installier die eSIM deshalb zu Hause, bevor du fliegst.",
    });
    faqs.push({
      q: "Funktioniert meine eSIM in der Türkei, wenn ich sie vorher installiere?",
      a: "Nach Angaben mehrerer Anbieter ja: Gesperrt sind ihre Webseiten und Apps in türkischen Netzen, nicht die Verbindung einer schon installierten eSIM. Schwierig wird es, wenn du erst in der Türkei kaufen, aktivieren oder Datenvolumen nachbuchen willst. Nimm deshalb lieber gleich einen Tarif, der für die ganze Reise reicht. Selbst getestet haben wir das nicht.",
    });
    faqs.push({
      q: "Muss ich mein Handy in der Türkei registrieren?",
      a: "Für einen Urlaub mit einer Reise-eSIM nicht. Die türkische Registrierungspflicht (IMEI) betrifft ausländische Handys, die länger als 120 Tage mit einer türkischen SIM-Karte genutzt werden. Die Tarife in diesem Vergleich sind Roaming-Tarife ausländischer Anbieter und keine türkischen SIM-Karten.",
    });
    faqs.push({
      q: "Gibt es in der Türkei 5G?",
      a: "Ja. Turkcell, Türk Telekom und Vodafone haben am 1. April 2026 mit 5G begonnen, zuerst in den Zentren der 81 Provinzen. Ob dein Tarif 5G nutzt, hängt vom eSIM-Anbieter und von deinem Handy ab. Viele Reise-eSIMs laufen über 4G/LTE.",
    });
  }
  const wbSix = WESTERN_BALKANS.some((c) => c.slug === d.slug);
  if (d.slug === "balkans" || d.slug === "kosovo") {
    const region = d.slug === "balkans" ? o : getOffers("balkans");
    const n = Object.keys(region.coverage).length;
    const withKosovo = coveredBy(region, "XK").map(providerName);
    if (n) {
      faqs.push({
        q: "Funktioniert eine Balkan-eSIM auch im Kosovo?",
        a: `Meistens nicht. ${withKosovo.length ? `Von ${n} Anbietern mit Balkan-Paket in unserem Vergleich ${withKosovo.length === 1 ? "deckt nur" : "decken nur"} ${withKosovo.join(" und ")} den Kosovo ab.` : `Keiner der ${n} Anbieter mit Balkan-Paket in unserem Vergleich deckt den Kosovo ab.`} Schau vor dem Kauf in die Länderliste des Pakets. Fehlt der Kosovo, brauchst du dort eine eigene eSIM.`,
      });
    }
  }
  if (wbSix) {
    // Bron: Europese Commissie, 6 nov 2026 (onderhandelingen geopend); teltarif.de, 21 dec 2026. Bijwerken zodra er een datum is.
    faqs.push({
      q: `Gilt das EU-Roaming auch ${where}?`,
      a: `Nein, noch nicht (Stand Dezember 2026). Die EU-Kommission hat im November 2026 mit sechs Westbalkan-Ländern Verhandlungen eröffnet, um „Roam like at home“ dorthin auszuweiten: Albanien, Bosnien und Herzegowina, Kosovo, Montenegro, Nordmazedonien und Serbien. Ein Datum, ab dem das gilt, gibt es nicht. Bis dahin entscheidet dein Vertrag, was Daten ${where} kosten.`,
    });
  }
  const best = o.verdicts.lowestPerGb;
  const week = durationMatrix(o, [7], [3])[0].fixed[0];
  faqs.push({
    q: `Welche eSIM ist die beste für ${d.phrase}?`,
    a: `Das hängt davon ab, was du brauchst. Wir vergleichen nur den Preis${best ? `: Pro GB ist ${providerName(best.provider)} zurzeit am günstigsten` : ""}. Über Tempo und Empfang entscheidet das Netz, in dem der Anbieter dich einbucht. ${d.slug === "balkans" ? "Das ist in jedem Land ein anderes." : `Welche Netze die Anbieter für ${d.phrase} nennen, steht weiter oben auf dieser Seite.`}`,
  });
  if (fixedPrices.length) {
    const unl = o.unlimited.length ? ` Unbegrenzte Tarife gibt es ab ${money(Math.min(...o.unlimited.map((r) => r.price)), "EUR", "de")}.` : "";
    faqs.push({
      q: `Was kostet eine eSIM für ${d.phrase}?`,
      a: `Die Tarife mit festem Datenvolumen kosten zwischen ${money(Math.min(...fixedPrices), "EUR", "de")} und ${money(Math.max(...fixedPrices), "EUR", "de")}, also ${money(Math.min(...perGb), "EUR", "de")} bis ${money(Math.max(...perGb), "EUR", "de")} pro GB.${unl}`,
    });
  }
  faqs.push({
    q: `Brauche ich für ${d.phrase} überhaupt eine eSIM?`,
    a: d.slug === "balkans" ? `Das hängt von deiner Route ab. ${BALKAN_EU} Reist du nur in ein einziges Land, vergleich auch die Tarife für dieses Land.` : `Für ${d.phrase} gilt die EU-Regelung „Roam like at home“ nicht. Mit einem deutschen Vertrag zahlst du dort je nach Tarif Roaming-Gebühren oder brauchst eine Zusatzoption deines Anbieters. Eine Reise-eSIM ist ein einmaliger Datentarif für die Reise, den du vorher kaufst. Prüf vor der Reise, was dein eigener Tarif für ${d.phrase} vorsieht.${week ? ` Zum Vergleich: Der günstigste Tarif mit mindestens 3 GB für eine Woche kostet hier ${money(week.price, "EUR", "de")}.` : ""}`,
  });
  faqs.push({
    q: "Welche Anbieter vergleicht ihr für dieses Reiseziel?",
    a: `${o.providers.map(providerName).join(", ")}. Ein Anbieter erscheint nur, wenn wir geprüfte Preise für dieses Reiseziel haben.`,
  });
  faqs.push({
    q: "Warum stehen die Preise in Euro?",
    a: `Die Anbieter verkaufen diese Tarife in US-Dollar. Wir rechnen sie zum Referenzkurs der Europäischen Zentralbank vom ${fullDate(o.fx.date, "de")} um (1 € = ${String(o.fx.usd_per_eur).replace(".", ",")} US-Dollar). Der Betrag beim Kauf kann leicht abweichen, je nachdem, in welcher Währung der Anbieter abrechnet und welchen Kurs deine Bank verwendet.`,
  });
  faqs.push({
    q: "Wann sollte ich die eSIM aktivieren?",
    a: "Installier sie zu Hause im WLAN. Bei vielen Tarifen beginnt die Laufzeit erst mit der ersten Verbindung im Reiseland, bei manchen schon beim Installieren. Was für deinen Tarif gilt, steht in den Bedingungen des Anbieters.",
  });
  faqs.push({
    q: "Was ist der Nachteil einer Reise-eSIM?",
    a: "Die Tarife in diesem Vergleich sind reine Datentarife ohne Telefonnummer. Anrufe und SMS laufen über Apps wie WhatsApp. Dein Handy muss eSIM unterstützen und entsperrt sein, und unbegrenzte Tarife werden oft nach einem täglichen Volumen gedrosselt.",
  });
  faqs.push({
    q: "Brauche ich ein entsperrtes Handy?",
    a: "Ja. Dein Handy muss eSIM unterstützen und darf nicht an einen Netzbetreiber gebunden sein (keine SIM-Sperre). Das steht in den Einstellungen oder in der Geräteliste des Herstellers. Installier die eSIM am besten schon vor der Reise.",
  });
  return faqs;
}

const pill = "inline-flex min-h-11 items-center rounded-lg border border-stone-200 bg-white px-3 text-sm hover:border-teal-700";

export default async function DeDestinationPage({ params }) {
  const { slug } = await params;
  const x = load(slug);
  if (!x) notFound();
  const { d, o } = x;
  const trail = [
    { name: "Startseite", path: "/de" },
    { name: `eSIM für ${d.phrase}`, path: `/de/esim/${d.de}` },
  ];
  const faqs = faqsFor(d, o);
  const anyAffiliate = o.providers.some((p) => outbound(p, {}).affiliate);
  const subid = `de-esim-${d.slug}`;
  const twoMetrics = o.fixed.length > 0 && o.unlimited.length > 0;
  const shown = shownRows(o);
  const nets = networksByProvider(o, d.slug);
  const matrix = durationMatrix(o);
  const week = matrix.find((m) => m.days === 7)?.fixed[0] || null;
  const hasMatrix = matrix.some((m) => m.unlimited || m.fixed.some(Boolean));
  // Hoeveel aanbieders elk netwerk noemen (uit hun eigen plandata).
  const { counts: netCounts, note: netNote } = networkCounts(d.slug, nets);
  const netList = new Intl.ListFormat("de").format(netCounts.map((n) => `${n.name} (${n.count}-mal)`));
  const singles = d.slug === "balkans"
    ? WESTERN_BALKANS.map((c) => ({ iso: c.iso, href: `/de/esim/${deBySlug(c.slug)?.de}`, offers: offersInEur(getOffers(c.slug)) })).filter((c) => c.offers?.hasPage)
    : [];
  const jumps = [
    d.slug === "balkans" && ["#laender", "Welche Länder"],
    hasMatrix && ["#reisedauer", "Nach Reisedauer"],
    o.fixed.length && ["#fest", "Alle Tarife"],
    o.unlimited.length && ["#unbegrenzt", "Unbegrenzt"],
    d.slug === "turkey" && ["#sperre", "eSIM-Sperre"],
    nets.length && ["#netze", "Netze"],
    d.slug === "turkey" && ["#roaming", "Roaming oder eSIM"],
    ["#faq", "Fragen"],
  ].filter(Boolean);
  const others = deDestinationsWithPage().filter((x) => x.slug !== d.slug);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Breadcrumbs trail={trail} label="Brotkrumen-Navigation" />
      <h1 className="mt-6 max-w-3xl text-3xl font-semibold text-balance text-stone-900 sm:text-4xl">
        eSIM für {d.phrase}: {anbieter(o.providers.length)} im Preisvergleich
      </h1>
      <Freshness fetchedAt={o.fetchedAt} className="mt-2" lang="de" />
      {anyAffiliate ? (
        <p className="mt-1 max-w-3xl text-sm text-stone-600">
          Wenn du über Links auf dieser Seite kaufst, erhalten wir eventuell eine Provision. Das ändert nichts an der Reihenfolge,
          die sich nur nach dem Preis richtet.
        </p>
      ) : null}
      <p className="mt-2 text-sm text-stone-600">
        Preise in Euro, umgerechnet aus US-Dollar zum EZB-Referenzkurs vom {fullDate(o.fx.date, "de")}.{" "}
        <Link href={`/esim/${d.slug}`} hrefLang="en" lang="en" className="underline underline-offset-2 hover:text-stone-900">
          English version in US dollars
        </Link>
      </p>
      {twoMetrics ? (
        <p className="mt-2 text-sm text-stone-600">
          Wir vergleichen mit zwei Zahlen: <span className="font-medium text-stone-900">Preis pro GB</span> für Tarife mit festem
          Datenvolumen, <span className="font-medium text-stone-900">Preis pro Tag</span> für unbegrenzte Tarife.
        </p>
      ) : null}
      <p className="mt-4 max-w-3xl text-base text-pretty text-stone-800 sm:text-lg">{answerText(d, o)}</p>

      <Verdicts offers={o} lang="de" />

      <nav aria-label="Auf dieser Seite" className="mt-6">
        <ul className="flex flex-wrap gap-2">
          {jumps.map(([href, label]) => (
            <li key={href}>
              <a href={href} className={pill}>{label}</a>
            </li>
          ))}
        </ul>
      </nav>

      <p className="mt-6 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-pretty text-stone-700">
        {d.slug === "balkans" ? BALKAN_EU : `Für ${d.phrase} gilt die EU-Roaming-Regelung nicht.`} Eine Reise-eSIM funktioniert mit jedem entsperrten Handy, das eSIM
        unterstützt (iPhone XS oder neuer, die meisten Pixel- und Galaxy-Modelle ab 2019). Du bekommst nach dem Kauf einen
        QR-Code per E-Mail, scannst ihn und kannst die eSIM schon zu Hause einrichten. Deine normale SIM-Karte bleibt im Handy.
        {d.alias ? ` ${d.alias}` : ""}
      </p>

      {d.slug === "turkey" ? <TurkeyBlock offers={o} lang="de" id="sperre" /> : null}

      {d.slug === "balkans" ? <BalkanBlock offers={o} singles={singles} lang="de" id="laender" /> : null}

      {hasMatrix ? (
        <section aria-labelledby="reisedauer" className="mt-12">
          <h2 id="reisedauer" className="scroll-mt-4 text-2xl font-semibold text-balance text-stone-900">
            eSIM für {d.phrase}: der günstigste Tarif für 7, 10, 14 und 30 Tage
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-pretty text-stone-600">
            Jedes Feld zeigt den günstigsten Tarif, der die ganze Reise abdeckt und mindestens das genannte Datenvolumen hat.
            Manchmal ist das ein Tarif mit längerer Laufzeit, weil er weniger kostet als der kürzere. Bei „Unbegrenzt“ zählen
            nur Tarife ohne Tageslimit oder mit mindestens 1 GB pro Tag bei voller Geschwindigkeit.
          </p>
          <div className="mt-4">
            <DurationMatrix matrix={matrix} subid={subid} caption={`Günstigster eSIM-Tarif für ${d.phrase} nach Reisedauer und Datenvolumen`} />
          </div>
        </section>
      ) : null}

      {o.fixed.length ? (
        <section aria-labelledby="fest" className="mt-12 scroll-mt-4">
          <h2 id="fest" className="text-2xl font-semibold text-balance text-stone-900">Tarife mit festem Datenvolumen, nach Preis pro GB</h2>
          <p className="mt-2 text-sm text-stone-600">Die markierte Zeile hat den günstigsten Preis pro GB.</p>
          <div className="mt-4">
            <FilteredPlanTable rows={shown.fixed} currency="EUR" subid={subid} caption={`eSIM-Tarife für ${d.phrase} nach Preis pro GB`} lang="de" />
          </div>
          {shown.hiddenFixed > 0 ? (
            <p className="mt-2 text-xs text-stone-600">
              {shown.hiddenFixed} weitere Tarife zeigen wir nicht, weil ein anderer Tarif mindestens genauso viel Datenvolumen und
              Laufzeit für weniger Geld bietet.
            </p>
          ) : null}
        </section>
      ) : null}

      {o.unlimited.length ? (
        <section aria-labelledby="unbegrenzt" className="mt-12 scroll-mt-4">
          <h2 id="unbegrenzt" className="text-2xl font-semibold text-balance text-stone-900">Unbegrenzte Tarife, nach Reisedauer</h2>
          <p className="mt-2 text-sm text-stone-600">
            Wähl die Anzahl der Tage; der günstigste Tarif für jede Dauer ist markiert. Unbegrenzte Tarife werden oft nach einem
            täglichen Volumen gedrosselt. Lies die Bedingungen des Anbieters.
          </p>
          <div className="mt-4">
            <PlanTable rows={shown.unlimited} currency="EUR" mode="unlimited" subid={subid} caption={`Unbegrenzte eSIM-Tarife für ${d.phrase} nach Reisedauer`} lang="de" />
          </div>
          {shown.hiddenUnlimited > 0 ? (
            <p className="mt-2 text-xs text-stone-600">
              Pro Reisedauer zeigen wir die drei günstigsten Tarife und dazu einen Tarif von jedem weiteren Anbieter;{" "}
              {shown.hiddenUnlimited} weitere lassen wir weg.
            </p>
          ) : null}
        </section>
      ) : null}

      <section aria-labelledby="ratgeber" className="mt-12 border-t border-stone-200 pt-10">
        <h2 id="ratgeber" className="text-2xl font-semibold text-balance text-stone-900">Mit der eSIM {d.to || `nach ${d.name}`}</h2>
        {nets.length ? (
          <div className="mt-5">
            <h3 id="netze" className="scroll-mt-4 text-lg font-semibold text-stone-900">In welchen Netzen du surfst</h3>
            {d.slug === "turkey" ? (
              <p className="mt-2 max-w-3xl text-pretty text-stone-700">
                Die Türkei hat drei Mobilfunknetze: Turkcell, Vodafone und Türk Telekom. Alle drei haben am 1. April 2026 mit 5G
                begonnen, zuerst in den Zentren der 81 Provinzen. {anbieter(nets.length)} geben an, welches Netz sie nutzen. Genannt
                werden {netList}. Türk Telekom steht in manchen Tarifdaten noch unter
                dem alten Namen Avea. Viele Anbieter nutzen mehr als ein Netz.
              </p>
            ) : netCounts.length > 1 ? (
              <p className="mt-2 max-w-3xl text-pretty text-stone-700">
                {anbieter(nets.length)} geben an, welches Netz sie für {d.phrase} nutzen. Genannt werden {netList}. Viele
                nutzen mehrere Netze.{netNote ? ` ${netNote}` : ""}
              </p>
            ) : null}
            <p className="mt-2 max-w-3xl text-pretty text-stone-700">
              Eine eSIM nutzt ein lokales Mobilfunknetz. Netzabdeckung und Tempo hängen also vom Netzbetreiber ab, nicht vom
              Anbieter der eSIM. Diese Netze nennen die Anbieter für {d.phrase}:
            </p>
            <ul className="mt-3 max-w-3xl space-y-1 text-stone-800">
              {nets.map((n) => (
                <li key={n.provider}>
                  <span className="font-medium text-stone-900">{providerName(n.provider)}</span>
                  {": "}
                  {n.networks.join(", ")}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-stone-500">
              Die Netznamen stammen aus den Tarifdaten der Anbieter.
            </p>
          </div>
        ) : null}
        {d.slug === "turkey" ? (
          <div className="mt-8">
            <h3 id="roaming" className="scroll-mt-4 text-lg font-semibold text-stone-900">Roaming mit deutschem Vertrag oder eSIM</h3>
            <p className="mt-2 max-w-3xl text-pretty text-stone-800">
              Die Türkei gehört nicht zur EU-Roaming-Zone. Dein Inklusivvolumen aus Deutschland gilt dort in der Regel nicht,
              und ohne Zusatzoption rechnen die Netzbetreiber nach Verbrauch oder über Tages- und Wochenpässe ab. Der
              gesetzliche Kostenschutz stoppt die Datenverbindung im Ausland bei 59,50 Euro pro Monat, solange du ihn nicht
              abgeschaltet hast.
            </p>
            <p className="mt-2 max-w-3xl text-pretty text-stone-800">
              Manche Verträge enthalten inzwischen ein eigenes Datenvolumen für Länder außerhalb der EU; die Telekom nennt das
              Roaming-Jahresvolumen. Schau in die Preisliste deines Tarifs, ob die Türkei dazugehört und was ein Pass kostet.
              {week ? ` Zum Vergleich: Der günstigste Tarif auf dieser Seite mit mindestens 3 GB für eine Woche kostet ${money(week.price, "EUR", "de")} (${providerName(week.provider)}).` : ""}
            </p>
          </div>
        ) : null}
        <div className="mt-8">
          <h3 className="text-lg font-semibold text-stone-900">So richtest du die eSIM vor der Reise ein</h3>
          <ol className="mt-3 max-w-3xl list-decimal space-y-2 pl-5 text-pretty text-stone-800">
            <li>Prüf, ob dein Handy eSIM kann und keine SIM-Sperre hat. Die meisten Geräte ab 2019 unterstützen eSIM.</li>
            <li>Kauf den Tarif, der zu deiner Reisedauer und deinem Datenbedarf passt, und installier die eSIM per QR-Code oder App.</li>
            <li>
              Richte sie zu Hause im WLAN ein, bevor du {d.to || `nach ${d.name}`} fliegst. Die Laufzeit beginnt oft erst bei der ersten
              Verbindung im Ausland; wann genau, steht in den Bedingungen des Anbieters.
            </li>
            <li>
              Behalte deine normale SIM für Anrufe und SMS, wenn du unter deiner Nummer erreichbar sein willst, und nutz die eSIM
              für mobile Daten. Schalte Daten-Roaming für deine normale SIM aus, damit keine Gebühren anfallen.
            </li>
          </ol>
        </div>
        <div className="mt-8">
          <h3 className="text-lg font-semibold text-stone-900">Welche Tarifgröße passt</h3>
          <p className="mt-2 max-w-3xl text-pretty text-stone-800">
            Für ein paar Tage reicht meist ein kleiner Tarif mit festem Datenvolumen. Bist du länger unterwegs oder brauchst du
            viele Daten, vergleich den Preis pro GB, denn große Tarife sind pro Gigabyte oft günstiger. Ein unbegrenzter Tarif
            passt vor allem, wenn du eine Woche oder länger bleibst und nicht weißt, wie viel du verbrauchst. Oben auf der Seite
            steht für {d.phrase} der jeweils günstigste Tarif.
          </p>
        </div>
      </section>

      <FaqList faqs={faqs} heading="Häufige Fragen" />

      <section aria-labelledby="mehr" className="mt-12">
        <h2 id="mehr" className="text-lg font-semibold text-stone-900">Weitere Reiseziele</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {others.map((x) => (
            <li key={x.de}>
              <Link href={`/de/esim/${x.de}`} className={pill}>eSIM für {x.phrase}</Link>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-stone-500">
          Der Preis pro GB sagt nichts über Netzqualität oder Tempo aus. Wie wir vergleichen, steht in der{" "}
          <Link href="/methodology" hrefLang="en" className="underline underline-offset-2 hover:text-stone-900">Methodik (Englisch)</Link>.
        </p>
      </section>

      <JsonLd data={breadcrumbJsonLd(trail)} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          inLanguage: "de",
          mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />
      <JsonLd
        data={itemListJsonLd({
          name: `eSIM-Tarife für ${d.phrase} nach Preis pro GB`,
          rows: o.fixed.slice(0, 10),
          currency: "EUR",
          labelOf: (r) => `${providerName(r.provider)} ${planLabel(r, "de")}`,
        })}
      />
    </div>
  );
}
