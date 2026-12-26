import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import { SITE, absoluteUrl } from "@/lib/site";
import { getPriceIndex, getPriceTrend, getDatasetMeta, PRICE_INDEX_BASKET } from "@/lib/data";
import { providerName } from "@/lib/providers";
import { fullDate } from "@/lib/format";

export const metadata = {
  title: "eSIM price index 2026: average cost per GB by country",
  description:
    "We track eSIM prices daily across dozens of destinations. Here is what a gigabyte of data actually costs, ranked by country, from real plan prices. Free to cite.",
  alternates: { canonical: "/esim-price-index" },
};

const money = (v, cur) => `${cur === "USD" ? "$" : ""}${v.toFixed(2)}`;

export default function PriceIndex() {
  const index = getPriceIndex();
  const trend = getPriceTrend();
  const meta = getDatasetMeta();
  const cur = index.currency;
  const rows = index.rows;
  const checked = meta.generatedAt ? fullDate(meta.generatedAt) : null;

  const cheapest = index.cheapestDestination;
  const priciest = index.priciestDestination;

  const datasetJsonLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "eSIM price index: cost per GB by destination",
    description:
      "Cheapest and average eSIM price per GB for every destination we publish, computed from real plan prices on GBScout and logged daily.",
    creator: { "@type": "Organization", name: SITE.name, url: SITE.url },
    url: absoluteUrl("/esim-price-index"),
    temporalCoverage:
      trend.hasTrend && trend.firstDate ? `${trend.firstDate}/${trend.lastDate}` : meta.generatedAt ? meta.generatedAt.slice(0, 10) : undefined,
    keywords: ["esim price index", "average cost per gb", "cheapest esim", "esim price per gb", "esim prices by country"],
    isAccessibleForFree: true,
    license: "https://creativecommons.org/licenses/by/4.0/",
    dateModified: meta.generatedAt ? meta.generatedAt.slice(0, 10) : undefined,
    distribution: [
      { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: absoluteUrl("/embed/esim-data.json") },
    ],
    variableMeasured: ["lowest eSIM price per GB (USD)", "average eSIM price per GB (USD)"],
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datasetJsonLd).replace(/</g, "\\u003c") }} />
      <Breadcrumbs trail={[{ name: "Home", path: "/" }, { name: "Price index", path: "/esim-price-index" }]} />

      <h1 className="mt-6 max-w-3xl text-3xl font-semibold text-balance text-stone-900 sm:text-4xl">
        eSIM price index {new Date().getFullYear()}: what a gigabyte actually costs, by country
      </h1>
      <p className="mt-4 max-w-2xl text-pretty text-stone-700">
        We track eSIM prices across {index.count} destinations and rank every plan by price per GB. The headline number: the
        median cheapest rate is <strong>{money(index.median, cur)} per GB</strong>
        {cheapest && priciest ? (
          <>
            {", "}from <strong>{money(cheapest.cheapest.perGb, cur)}</strong> in {cheapest.name} to{" "}
            <strong>{money(priciest.cheapest.perGb, cur)}</strong> in {priciest.name}
          </>
        ) : null}
        . Figures are the lowest price per GB each provider charges in a country, from real plan prices
        {checked ? ` checked ${checked}` : ""}. Ranked cheapest first. Free to cite with a link.
      </p>

      {/* Trend uit de dagelijks gelogde geschiedenis -- echte cijfers of niets. */}
      <div className="mt-6 rounded-xl border border-stone-200 bg-stone-50 px-5 py-4 text-sm text-stone-700">
        {trend.hasTrend ? (
          <p className="text-pretty">
            <span className="font-semibold text-stone-900">The trend.</span> Once a day we log the lowest price per GB for every
            destination among the same four providers we have tracked since the first day ({PRICE_INDEX_BASKET.map(providerName).join(", ")}),
            so a provider we add later does not show up as a price drop. Across the {trend.tracked} destinations tracked on both ends, the median moved from{" "}
            <strong>{money(trend.medianFirst, cur)}</strong> on {fullDate(trend.firstDate)} to{" "}
            <strong>{money(trend.medianLast, cur)}</strong> on {fullDate(trend.lastDate)}
            {Math.abs(trend.medianLast - trend.medianFirst) < 0.005 ? ", essentially flat" : ""}. Over that window{" "}
            {trend.down} destinations got cheaper, {trend.up} got pricier, and {trend.flat} held steady.
          </p>
        ) : (
          <p className="text-pretty">
            <span className="font-semibold text-stone-900">The snapshot.</span> This is a current snapshot ranking. We log the
            lowest price per GB for every destination once a day among a fixed set of providers
            {trend.firstDate ? `, starting ${fullDate(trend.firstDate)}` : ""}; a like-for-like trend will appear here once more
            days are on file.
          </p>
        )}
      </div>

      {/* Momentopname-ranglijst (toegankelijk + citeerbaar) */}
      <h2 className="mt-10 text-xl font-semibold text-stone-900">Cost per GB, ranked by destination</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[35rem] border-collapse text-sm">
          <caption className="sr-only">
            eSIM price per GB by destination: cheapest provider, average across providers, and provider count.
          </caption>
          <thead>
            <tr className="border-b-2 border-stone-200 text-left">
              <th scope="col" className="p-2">#</th>
              <th scope="col" className="p-2">Destination</th>
              <th scope="col" className="p-2">Cheapest / GB</th>
              <th scope="col" className="p-2">Average / GB</th>
              <th scope="col" className="p-2">Providers</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.slug} className="border-b border-stone-100">
                <td className="p-2 tabular-nums text-stone-500">{i + 1}</td>
                <td className="p-2">
                  <Link href={`/esim/${r.slug}`} className="underline underline-offset-2">{r.name}</Link>
                </td>
                <td className="p-2 tabular-nums">
                  {money(r.cheapest.perGb, cur)}{" "}
                  <span className="text-stone-500">{providerName(r.cheapest.provider)}</span>
                </td>
                <td className="p-2 tabular-nums">{money(r.average, cur)}</td>
                <td className="p-2 tabular-nums text-stone-600">{r.providers}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-6 text-xs text-stone-600">
        Cheapest / GB = the single lowest price per GB on offer in that destination; Average / GB = the mean of each provider&apos;s
        own lowest price per GB, in {cur}. Fixed-data plans only (unlimited plans have no per-GB figure). Prices change often; each
        destination page carries the live figure and date.
      </p>

      <p className="mt-6 text-xs text-stone-600">
        Compiled by {SITE.name} from real plan prices, logged daily. Reuse with a link to this page. See the{" "}
        <Link href="/esim-price-spread" className="underline underline-offset-2 hover:text-stone-900">price spread by destination</Link>{" "}
        and the <Link href="/methodology" className="underline underline-offset-2 hover:text-stone-900">methodology</Link>.
      </p>
    </div>
  );
}
