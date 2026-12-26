import Link from "next/link";
import { SITE } from "@/lib/site";

// Rim-menubalk (app/_rim/site.css): woordmerk links, de drie bestemmingen rechts.
export default function SiteHeader({ lang = "en" }) {
  if (lang === "de") {
    return (
      <header className="rm-nav">
        <div className="rm-container rm-nav-in">
          <Link href="/de" className="rm-mark">{SITE.name}</Link>
          <nav aria-label="Hauptmenü" className="rm-nav-links">
            <Link href="/de#reiseziele">Reiseziele</Link>
            <Link href="/de#so-vergleichen-wir">So vergleichen wir</Link>
            <Link href="/" hrefLang="en" lang="en">English</Link>
          </nav>
        </div>
      </header>
    );
  }
  return (
    <header className="rm-nav">
      <div className="rm-container rm-nav-in">
        <Link href="/" className="rm-mark">{SITE.name}</Link>
        <nav aria-label="Main" className="rm-nav-links">
          <Link href="/esim">Destinations</Link>
          <Link href="/#compare">Compare</Link>
          <Link href="/methodology">Methodology</Link>
        </nav>
      </div>
    </header>
  );
}
