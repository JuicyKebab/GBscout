import Link from "next/link";
import { SITE } from "@/lib/site";
import { getPopular, validPairs, providersWithData } from "@/lib/data";
import { pairSlug, providerName } from "@/lib/providers";

export default function SiteFooter() {
  const destinations = getPopular(8).filter((d) => d.hasPage);
  const pairs = validPairs().slice(0, 6);
  const providers = providersWithData();
  return (
    <footer className="mt-16 border-t border-stone-200 bg-white">
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 text-sm text-stone-600 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-semibold text-stone-900">{SITE.name}</p>
          <p className="mt-2 text-pretty">
            Curated eSIM price comparison: we verify a handful of providers and rank every plan by price per GB. The
            ranking uses price only. Some links are affiliate links; see the{" "}
            <Link href="/affiliate-disclosure" className="underline underline-offset-2 hover:text-stone-900">affiliate disclosure</Link>.
          </p>
          {SITE.operatorName ? (
            <p className="mt-2 text-pretty">
              Built and run by {SITE.operatorName}.{" "}
              {SITE.contactEmail ? (
                <a href={`mailto:${SITE.contactEmail}`} className="underline underline-offset-2 hover:text-stone-900">{SITE.contactEmail}</a>
              ) : null}
            </p>
          ) : null}
          <p className="mt-2">
            <Link href="/about" className="underline underline-offset-2 hover:text-stone-900">About GBScout</Link>
          </p>
        </div>
        <div>
          <p className="font-semibold text-stone-900">Destinations</p>
          <ul className="mt-2 space-y-1">
            {destinations.map((d) => (
              <li key={d.slug}><Link href={`/esim/${d.slug}`} className="hover:text-stone-900">eSIM for {d.name}</Link></li>
            ))}
            <li><Link href="/esim" className="font-medium text-stone-900 hover:underline">All eSIM destinations by price →</Link></li>
            <li><Link href="/esim-price-index" className="hover:text-stone-900">eSIM price index: cost per GB</Link></li>
            <li><Link href="/esim-price-changes" className="hover:text-stone-900">eSIM price changes since October</Link></li>
            <li><Link href="/esim-price-spread" className="hover:text-stone-900">Price spread by destination</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-stone-900">Compare</p>
          <ul className="mt-2 space-y-1">
            {pairs.map((p) => (
              <li key={pairSlug(p)}>
                <Link href={`/compare/${pairSlug(p)}`} className="hover:text-stone-900">{providerName(p[0])} vs {providerName(p[1])}</Link>
              </li>
            ))}
          </ul>
          {providers.length ? (
            <>
              <p className="mt-4 font-semibold text-stone-900">Providers</p>
              <ul className="mt-2 space-y-1">
                {providers.map((p) => (
                  <li key={p}><Link href={`/providers/${p}`} className="hover:text-stone-900">{providerName(p)} eSIM review</Link></li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
        <div>
          <p className="font-semibold text-stone-900">About</p>
          <ul className="mt-2 space-y-1">
            <li><Link href="/travel-esim-guide" className="hover:text-stone-900">Travel eSIM guide</Link></li>
            <li><Link href="/roaming-vs-esim" className="hover:text-stone-900">Roaming vs eSIM</Link></li>
            <li><Link href="/methodology" className="hover:text-stone-900">Methodology</Link></li>
            <li><Link href="/affiliate-disclosure" className="hover:text-stone-900">Affiliate disclosure</Link></li>
            <li><Link href="/privacy" className="hover:text-stone-900">Privacy policy</Link></li>
            <li><Link href="/terms" className="hover:text-stone-900">Terms of use</Link></li>
            <li><a href="https://www.instagram.com/gbscoutr/" target="_blank" rel="me noopener" className="hover:text-stone-900">Instagram</a></li>
            <li><a href="https://www.facebook.com/profile.php?id=61595002755607" target="_blank" rel="me noopener" className="hover:text-stone-900">Facebook</a></li>
            <li><a href="https://github.com/JuicyKebab/gbscout-mcp" target="_blank" rel="noopener" className="hover:text-stone-900">GitHub</a></li>
            <li><Link href="/mcp-server" className="hover:text-stone-900">MCP server</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
