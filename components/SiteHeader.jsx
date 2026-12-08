import Link from "next/link";
import { SITE } from "@/lib/site";

// Rim-menubalk (app/_rim/site.css): woordmerk links, de drie bestemmingen rechts.
export default function SiteHeader() {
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
