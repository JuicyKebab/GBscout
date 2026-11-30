import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import Byline from "@/components/Byline";
import RoamingCompare from "@/components/RoamingCompare";
import JsonLd from "@/components/JsonLd";
import { SITE, absoluteUrl } from "@/lib/site";
import { getPriceIndex, getDatasetMeta } from "@/lib/data";
import { money, fullDate } from "@/lib/format";
import { ROAMING_PER_DAY, ROAMING_CURRENCY, ROAMING_SOURCES, ROAMING_CAP_DAYS, roamingCost } from "@/lib/roaming";

export const metadata = {
  title: "Roaming vs eSIM: what travel data really costs",
  description:
    "Standard carrier roaming is billed per day or out of bundle; a travel eSIM is one price for the trip. We put a cited $12/day roaming pass next to the real eSIM prices we track, so you can see the gap honestly.",
  alternates: { canonical: "/roaming-vs-esim" },
};

export default function RoamingVsEsim() {
  const index = getPriceIndex();
  const meta = getDatasetMeta();
  const cur = index.currency;
  const checked = meta.generatedAt ? fullDate(meta.generatedAt) : null;

  // Echte dataset-cijfers. De mediaan laagste prijs per GB is onze meting; een "week data"-bedrag
  // leiden we transparant af als 5 GB x die mediaan (duidelijk als rekenvoorbeeld gelabeld).
  const median = index.median;
  const weekGb = 5;
  const esimWeekEstimate = median != null ? median * weekGb : null;
  const roam7 = roamingCost(7);
  const cheapest = index.cheapestDestination;
  const priciest = index.priciestDestination;

  const trail = [
    { name: "Home", path: "/" },
    { name: "Roaming vs eSIM", path: "/roaming-vs-esim" },
  ];

  const faqs = [
    {
      q: "Is a travel eSIM cheaper than roaming?",
      a:
        `Usually, yes, for data. The two largest US carriers each charge ${money(ROAMING_PER_DAY, ROAMING_CURRENCY)} a day for an international roaming pass, so a one-week trip is about ${money(roam7.total, ROAMING_CURRENCY)} in daily fees. ` +
        (median != null
          ? `Across the ${index.count} destinations we track, the median lowest price is ${money(median, cur)} per GB, so a few gigabytes for a week is typically far less than a week of daily roaming fees. `
          : "") +
        "Exact savings depend on your carrier, destination and how much data you use.",
    },
    {
      q: "Why don't you show a roaming price for each country?",
      a:
        "Standard pay-as-you-go and out-of-bundle roaming rates vary by carrier, plan and country, and they are not in our dataset. Rather than invent a per-country number, we cite the flat daily roaming pass that major carriers publish and compare it with the real eSIM plan prices we collect.",
    },
    {
      q: "What is the catch with an eSIM?",
      a:
        "An eSIM is data-only on most plans: it does not keep your home number for calls and texts over the normal network, so a roaming pass can still suit someone who must stay on their own number. An eSIM also needs an unlocked, eSIM-capable phone. For trip data, though, it is usually much cheaper.",
    },
  ];

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <JsonLd data={faqJsonLd} />
      <Breadcrumbs trail={trail} />

      <h1 className="mt-6 max-w-2xl text-3xl font-semibold text-balance text-stone-900 sm:text-4xl">
        Roaming vs eSIM: what travel data really costs
      </h1>
      <Byline className="mt-3" />

      <p className="mt-4 text-lg text-pretty text-stone-800">
        Switch your phone on abroad and you pay one of two ways. Your home carrier bills you to
        &ldquo;roam&rdquo; — usually a flat daily fee or steep out-of-bundle rates. A travel eSIM is a
        separate data plan you buy once for the trip. The difference on a week away is rarely small.
      </p>

      <div className="mt-6">
        <RoamingCompare days={7} />
      </div>

      <section aria-labelledby="the-math" className="mt-10">
        <h2 id="the-math" className="text-2xl font-semibold text-balance text-stone-900">
          The math on a one-week trip
        </h2>
        <div className="mt-3 space-y-3 text-pretty text-stone-700">
          <p>
            Both of the largest US carriers publish the same headline roaming rate:{" "}
            <strong>{money(ROAMING_PER_DAY, ROAMING_CURRENCY)} per day</strong>. Verizon&apos;s
            TravelPass and AT&amp;T&apos;s International Day Pass each charge that for a day of talk,
            text and data in 210+ destinations. Seven days of it is about{" "}
            <strong>{money(roam7.total, ROAMING_CURRENCY)}</strong> — and that is before you count a
            long trip (AT&amp;T caps the fee at {ROAMING_CAP_DAYS} days per bill period; Verizon does
            not cap).
          </p>
          {median != null ? (
            <p>
              An eSIM is priced for the whole trip, not per day. Across the{" "}
              <strong>{index.count} destinations</strong> we track, the median lowest rate is{" "}
              <strong>{money(median, cur)} per GB</strong>
              {cheapest && priciest ? (
                <>
                  {" "}
                  — from <strong>{money(cheapest.cheapest.perGb, cur)}</strong> per GB in{" "}
                  <Link href={`/esim/${cheapest.slug}`} className="underline underline-offset-2 hover:text-stone-900">{cheapest.name}</Link>{" "}
                  to <strong>{money(priciest.cheapest.perGb, cur)}</strong> in{" "}
                  <Link href={`/esim/${priciest.slug}`} className="underline underline-offset-2 hover:text-stone-900">{priciest.name}</Link>
                </>
              ) : null}
              . At that median rate, {weekGb} GB for a week works out to roughly{" "}
              <strong>{money(esimWeekEstimate, cur)}</strong> — a transparent{" "}
              {weekGb} GB × {money(median, cur)} example, not a specific plan. On most destination
              pages the real cheapest plan is cheaper still.
            </p>
          ) : (
            <p>
              An eSIM is priced for the whole trip, not per day. We rank real plans by price per GB on
              each destination page; a week of data is typically a single-digit to low double-digit
              figure, well below a week of daily roaming fees.
            </p>
          )}
          <p className="text-sm text-stone-500">
            {checked ? `eSIM figures from real plan prices checked ${checked}. ` : ""}
            Roaming figures are illustrative, cited from carrier pages below, and are not our own
            measurements.
          </p>
        </div>
      </section>

      <section aria-labelledby="sources" className="mt-10">
        <h2 id="sources" className="text-2xl font-semibold text-balance text-stone-900">
          The roaming rates we cite
        </h2>
        <p className="mt-3 text-pretty text-stone-700">
          We do not hold carrier roaming rates in our data, and they differ by carrier, plan and
          country — so we never invent a per-country roaming price. These are the published daily
          passes from two major carriers, read from their own pages on {fullDate("2026-11-30")}:
        </p>
        <ul className="mt-4 space-y-3">
          {ROAMING_SOURCES.map((s) => (
            <li key={s.carrier} className="rounded-lg border border-stone-200 bg-white p-4 text-sm">
              <p className="font-semibold text-stone-900">
                {s.carrier} {s.plan} — {money(s.perDay, s.currency)}/day
              </p>
              <p className="mt-1 text-stone-700 text-pretty">{s.note}</p>
              <a href={s.url} target="_blank" rel="noopener" className="mt-1 inline-block text-stone-500 underline underline-offset-2 hover:text-stone-900 break-words">
                {s.url}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="when-roaming" className="mt-10">
        <h2 id="when-roaming" className="text-2xl font-semibold text-balance text-stone-900">
          When roaming still makes sense
        </h2>
        <div className="mt-3 space-y-3 text-pretty text-stone-700">
          <p>
            An eSIM is not a drop-in for everything. Most eSIM plans are data-only, so they do not
            keep your own number live for calls and texts over the normal network, and they need an
            unlocked, eSIM-capable phone. If you must stay reachable on your home number, a roaming
            pass can be worth its fee. For trip data — maps, messaging, the occasional stream — an
            eSIM is usually the cheaper half of this page.
          </p>
          <p>
            We rank eSIM plans on price only. Price says nothing about network speed or coverage; see
            the{" "}
            <Link href="/methodology" className="underline underline-offset-2 hover:text-stone-900">methodology</Link>{" "}
            for what the ranking does and does not cover.
          </p>
        </div>
      </section>

      <section aria-labelledby="faq" className="mt-10">
        <h2 id="faq" className="text-2xl font-semibold text-balance text-stone-900">Questions</h2>
        <dl className="mt-4 space-y-5">
          {faqs.map((f) => (
            <div key={f.q}>
              <dt className="font-semibold text-stone-900">{f.q}</dt>
              <dd className="mt-1 text-pretty text-stone-700">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="mt-10 text-sm text-stone-600 text-pretty">
        Ready to price your trip? Browse{" "}
        <Link href="/esim" className="underline underline-offset-2 hover:text-stone-900">all eSIM destinations</Link>, or see the{" "}
        <Link href="/esim-price-index" className="underline underline-offset-2 hover:text-stone-900">eSIM price index</Link>{" "}
        for the cost per GB by country.
      </p>
    </div>
  );
}
