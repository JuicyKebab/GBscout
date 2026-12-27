import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import FactsTable, { FairUseNotes } from "@/components/FactsTable";
import FaqList from "@/components/FaqList";
import JsonLd from "@/components/JsonLd";
import LapsedNotice from "@/components/LapsedNotice";
import { planLabel } from "@/components/PlanTable";
import { getComparison, getProviderOverview, lapsedOf, providersWithAlternatives, providersWithData, validPairs } from "@/lib/data";
import { fullDate, money, plural } from "@/lib/format";
import { pairSlug, parsePair, providerName } from "@/lib/providers";
import { breadcrumbJsonLd } from "@/lib/schema";

export const dynamicParams = false;

export function generateStaticParams() {
  // Only pairs where both providers have price data — raw PAIRS includes
  // providers without data (saily/nomad/jetpac) and would emit soft-404s.
  return validPairs().map((p) => ({ pair: pairSlug(p) }));
}

const METRIC = {
  perGb: {
    lower: "the cheaper price per GB",
    column: "Lowest price per GB",
    cell: (r) => r.perGb,
    method:
      "For every destination both providers cover, we take each provider's lowest price per GB across its fixed-data plans and compare those. Unlimited plans are left out of this count because they have no GB to divide by.",
    note: "",
  },
  unlimited7: {
    lower: "the cheaper 7-day unlimited plan",
    column: "7-day unlimited plan",
    cell: (r) => r.price,
    method:
      "At least one of the two providers sells no fixed-data plans, so a price per GB cannot be compared. Instead we compare the price of each provider's 7-day unlimited plan in every destination both cover. Unlimited plans can slow down after a daily amount of data, so the providers' own limits are quoted below.",
    note: " Unlimited plans can slow down after a daily amount of data; the limits each provider states are quoted below.",
  },
};

function summary(c) {
  const { a, b, shared, wins, mode } = c;
  const m = METRIC[mode];
  const n = shared.length;
  const ties = n - wins[a] - wins[b];
  const date = fullDate(c.fetchedAt);
  const lead = wins[a] === wins[b] ? null : wins[a] > wins[b] ? a : b;
  const trail = lead ? (lead === a ? b : a) : null;
  const tieTail = ties ? `, and ${ties} ${ties === 1 ? "is" : "are"} level` : "";
  const sentence = !lead
    ? `${providerName(a)} and ${providerName(b)} each have ${m.lower} in ${wins[a]} of the ${n} destinations they both cover${ties ? `, with ${ties} level` : ""}.`
    : wins[trail] === 0
      ? `${providerName(lead)} has ${m.lower} in ${wins[lead]} of the ${n} destinations that both ${providerName(a)} and ${providerName(b)} cover; ${providerName(trail)} isn't cheaper in any of them${tieTail}.`
      : `${providerName(lead)} has ${m.lower} in ${wins[lead]} of the ${n} destinations that both ${providerName(a)} and ${providerName(b)} cover; ${providerName(trail)} is cheaper in ${wins[trail]}${tieTail}.`;
  return `${date ? `As of ${date}: ` : ""}${sentence}${m.note} Price is only one part of the choice: this comparison does not measure network quality or speed.`;
}

// Snel oordeel per provider: alleen feiten uit de data (gewonnen bestemmingen, laagste prijs per GB,
// goedkoopste 7-daags onbeperkt, dekking). Geen smaakoordeel over netwerk of service.
function pickPoints(c, p) {
  const ov = getProviderOverview(p);
  const m = METRIC[c.mode];
  const points = [];
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  if (c.wins[p] > 0) points.push(`${cap(m.lower.replace(/^the /, ""))} in ${c.wins[p]} of ${c.shared.length} shared destinations`);
  if (ov.lowestPerGb) points.push(`Data plans from ${money(ov.lowestPerGb.bestPerGb, ov.currency)} per GB (${ov.lowestPerGb.name})`);
  else if (ov.hasUnlimited) points.push("Sells only unlimited plans, no fixed data");
  if (ov.cheapestUnlimited7) points.push(`7-day unlimited from ${money(ov.cheapestUnlimited7.price, ov.currency)} (${ov.cheapestUnlimited7.destination})`);
  points.push(`Covers ${plural(ov.destinations, "destination")} we track`);
  return points;
}

// "A, B and C"
const listOf = (names) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]);

// Keuzehulp bovenaan: per situatie wie je kiest, alleen op prijs en uit dezelfde data als de tabel.
function advice(c, unlimited) {
  const { a, b, shared, wins, mode } = c;
  const m = METRIC[mode];
  const n = shared.length;
  const items = [];
  const where = (rows, p) => rows.filter((s) => s.winner === p).map((s) => s.destination.name);
  const names = (list) => (list.length <= 6 ? listOf(list) : `${list.slice(0, 5).join(", ")} and ${list.length - 5} more`);
  if (wins[a] !== wins[b]) {
    const lead = wins[a] > wins[b] ? a : b;
    const trail = lead === a ? b : a;
    // Onder 60% is het geen duidelijke winnaar: dan geen algemeen advies, wel per bestemming.
    const clear = wins[lead] / n >= 0.6;
    items.push({
      pick: providerName(lead),
      text: clear
        ? `if price decides. It has ${m.lower} in ${wins[lead]} of ${n} destinations.`
        : `if your destination is one of the ${wins[lead]} of ${n} where it has ${m.lower}. It is close overall, so check the table below first.`,
    });
    if (wins[trail] > 0) items.push({ pick: providerName(trail), text: `if you are going to a destination where it is cheaper: ${names(where(shared, trail))}.` });
  } else {
    for (const p of [a, b]) if (wins[p] > 0) items.push({ pick: providerName(p), text: `for ${names(where(shared, p))}, where it has ${m.lower}.` });
  }
  if (mode === "perGb" && unlimited.hasPage && unlimited.wins[a] !== unlimited.wins[b]) {
    const u = unlimited.wins[a] > unlimited.wins[b] ? a : b;
    items.push({ pick: providerName(u), text: `if you want unlimited data. Its 7-day unlimited plan is cheaper in ${unlimited.wins[u]} of ${unlimited.shared.length} destinations. Such plans can slow down after a set amount of data.` });
  }
  if (mode === "unlimited7") {
    const fixed = [a, b].filter((p) => getProviderOverview(p).hasFixed);
    if (fixed.length === 1) items.push({ pick: providerName(fixed[0]), text: `if you only need a few GB. It sells fixed-data plans; ${providerName(fixed[0] === a ? b : a)} sells only unlimited ones.` });
  }
  return items;
}

export async function generateMetadata({ params }) {
  const { pair } = await params;
  const p = parsePair(pair);
  if (!p) return {};
  const c = getComparison(p[0], p[1]);
  const canonical = `/compare/${pair}`;
  const names = `${providerName(p[0])} vs ${providerName(p[1])}`;
  if (!c.hasPage) return { title: names, alternates: { canonical }, robots: { index: false, follow: true } };
  const what = c.mode === "unlimited7" ? "7-day unlimited plan prices" : "lowest price per GB";
  return {
    title: `${names} (${new Date().getFullYear()}): which is cheaper in ${c.shared.length} destinations`,
    description: `${names}: ${what} compared across ${c.shared.length} destinations${c.fetchedAt ? `, prices checked ${fullDate(c.fetchedAt)}` : ""}.`,
    alternates: { canonical },
  };
}

export default async function ComparePage({ params }) {
  const { pair } = await params;
  const p = parsePair(pair);
  if (!p) notFound();
  const [a, b] = p;
  const c = getComparison(a, b);
  if (!c.hasPage) notFound();
  const m = METRIC[c.mode];
  const trail = [
    { name: "Home", path: "/" },
    { name: `${providerName(a)} vs ${providerName(b)}`, path: `/compare/${pair}` },
  ];
  const text = summary(c);
  // Geen advies op oude prijzen: dan staat er alleen de melding en de laatst bekende tabel.
  const picks = lapsedOf([a, b]).length ? [] : advice(c, getComparison(a, b, ["unlimited7"]));
  const faqs = [
    { q: `Is ${providerName(a)} cheaper than ${providerName(b)}?`, a: text },
    { q: "How do you compare the two providers?", a: m.method },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Breadcrumbs trail={trail} />
      <h1 className="mt-6 max-w-3xl text-3xl font-semibold text-balance text-stone-900 sm:text-4xl">
        {providerName(a)} vs {providerName(b)}: eSIM prices compared in {c.shared.length} destinations
      </h1>
      <p className="mt-4 max-w-3xl text-base text-pretty text-stone-800 sm:text-lg">{text}</p>
      <LapsedNotice lapsed={lapsedOf([a, b])} />

      <section aria-labelledby="verdict" className="mt-8">
        <h2 id="verdict" className="text-2xl font-semibold text-balance text-stone-900">{picks.length ? "Which one should you pick?" : "At a glance"}</h2>
        {picks.length ? <ul className="mt-3 max-w-3xl list-disc space-y-2 pl-5 text-base text-pretty text-stone-800">
          {picks.map((x) => (
            <li key={x.text}>
              <strong className="font-semibold text-stone-900">Pick {x.pick}</strong> {x.text}
            </li>
          ))}
        </ul> : null}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {[a, b].map((x) => (
            <div key={x} className="rounded-xl border border-stone-200 bg-white p-5">
              <p className="text-lg font-semibold text-stone-900">{providerName(x)} at a glance</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-pretty text-stone-700">
                {pickPoints(c, x).map((t) => <li key={t}>{t}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="by-destination" className="mt-12">
        <h2 id="by-destination" className="text-2xl font-semibold text-balance text-stone-900">{m.column} by destination</h2>
        <div className="relative mt-4 overflow-x-auto rounded-xl border border-stone-200 bg-white px-5 py-2">
          <table className="w-full min-w-[40rem] text-sm">
            <caption className="sr-only">{m.column} for {providerName(a)} and {providerName(b)} by destination</caption>
            <thead>
              <tr className="border-b border-stone-200 text-left text-xs uppercase text-stone-500">
                <th scope="col" className="py-2 pr-4 font-medium">Destination</th>
                <th scope="col" className="py-2 pr-4 font-medium">{providerName(a)}</th>
                <th scope="col" className="py-2 pr-4 font-medium">{providerName(b)}</th>
                <th scope="col" className="py-2 font-medium">Cheaper</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {c.shared.map((s) => (
                <tr key={s.destination.slug}>
                  <th scope="row" className="py-3 pr-4 text-left font-medium text-stone-900">
                    <Link href={`/esim/${s.destination.slug}`} className="underline-offset-2 hover:underline">{s.destination.name}</Link>
                  </th>
                  <td className="py-3 pr-4 tabular-nums text-stone-800">
                    {money(m.cell(s.a), s.currency)}
                    {c.mode === "perGb" ? <span className="block text-xs text-stone-600">{planLabel(s.a)}</span> : null}
                  </td>
                  <td className="py-3 pr-4 tabular-nums text-stone-800">
                    {money(m.cell(s.b), s.currency)}
                    {c.mode === "perGb" ? <span className="block text-xs text-stone-600">{planLabel(s.b)}</span> : null}
                  </td>
                  <td className="py-3 font-medium text-teal-800">{s.winner ? providerName(s.winner) : "Level"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <FactsTable a={a} b={b} />
      <FairUseNotes providers={[a, b]} />
      <FaqList faqs={faqs} />

      <section aria-labelledby="more-compare" className="mt-12">
        <h2 id="more-compare" className="text-lg font-semibold text-stone-900">Keep comparing</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {[a, b].filter((x) => providersWithData().includes(x)).map((x) => (
            <li key={x}>
              <Link href={`/providers/${x}`} className="inline-block rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm hover:border-teal-700">
                {providerName(x)} eSIM review
              </Link>
            </li>
          ))}
          {[a, b].filter((x) => providersWithAlternatives().includes(x)).map((x) => (
            <li key={`alt-${x}`}>
              <Link href={`/alternatives/${x}`} className="inline-block rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm hover:border-teal-700">
                {providerName(x)} alternatives
              </Link>
            </li>
          ))}
          {validPairs().filter((q) => pairSlug(q) !== pair).map((q) => (
            <li key={pairSlug(q)}>
              <Link href={`/compare/${pairSlug(q)}`} className="inline-block rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm hover:border-teal-700">
                {providerName(q[0])} vs {providerName(q[1])}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-10 text-sm text-stone-500">
        Read the <Link href="/methodology" className="underline underline-offset-2 hover:text-stone-900">methodology</Link> and the{" "}
        <Link href="/affiliate-disclosure" className="underline underline-offset-2 hover:text-stone-900">affiliate disclosure</Link>.
      </p>

      <JsonLd data={breadcrumbJsonLd(trail)} />
    </div>
  );
}
