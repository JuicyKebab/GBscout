import "../../globals.css";
import "vanilla-cookieconsent/dist/cookieconsent.css";
import "../../_rim/site.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooterDe from "@/components/SiteFooterDe";
import CookieConsent from "@/components/CookieConsent";
import JsonLd from "@/components/JsonLd";
import { SITE } from "@/lib/site";
import { organizationJsonLd } from "@/lib/schema";
import { sans, mono } from "@/lib/fonts";

// Duitse root-layout (/de). Eigen <html lang="de">, header, footer en cookiebanner in het Duits.
export const metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "GBScout: eSIM-Preise nach Preis pro GB vergleichen", template: `%s | ${SITE.name}` },
  description: "eSIM-Tarife für Reisen vergleichen: jeder Tarif nach Preis pro GB sortiert, mit dem Datum der Preisprüfung.",
  openGraph: { type: "website", siteName: SITE.name, locale: "de_DE" },
  twitter: { card: "summary_large_image" },
};

export default function DeLayout({ children }) {
  return (
    <html lang="de" className={`${sans.variable} ${mono.variable}`}>
      <body className="flex min-h-dvh flex-col bg-stone-50 font-sans text-stone-900 antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-stone-900 focus:outline-2 focus:outline-teal-700">Zum Inhalt springen</a>
        <SiteHeader lang="de" />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooterDe />
        <CookieConsent lang="de" />
        <JsonLd data={organizationJsonLd()} />
      </body>
    </html>
  );
}
