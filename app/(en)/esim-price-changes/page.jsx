import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import { SITE, absoluteUrl } from "@/lib/site";
import { getPriceChanges, PRICE_INDEX_BASKET } from "@/lib/data";
import { providerName } from "@/lib/providers";
import { fullDate } from "@/lib/format";

export function generateMetadata() {
  const c = getPriceChanges();
  const since = c.hasData ? fullDate(c.first) : null;
  return {
    title: "eSIM price changes: which countries got cheaper",
    description: `Which eSIM destinations got cheaper or pricier per GB${since ? ` since ${since}` : ""}? Real changes from prices we log daily, ranked. Free to cite.`,
    alternates: { canonical: "/esim-price-changes" },
  };
}

const usd = (v) => `$${v.toFixed(2)}`;
const pct = (v) => `${v > 0 ? "+" : v < 0 ? "\u2212" : ""}${Math.abs(v).toFixed(1)}%`;

function Table({ caption, rows }) {
  return (
    <div className="mt-3 overflow-x-auto" role="region" aria-label={caption} tabIndex={0}>
      <table className="w-full min-w-[30rem] border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b-2 border-stone-200 text-left">
            <th scope="col" className="p-2">Destination</th>
            <th scope="col" className="p-2 text-right">Then<span className="sr-only"> (first logged date), price per GB</span><span aria-hidden="true"> / GB</span></th>
            <th scope="col" className="p-2 text-right">Now / GB</th>
            <th scope="col" className="p-2 text-right">Change</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.slug} className="border-b border-stone-100">
              <th scope="row" className="p-2 text-left font-normal">
                <Link href={`/esim/${r.slug}`} className="underline underline-offset-2">{r.name}</Link>
              </th>
              <td className="p-2 text-right tabular-nums">{usd(r.from)}</td>
              <td className="p-2 text-right tabular-nums">{usd(r.to)}</td>
              <td className="p-2 text-right font-semibold tabular-nums">{pct(r.pct)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function PriceChanges() {
  const c = getPriceChanges();
  if (!c.hasData) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <Breadcrumbs trail={[{ name: "Home", path: "/" }, { name: "Price index", path: "/esim-price-index" }, { name: "Price changes", path: "/esim-price-changes" }]} />
        <h1 className="mt-6 text-3xl font-semibold text-balance text-stone-900 sm:text-4xl">eSIM price changes</h1>
        <p className="mt-4 max-w-2xl text-pretty text-stone-700">
          We log the lowest eSIM price per GB for every destination once a day, but we do not have enough history yet to show
          a change. This page fills in as soon as there are at least two logged days.
        </p>
        <p className="mt-4 text-sm text-stone-600">
          Meanwhile, see today&apos;s <Link href="/esim-price-index" className="underline underline-offset-2">price index by country</Link>.
        </p>
      </div>
    );
  }
  const biggestDown = c.down[0];
  const url = absoluteUrl("/esim-price-changes");
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `eSIM price per GB: change by destination since ${fullDate(c.first)}`,
    description: "Change in the lowest eSIM price per GB for each destination between the first and latest daily log.",
    creator: { "@type": "Organization", name: SITE.name, url: SITE.url },
    url,
    temporalCoverage: `${c.first}/${c.last}`,
    isAccessibleForFree: true,
    license: "https://creativecommons.org/licenses/by/4.0/",
  };
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Breadcrumbs trail={[{ name: "Home", path: "/" }, { name: "Price index", path: "/esim-price-index" }, { name: "Price changes", path: "/esim-price-changes" }]} />
      <h1 className="mt-6 text-3xl font-semibold text-balance text-stone-900 sm:text-4xl">
        eSIM price changes: {c.down.length} of {c.tracked} destinations got cheaper
      </h1>
      <p className="mt-4 max-w-2xl text-pretty text-stone-700">
        Once a day we log the lowest eSIM price per GB for every destination among the same four providers (
        {PRICE_INDEX_BASKET.map(providerName).join(", ")}), so a provider we add later does not count as a price drop. Between{" "}
        {fullDate(c.first)} and{" "}
        {fullDate(c.last)} ({c.days} logged days), <strong>{c.down.length}</strong> destinations got cheaper,{" "}
        <strong>{c.up.length}</strong> got pricier and <strong>{c.flat}</strong> did not move.
        {biggestDown ? <> The biggest drop was {biggestDown.name}, from {usd(biggestDown.from)} to {usd(biggestDown.to)} per GB ({pct(biggestDown.pct)}).</> : null}
      </p>
      <p className="mt-2 text-sm text-stone-600">Data: GBScout daily price log. Free to cite with a link to this page.</p>

      <h2 className="mt-8 text-xl font-semibold text-stone-900">Got cheaper</h2>
      <Table caption="eSIM destinations where the lowest price per GB fell" rows={c.down} />

      {c.up.length ? (
        <>
          <h2 className="mt-8 text-xl font-semibold text-stone-900">Got pricier</h2>
          <Table caption="eSIM destinations where the lowest price per GB rose" rows={[...c.up].sort((a, b) => b.pct - a.pct)} />
        </>
      ) : null}

      <h2 className="mt-8 text-xl font-semibold text-stone-900">How to read this</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-stone-700">
        <li>Each figure is the lowest price per GB across all plans we track for that destination on that day, so one new plan can move it.</li>
        <li>A drop means the cheapest plan got cheaper or a cheaper plan appeared. It does not mean every provider cut prices.</li>
        <li>Small moves of a few cents are common. Judge by the percentage, and check the destination page for today&apos;s live price.</li>
        <li>Fixed-data plans only. Unlimited plans have no per-GB figure.</li>
      </ul>
      <p className="mt-6 text-sm text-stone-600">
        See the full <Link href="/esim-price-index" className="underline underline-offset-2">price index by country</Link> and the{" "}
        <Link href="/methodology" className="underline underline-offset-2">methodology</Link>.
      </p>
    </div>
  );
}
