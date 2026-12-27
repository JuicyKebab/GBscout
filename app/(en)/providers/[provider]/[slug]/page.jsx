import Link from "next/link";
import { notFound } from "next/navigation";
import { WESTERN_BALKANS } from "@/components/BalkanBlock";
import Breadcrumbs from "@/components/Breadcrumbs";
import FaqList from "@/components/FaqList";
import JsonLd from "@/components/JsonLd";
import LapsedNotice from "@/components/LapsedNotice";
import PlanTable, { planLabel } from "@/components/PlanTable";
import Byline from "@/components/Byline";
import Freshness from "@/components/Freshness";
import { DestinationProviderFacts, FairUseNotes } from "@/components/FactsTable";
import { getDestination, forName } from "@/lib/destinations";
import { getProviderDestination, getProviderOverview, providerDestinationPairs, providersWithAlternatives, providersWithData, validPairs } from "@/lib/data";
import { fullDate, money, plural } from "@/lib/format";
import { hasDestinationPages, outbound, providerName, providerPromo, pairSlug } from "@/lib/providers";
import { breadcrumbJsonLd, itemListJsonLd } from "@/lib/schema";

export const dynamicParams = false;

export function generateStaticParams() {
  return providerDestinationPairs().map(({ provider, slug }) => ({ provider, slug }));
}

// De meest relevante vergelijking: een gepubliceerd paar (beide providers hebben data) dat deze
// provider bevat en, als dat kan, de goedkoopste rivaal voor deze bestemming. validPairs() filtert
// data-loze paren (saily/nomad/jetpac) weg, zodat we nooit naar een soft-404 compare-pagina linken.
function relevantPair(provider, pd) {
  const pairs = validPairs();
  const rivalBest = pd.ladder.find((x) => x.provider !== provider)?.provider;
  const has = (a, b) => pairs.find((p) => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a));
  return (rivalBest && has(provider, rivalBest)) || pairs.find((p) => p[0] === provider || p[1] === provider) || null;
}

function networksFor(pd) {
  const nets = new Set();
  for (const r of pd.mine) if (r.network) nets.add(r.network);
  return [...nets].sort();
}

export async function generateMetadata({ params }) {
  const { provider, slug } = await params;
  const d = getDestination(slug);
  if (!d) return {};
  const name = providerName(provider);
  const pd = getProviderDestination(provider, slug);
  const canonical = `/providers/${provider}/${slug}`;
  const year = new Date().getFullYear();
  if (!pd.hasData) {
    return { title: `${name} eSIM for ${forName(d)}`, alternates: { canonical }, robots: { index: false, follow: true } };
  }
  // Wie op "<provider> esim" zoekt, wil die provider kopen of weten of hij te duur is. De snippet
  // geeft dus de instapprijs plus hoe hij zich verhoudt tot de rest, beide uit de echte data.
  const rivals = pd.offers.providers.length - 1;
  const place = slug === "global" ? "worldwide" : d.name;
  const from = pd.cheapestPlan ? money(pd.cheapestPlan.price, pd.currency) : null;
  const vs = rivalLine(name, d, pd);
  const meta = {
    title: from && rivals >= 1
      ? `${name} eSIM ${place} (${year}): from ${from}, vs ${plural(rivals, "rival")}`
      : `${name} eSIM for ${forName(d)} (${year}): plans & prices`,
    description: `${from ? `${name} eSIM plans for ${forName(d)} start at ${from}.` : `Every ${name} eSIM plan for ${forName(d)}.`}${vs ? ` ${vs}` : ""} Every plan with its price per GB or per day${pd.fetchedAt ? `, checked ${fullDate(pd.fetchedAt)}` : ""}.`,
    alternates: { canonical },
  };
  if (!pd.indexable) meta.robots = { index: false, follow: true };
  return meta;
}

// Eén zin: hoe deze provider zich verhoudt tot de goedkoopste rivaal voor deze bestemming. Eerst op
// prijs per GB (vaste plannen); verkoopt de provider alleen onbeperkt (Holafly), dan op het 7-daagse
// onbeperkte plan. Geen rivaal met vergelijkbaar plan: geen zin, nooit een verzonnen vergelijking.
function rivalLine(name, d, pd) {
  if (pd.lapsed.length) return ""; // oude prijzen vergelijken we niet met verse
  if (pd.cheapestPerGb && pd.ladderSize >= 2) {
    const best = pd.ladder[0];
    return pd.rank === 1
      ? `The lowest price per GB we found for ${forName(d)}.`
      : `${providerName(best.provider)} is cheaper per GB at ${money(best.perGb, pd.currency)}.`;
  }
  const mine7 = pd.unlimited.find((r) => r.days === 7);
  if (!mine7) return "";
  const rival7 = pd.offers.unlimited.filter((r) => r.days === 7 && r.provider !== pd.provider).sort((a, b) => a.price - b.price)[0];
  if (!rival7) return "";
  return rival7.price < mine7.price
    ? `Its 7-day unlimited plan is ${money(mine7.price, pd.currency)}; ${providerName(rival7.provider)} sells one for ${money(rival7.price, pd.currency)}.`
    : `Its 7-day unlimited plan (${money(mine7.price, pd.currency)}) is the cheapest we found for ${forName(d)}.`;
}

function answerText(name, d, pd) {
  const date = fullDate(pd.fetchedAt);
  const parts = [
    `${name} has ${plural(pd.plans, "verified plan")} for ${forName(d)}, priced in ${pd.currency}${date ? ` (checked ${date})` : ""}.`,
  ];
  if (pd.cheapestPerGb) {
    parts.push(`The cheapest works out to ${money(pd.cheapestPerGb.perGb, pd.currency)} per GB: its ${planLabel(pd.cheapestPerGb)} at ${money(pd.cheapestPerGb.price, pd.currency)}.`);
  }
  if (pd.cheapestUnlimited7) {
    parts.push(`Its cheapest 7-day unlimited plan is ${money(pd.cheapestUnlimited7.price, pd.currency)}.`);
  }
  if (pd.rank && pd.ladderSize >= 2) {
    const best = pd.ladder[0];
    parts.push(
      pd.rank === 1
        ? `That makes it the cheapest per GB of the ${pd.ladderSize} providers we compare for ${forName(d)}.`
        : `On price per GB that puts it #${pd.rank} of the ${pd.ladderSize} providers we compare for ${forName(d)}, behind ${providerName(best.provider)} at ${money(best.perGb, pd.currency)} per GB.`
    );
  }
  if (!pd.cheapestPerGb) {
    const vs = rivalLine(name, d, pd);
    if (vs) parts.push(vs);
  }
  const covered = pd.offers.coverage[pd.provider];
  if (d.slug === "balkans" && covered) {
    const missing = WESTERN_BALKANS.filter((c) => !covered.includes(c.iso)).map((c) => c.en);
    parts.push(`The plan works in ${covered.length} countries. ${missing.length ? `It does not cover ${missing.join(" or ")}.` : "Kosovo is one of them, which most Balkans plans leave out."}`);
  }
  parts.push("Prices move often, so check the provider's page before you buy. We rank on price only, not network quality or speed.");
  return parts.join(" ");
}

export default async function ProviderDestinationPage({ params }) {
  const { provider, slug } = await params;
  const d = getDestination(slug);
  if (!d) notFound();
  if (!providersWithData().includes(provider)) {
    // Provider zonder enige gepubliceerde data bestaat niet als pagina.
    const pdCheck = getProviderDestination(provider, slug);
    if (!pdCheck.hasData) notFound();
  }
  const pd = getProviderDestination(provider, slug);
  if (!pd.hasData) notFound();

  const name = providerName(provider);
  const trail = [
    { name: "Home", path: "/" },
    { name: `${name} eSIM`, path: `/providers/${provider}` },
    { name: `for ${forName(d)}`, path: `/providers/${provider}/${slug}` },
  ];
  const subid = `combo-${provider}-${slug}`;
  // Naar de bestemmingspagina van de provider zelf (niet zijn homepage): wie "holafly esim" zoekt en
  // hier landt, wil meestal gewoon door naar dat plan. Zonder affiliate-template is het een gewone link.
  const cta = outbound(provider, { url: pd.mine[0]?.sourceUrl, subid });
  const promo = providerPromo(provider);
  const nets = networksFor(pd);
  const pair = relevantPair(provider, pd);
  const text = answerText(name, d, pd);
  // Cluster deze combinatiepagina met andere bestemmingen van DEZELFDE provider: de top-bestemmingen
  // (op prijs per GB) uit het provideroverzicht, de huidige slug uitgesloten, max 10 om verdunning te
  // vermijden. Zo linken combinatiepagina's elkaar binnen één provider, niet alleen de rivalen.
  const siblings = getProviderOverview(provider).rows.filter((r) => r.slug !== slug).slice(0, 10);

  const faqs = [
    { q: `How much does a ${name} eSIM for ${forName(d)} cost?`, a: text },
    {
      q: `How many ${name} eSIM plans are there for ${forName(d)}?`,
      a: pd.mine.length
        ? `We list ${plural(pd.plans, "plan")} from ${name} for ${forName(d)}: ${pd.mine.map((r) => planLabel(r)).join("; ")}. Each price comes from ${name}'s own plan data.`
        : `See ${name}'s page for current plans.`,
    },
    {
      q: nets.length ? `Which network does the ${name} eSIM use in ${forName(d)}?` : `Do I need an unlocked phone?`,
      a: nets.length
        ? `${name} lists ${nets.join(", ")} for ${forName(d)}. An eSIM roams on a local network, so coverage and speed depend on that carrier, not on the reseller. Price per GB says nothing about speed.`
        : "An eSIM needs a phone that supports eSIM and is not carrier-locked. Most phones from 2019 on qualify; install the eSIM on Wi-Fi before you travel.",
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Breadcrumbs trail={trail} />
      <h1 className="mt-6 max-w-3xl text-3xl font-semibold text-balance text-stone-900 sm:text-4xl">
        {name} eSIM for {forName(d)}: plans &amp; prices
      </h1>
      {pd.lapsed.length ? <LapsedNotice lapsed={pd.lapsed} className="mt-3" /> : <Freshness fetchedAt={pd.fetchedAt} className="mt-2" />}
      <Byline className="mt-1" />
      <p className="mt-4 max-w-3xl text-base text-pretty text-stone-800 sm:text-lg">{text}</p>

      <p className="mt-6">
        <a href={cta.href} rel={cta.rel} target="_blank" className="inline-flex min-h-11 items-center rounded-lg bg-teal-700 px-4 text-sm font-medium text-white hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
          {`Go to ${name}’s plans for ${forName(d)} →`}
        </a>
        {cta.affiliate ? <span className="ml-3 text-sm text-stone-500">Affiliate link. It does not change our price-only ranking.</span> : null}
      </p>

      {/* Promo-regel: alleen tonen als er een ECHTE, via env gezette code is (zie lib/providers.js). */}
      {promo ? (
        <p className="mt-2 text-sm text-stone-700">
          Use code <span className="font-semibold text-stone-900">{promo}</span> at {name}.
        </p>
      ) : null}

      {pd.fixed.length ? (
        <section aria-labelledby="fixed" className="mt-12">
          <h2 id="fixed" className="text-2xl font-semibold text-balance text-stone-900">
            {name} fixed-data plans for {forName(d)}, by price per GB
          </h2>
          <p className="mt-2 text-sm text-stone-600">The highlighted row has the lowest price per GB from {name}.</p>
          <div className="mt-4">
            <PlanTable rows={pd.fixed} currency={pd.currency} mode="fixed" subid={subid} caption={`${name} eSIM plans for ${forName(d)} ranked by price per GB`} />
          </div>
        </section>
      ) : null}

      {pd.unlimited.length ? (
        <section aria-labelledby="unlimited" className="mt-12">
          <h2 id="unlimited" className="text-2xl font-semibold text-balance text-stone-900">
            {name} unlimited plans for {forName(d)}, by trip length
          </h2>
          <p className="mt-2 text-sm text-stone-600">
            Unlimited plans can slow down after a daily amount of data. Read {name}&rsquo;s terms.
          </p>
          <div className="mt-4">
            <PlanTable rows={pd.unlimited} currency={pd.currency} mode="unlimited" subid={subid} caption={`${name} unlimited eSIM plans for ${forName(d)} by trip length`} />
          </div>
        </section>
      ) : null}

      {pd.ladderSize >= 2 ? (
        <section aria-labelledby="rank" className="mt-12">
          <h2 id="rank" className="text-2xl font-semibold text-balance text-stone-900">
            How {name} ranks for {forName(d)}
          </h2>
          <p className="mt-2 text-sm text-stone-600">
            Each provider at its own lowest price per GB for {forName(d)}. {name} is highlighted.
          </p>
          <div className="relative mt-4 overflow-x-auto rounded-xl border border-stone-200 bg-white px-5 py-2">
            <table className="w-full min-w-[22rem] text-sm">
              <caption className="sr-only">Providers for {forName(d)} ranked by lowest price per GB</caption>
              <thead>
                <tr className="border-b border-stone-200 text-left text-xs uppercase text-stone-500">
                  <th scope="col" className="py-2 pr-4 font-medium">#</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Provider</th>
                  <th scope="col" className="py-2 font-medium">Lowest price / GB</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {pd.ladder.map((x, i) => (
                  <tr key={x.provider} className={x.provider === provider ? "bg-teal-50" : ""}>
                    <td className="py-3 pr-4 tabular-nums text-stone-500">{i + 1}</td>
                    <th scope="row" className="py-3 pr-4 text-left font-medium text-stone-900">
                      {x.provider === provider ? name : !hasDestinationPages(x.provider) ? providerName(x.provider) : (
                        <Link href={`/providers/${x.provider}/${slug}`} className="underline-offset-2 hover:underline">
                          {providerName(x.provider)}
                        </Link>
                      )}
                    </th>
                    <td className="py-3 tabular-nums text-stone-800">{money(x.perGb, pd.currency)}/GB</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-stone-500">
            See the full ranking with every plan on the{" "}
            <Link href={`/esim/${slug}`} className="underline underline-offset-2 hover:text-stone-900">
              eSIM for {forName(d)}
            </Link>{" "}
            page.
          </p>
        </section>
      ) : null}

      {nets.length ? (
        <section aria-labelledby="network" className="mt-12 border-t border-stone-200 pt-10">
          <h2 id="network" className="text-2xl font-semibold text-balance text-stone-900">
            Which network {name} uses in {forName(d)}
          </h2>
          <p className="mt-2 max-w-3xl text-pretty text-stone-700">
            {name} lists these networks for {forName(d)}: <span className="font-medium text-stone-900">{nets.join(", ")}</span>. An
            eSIM roams on a local mobile network, so coverage and speed depend on that carrier, not on {name}. Install the eSIM
            on Wi-Fi before you leave, since activation often starts on first connection abroad.
          </p>
          <p className="mt-2 text-sm text-stone-500">Network names come from {name}&rsquo;s own plan data.</p>
        </section>
      ) : null}

      <DestinationProviderFacts provider={provider} slug={slug} destinationName={forName(d)} />

      {pd.unlimited.length ? <FairUseNotes providers={[provider]} /> : null}

      <FaqList faqs={faqs} />

      <section aria-labelledby="more" className="mt-12">
        <h2 id="more" className="text-lg font-semibold text-stone-900">Keep comparing</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          <li>
            <Link href={`/esim/${slug}`} className="inline-block rounded-lg border border-stone-300 bg-stone-100 px-3 py-1.5 text-sm font-medium text-stone-900 hover:border-teal-700">
              Best eSIM for {forName(d)}
            </Link>
          </li>
          {providersWithData().includes(provider) ? (
            <li>
              <Link href={`/providers/${provider}`} className="inline-block rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm hover:border-teal-700">
                {name} eSIM review
              </Link>
            </li>
          ) : null}
          {providersWithAlternatives().includes(provider) ? (
            <li>
              <Link href={`/alternatives/${provider}`} className="inline-block rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm hover:border-teal-700">
                {name} alternatives
              </Link>
            </li>
          ) : null}
          {pair ? (
            <li>
              <Link href={`/compare/${pairSlug(pair)}`} className="inline-block rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm hover:border-teal-700">
                {providerName(pair[0])} vs {providerName(pair[1])}
              </Link>
            </li>
          ) : null}
        </ul>
      </section>

      {siblings.length ? (
        <section aria-labelledby="other-provider-destinations" className="mt-12">
          <h2 id="other-provider-destinations" className="text-lg font-semibold text-stone-900">Other {name} destinations</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {siblings.map((r) => (
              <li key={r.slug}>
                <Link href={`/providers/${provider}/${r.slug}`} className="inline-block rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm hover:border-teal-700">
                  {name} eSIM for {r.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="mt-10 text-sm text-stone-500">
        Read the <Link href="/methodology" className="underline underline-offset-2 hover:text-stone-900">methodology</Link> and the{" "}
        <Link href="/affiliate-disclosure" className="underline underline-offset-2 hover:text-stone-900">affiliate disclosure</Link>.
      </p>

      <JsonLd data={breadcrumbJsonLd(trail)} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
      {pd.fixed.length && !pd.lapsed.length ? (
        <JsonLd
          data={itemListJsonLd({
            name: `${name} eSIM plans for ${forName(d)} by price per GB`,
            rows: pd.fixed.slice(0, 10),
            currency: pd.currency,
            labelOf: (r) => `${name} ${planLabel(r)}`,
          })}
        />
      ) : null}
    </div>
  );
}
