import Link from "next/link";
import { getFacts, getProviderOverview, getProviderStanding, fairUseCapped } from "@/lib/data";
import { money, plural } from "@/lib/format";
import { providerName } from "@/lib/providers";
import { topComplaint } from "./ReviewThemes";

// Voor- en nadelen op de reviewpagina, puur uit onze prijsdata en de bronvermelde feiten.
// Geen ervaringsclaims: we testen geen snelheid of support, en dat staat er ook.

// "40% more" tot het dubbele, daarna "about 3 times the price": 585% leest als een fout.
const more = (gapPct) => (gapPct < 100 ? `${Math.round(gapPct)}% more than` : `about ${Math.round(gapPct / 100 + 1)} times as much as`);
const listNames = (rows, n = 3) => {
  const names = rows.slice(0, n).map((r) => r.name);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
};

export function reviewPoints(provider) {
  const name = providerName(provider);
  const o = getProviderOverview(provider);
  const s = getProviderStanding(provider);
  const tp = getFacts()[provider]?.trustpilot?.value;
  const unit = s.mode === "perGb" ? "price per GB" : "7-day unlimited price";
  const pros = [];
  const cons = [];

  if (s.cheapest.length) {
    pros.push(`Lowest ${unit} of all providers we track in ${listNames(s.cheapest)}${s.cheapest.length > 3 ? ` and ${s.cheapest.length - 3} more` : ""}.`);
  }
  if (s.pricier.length) {
    const w = s.pricier[0];
    const v = s.mode === "perGb" ? `${money(w.mine, w.currency)}/GB vs ${money(w.cheapestOtherValue, w.currency)}/GB` : `${money(w.mine, w.currency)} vs ${money(w.cheapestOtherValue, w.currency)}`;
    cons.push(`Biggest gap: ${w.name}, where it costs ${more(w.gapPct)} ${providerName(w.cheapestOther)} (${v}).`);
  }
  if (s.topHalf && s.topHalf >= s.compared / 2) {
    pros.push(`Cheaper than at least half the other providers in ${s.topHalf} of ${plural(s.compared, "destination")}.`);
  } else if (s.compared) {
    cons.push(`At least half the other providers are cheaper in ${s.compared - s.topHalf} of ${plural(s.compared, "destination")}.`);
  }
  if (o.hasFixed && o.hasUnlimited) pros.push(`Sells fixed-data and unlimited plans.`);
  if (!o.hasFixed && o.hasUnlimited) cons.push(`Only unlimited plans: you pay for unlimited data even if you need only a little.`);
  if (o.hasUnlimited && fairUseCapped(provider)) cons.push(`Unlimited plans slow down once you pass a daily amount of high-speed data.`);
  if (tp?.rating >= 4) pros.push(`Rated ${tp.rating} out of 5 on Trustpilot from ${Number(tp.review_count).toLocaleString("en-GB")} reviews.`);
  if (tp?.rating && tp.rating < 3.5) cons.push(`Rated ${tp.rating} out of 5 on Trustpilot from ${Number(tp.review_count).toLocaleString("en-GB")} reviews.`);

  let verdict = null;
  if (s.compared) {
    const head = s.cheapest.length
      ? `We compared ${name} with other providers in ${plural(s.compared, "destination")}. It was the cheapest in ${s.cheapest.length}.`
      : `We compared ${name} with other providers in ${plural(s.compared, "destination")}. It was not the cheapest in any of them.`;
    const mid = s.medianRank ? ` On ${unit} it usually ranks around #${s.medianRank} of ${s.medianOf}.` : "";
    verdict = head + mid;
  }
  return { name, verdict, pros, cons, standing: s };
}

/** FAQ "What are the downsides of X?" uit dezelfde nadelen. Null zonder nadelen. */
export function downsidesFaq(provider) {
  const { name, cons } = reviewPoints(provider);
  const complaint = topComplaint(provider);
  if (!cons.length && !complaint) return null;
  return { q: `What are the downsides of ${name}?`, a: [...cons, complaint].filter(Boolean).join(" ") };
}

function List({ title, items, tone }) {
  if (!items.length) return null;
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5">
      <h3 className="text-sm font-semibold uppercase text-stone-500">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm text-stone-800">
        {items.map((t) => (
          <li key={t} className="flex gap-2">
            <span aria-hidden="true" className={tone === "pro" ? "text-teal-700" : "text-rose-700"}>{tone === "pro" ? "+" : "-"}</span>
            <span className="text-pretty">{t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ReviewVerdict({ provider }) {
  const { name, verdict, pros, cons } = reviewPoints(provider);
  if (!verdict && !pros.length && !cons.length) return null;
  return (
    <section aria-labelledby="verdict" className="mt-12">
      <h2 id="verdict" className="text-2xl font-semibold text-balance text-stone-900">{name} review: our verdict</h2>
      {verdict ? <p className="mt-3 max-w-3xl text-base text-pretty text-stone-800">{verdict}</p> : null}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <List title="Pros" items={pros} tone="pro" />
        <List title="Cons" items={cons} tone="con" />
      </div>
      <p className="mt-3 max-w-3xl text-sm text-stone-500">
        Based on the prices we check. We did not test speed, coverage or support. More on how we rank in the{" "}
        <Link href="/methodology" className="underline underline-offset-2 hover:text-stone-900">methodology</Link>.
      </p>
    </section>
  );
}
