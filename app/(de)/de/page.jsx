// Duitse startpagina (/de): reiseziele buiten de EU met de laagste prijs per GB in euro.
import Link from "next/link";
import { getOffers, getDatasetMeta } from "@/lib/data";
import { offersInEur, getFx } from "@/lib/fx";
import { deDestinationsWithPage, HOME_ALTERNATES } from "@/lib/de";
import { money, gb, days, fullDate } from "@/lib/i18n";
import { providerName } from "@/lib/providers";
import "../../_rim/home.css";

export const metadata = {
  title: { absolute: "eSIM-Preisvergleich für Reisen: Tarife nach Preis pro GB | GBScout" },
  description:
    "eSIM für die Türkei, die USA, Thailand und weitere Reiseziele außerhalb der EU: jeder Tarif nach Preis pro GB sortiert, Preise in Euro, mit Datum der Preisprüfung.",
  alternates: { canonical: "/de", languages: HOME_ALTERNATES },
  openGraph: { locale: "de_DE" },
};

export default function DeHomePage() {
  const list = deDestinationsWithPage().map((d) => ({ ...d, o: offersInEur(getOffers(d.slug)) }));
  const providers = new Set(list.flatMap((d) => d.o.providers));
  const meta = getDatasetMeta();
  const fx = getFx();

  return (
    <div className="rm">
      <section className="rm-hero" aria-labelledby="rm-title">
        <div className="rm-container rm-hero-in">
          <div className="rm-hero-text">
            <h1 id="rm-title">eSIM-Preise vergleichen, nach Preis pro GB und mit Prüfdatum</h1>
            <p className="lead">
              Innerhalb der EU surfst du mit deinem deutschen Tarif ohne Aufpreis. Außerhalb der EU wird Roaming schnell teuer.
              GBScout sortiert jeden Reise-eSIM-Tarif nach dem Preis pro Gigabyte (unbegrenzte Tarife nach dem Preis pro Tag) und
              zeigt, wann jeder Preis geprüft wurde. So findest du für dein Reiseziel die wenigen Tarife, die sich lohnen.
            </p>
            <p className="rm-disclosure">
              Wir sortieren nur nach dem Preis und verlinken direkt zum Anbieter. Wenn du kaufst, erhalten wir eventuell eine
              Provision; an der Reihenfolge ändert das nichts.
            </p>
            <p className="rm-disclosure">
              {providers.size} Anbieter, {list.length} Reiseziele
              {meta.generatedAt ? `, Preise geprüft am ${fullDate(meta.generatedAt, "de")}` : ""}.
            </p>
          </div>
        </div>
      </section>

      <section id="reiseziele" aria-labelledby="ziele" className="rm-board">
        <div className="rm-container">
          <h2 id="ziele">Reiseziele außerhalb der EU</h2>
          <table className="rm-table">
            <thead>
              <tr>
                <th scope="col">Reiseziel</th>
                <th scope="col" className="r">Ab, pro GB</th>
                <th scope="col">Tarif</th>
                <th scope="col">Anbieter</th>
              </tr>
            </thead>
            <tbody>
              {list.map((d) => {
                const l = d.o.verdicts.lowestPerGb;
                return (
                  <tr key={d.de}>
                    <th scope="row">
                      <Link href={`/de/esim/${d.de}`}>eSIM für {d.phrase}</Link>
                    </th>
                    {l ? (
                      <>
                        <td className="r" data-label="Ab, pro GB">
                          <span className="rm-price measure">{money(l.perGb, "EUR", "de")}</span>
                          <span className="unit">/GB</span>
                        </td>
                        <td className="measure" data-label="Tarif">{gb(l.dataGb, "de")}, {days(l.days, "de")}</td>
                        <td data-label="Anbieter">{providerName(l.provider)}</td>
                      </>
                    ) : (
                      <td colSpan={3} className="rm-soon">Nur unbegrenzte Tarife</td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {fx ? (
            <p className="rm-board-foot">
              Preise in Euro, umgerechnet aus US-Dollar zum EZB-Referenzkurs vom {fullDate(fx.date, "de")} (1 € ={" "}
              {String(fx.usd_per_eur).replace(".", ",")} US-Dollar). Der Betrag beim Kauf kann leicht abweichen.
            </p>
          ) : null}
        </div>
      </section>

      <section id="so-vergleichen-wir" aria-labelledby="wie" className="rm-how">
        <div className="rm-container">
          <h2 id="wie">So vergleichen wir</h2>
          <dl className="rm-rows">
            <div>
              <dt>Preis pro GB</dt>
              <dd>
                Tarife mit festem Datenvolumen sortieren wir danach, was ein Gigabyte kostet. So lässt sich ein 20-GB-Tarif fair
                mit einem 1-GB-Tarif vergleichen.
              </dd>
            </div>
            <div>
              <dt>Unbegrenzte Tarife nach Reisedauer</dt>
              <dd>
                Bei unbegrenzten Tarifen gibt es keine GB, durch die man teilen kann. Du wählst die Anzahl der Tage und siehst den
                günstigsten Tarif für diese Dauer.
              </dd>
            </div>
            <div>
              <dt>Preise mit Datum</dt>
              <dd>
                Jede Seite zeigt, wann der älteste Preis geprüft wurde. Wir aktualisieren die Preise täglich
                direkt bei den Anbietern. Was die Zahlen nicht aussagen, steht in der{" "}
                <Link href="/methodology" hrefLang="en">Methodik (Englisch)</Link>.
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
}
