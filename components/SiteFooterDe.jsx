import Link from "next/link";
import { SITE } from "@/lib/site";
import { deDestinationsWithPage } from "@/lib/de";

// Duitse footer: alleen de Duitse reiseziele plus de (Engelse) juridische pagina's, als Engels gemarkeerd.
export default function SiteFooterDe() {
  const destinations = deDestinationsWithPage();
  return (
    <footer className="rm-foot">
      <div className="rm-container">
        <p className="rm-foot-mark">{SITE.name}</p>
        <div className="rm-foot-cols">
          <div>
            <p>
              eSIM-Preisvergleich: Wir prüfen die Preise jedes Anbieters auf seiner eigenen Website und sortieren jeden Tarif nach
              dem Preis pro GB. Die Reihenfolge richtet sich nur nach dem Preis. Einige Links sind Affiliate-Links.
            </p>
            <p>
              <Link href="/de/anbieter/roamic">Roamic: Erfahrungen und Preise</Link>
            </p>
            <p>
              <Link href="/" hrefLang="en" lang="en">GBScout in English</Link>
            </p>
          </div>
          <div className="rm-foot-wide">
            <p className="rm-foot-title">Reiseziele</p>
            <ul>
              {destinations.map((d) => (
                <li key={d.de}><Link href={`/de/esim/${d.de}`}>eSIM für {d.phrase}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="rm-foot-title">Rechtliches (Englisch)</p>
            <ul>
              <li><Link href="/methodology" hrefLang="en">Methodik</Link></li>
              <li><Link href="/affiliate-disclosure" hrefLang="en">Affiliate-Hinweis</Link></li>
              <li><Link href="/privacy" hrefLang="en">Datenschutz</Link></li>
              <li><Link href="/terms" hrefLang="en">Nutzungsbedingungen</Link></li>
              <li><Link href="/about" hrefLang="en">Über GBScout</Link></li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
