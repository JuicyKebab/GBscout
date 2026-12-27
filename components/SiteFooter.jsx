import Link from "next/link";
import { SITE } from "@/lib/site";
import { getPopular, validPairs, providersWithAlternatives, providersWithData } from "@/lib/data";
import { pairSlug, providerName } from "@/lib/providers";

// De merken waarvoor mensen een alternatief zoeken (zoekvolume VS, dec 2026: Airalo 210, Holafly 110, Saily 50).
const ALTERNATIVES_IN_FOOTER = ["airalo", "holafly", "saily"];

// Rim-footer (app/_rim/site.css): het woordmerk groot boven de echte index van de site.
export default function SiteFooter() {
  const destinations = getPopular(8).filter((d) => d.hasPage);
  const pairs = validPairs().slice(0, 7);
  const providers = providersWithData();
  const alternatives = ALTERNATIVES_IN_FOOTER.filter((p) => providersWithAlternatives().includes(p));
  return (
    <footer className="rm-foot">
      <div className="rm-container">
        <p className="rm-foot-mark">{SITE.name}</p>
        <div className="rm-foot-cols">
          <div>
            <p>
              eSIM price comparison: we check every provider's prices against its own site and rank every plan by price per
              GB. The ranking uses price only. Some links are affiliate links; see the{" "}
              <Link href="/affiliate-disclosure">affiliate disclosure</Link>.
            </p>
            {SITE.operatorName ? (
              <p>
                Built and run by {SITE.operatorName}.{" "}
                {SITE.contactEmail ? <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a> : null}
              </p>
            ) : null}
            <p>
              <Link href="/about">About GBScout</Link>
            </p>
          </div>
          <div>
            <p className="rm-foot-title">Destinations</p>
            <ul>
              {destinations.map((d) => (
                <li key={d.slug}><Link href={`/esim/${d.slug}`}>eSIM for {d.name}</Link></li>
              ))}
              <li><Link href="/esim">All eSIM destinations by price</Link></li>
              <li><Link href="/esim-price-index">eSIM price index: cost per GB</Link></li>
              <li><Link href="/esim-price-changes">eSIM price changes since October</Link></li>
              <li><Link href="/esim-price-spread">Price spread by destination</Link></li>
            </ul>
          </div>
          <div>
            <p className="rm-foot-title">Compare</p>
            <ul>
              {pairs.map((p) => (
                <li key={pairSlug(p)}>
                  <Link href={`/compare/${pairSlug(p)}`}>{providerName(p[0])} vs {providerName(p[1])}</Link>
                </li>
              ))}
              {alternatives.map((p) => (
                <li key={p}><Link href={`/alternatives/${p}`}>{providerName(p)} alternatives</Link></li>
              ))}
            </ul>
            {providers.length ? (
              <>
                <p className="rm-foot-title">Providers</p>
                <ul>
                  {providers.map((p) => (
                    <li key={p}><Link href={`/providers/${p}`}>{providerName(p)} eSIM review</Link></li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
          <div>
            <p className="rm-foot-title">About</p>
            <ul>
              <li><Link href="/travel-esim-guide">Travel eSIM guide</Link></li>
              <li><Link href="/roaming-vs-esim">Roaming vs eSIM</Link></li>
              <li><Link href="/methodology">Methodology</Link></li>
              <li><Link href="/embed">Free eSIM widgets for your site</Link></li>
              <li><Link href="/get-listed">Get your eSIM listed</Link></li>
              <li><Link href="/affiliate-disclosure">Affiliate disclosure</Link></li>
              <li><Link href="/privacy">Privacy policy</Link></li>
              <li><Link href="/terms">Terms of use</Link></li>
              <li><a href="https://www.instagram.com/gbscoutr/" target="_blank" rel="me noopener">Instagram</a></li>
              <li><a href="https://www.facebook.com/profile.php?id=61595002755607" target="_blank" rel="me noopener">Facebook</a></li>
              <li><a href="https://github.com/JuicyKebab/gbscout-mcp" target="_blank" rel="noopener">GitHub</a></li>
              <li><Link href="/mcp-server">MCP server</Link></li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
