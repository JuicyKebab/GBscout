import Link from "next/link";
import { getFacts, getProviderOverview, getProviderStanding, fairUseCapped } from "@/lib/data";
import { money, plural } from "@/lib/format";
import { providerName } from "@/lib/providers";

// Voor- en nadelen op de reviewpagina, puur uit onze prijsdata en de bronvermelde feiten.
// Geen ervaringsclaims: we testen geen snelheid of support, en dat staat er ook.

// "40% more" tot het dubbele, daarna "about 3 times the price": 585% leest als een fout.
const more = (gapPct) => (gapPct < 100 ? `${Math.round(gapPct)}% more than` : `about ${Math.round(gapPct / 100 + 1)} times as much as`);
const listNames = (rows, n = 3) => rows.slice(0, n).map((r) => r.name).join(", ");

export function reviewPoints(provider) {
  const name = providerName(provider);
  const o = getProviderOverview(provider);
  const s = getProviderStanding(provider);
  const tp = getFacts()[provider]?.trustpilot?.value;
  const unit = s.mode === "perGb" ? "price per GB" : "7-day unlimited price";
  const pros = [];
  const cons = [];

  if (s.cheapest.length) {
    pros.push(`Cheapest ${unit} in ${s.cheapest.length} of the ${plural(s.compared, "destination")} we compare it in, including ${listNames(s.cheapest)}.`);
  }
  if (s.pricier.length) {
    const w = s.pricier[0];
    const v = s.mode === "perGb" ? `${money(w.mine, w.currency)}/GB vs ${money(w.cheapestOtherValue, w.currency)}/GB` : `${money(w.mine, w.currency)} vs ${money(w.cheapestOtherValue, w.currency)}`;
    cons.push(`Not the cheapest in ${s.pricier.length} of ${plural(s.compared, "destination")}. The biggest gap is ${w.name}, where it costs ${more(w.gapPct)} ${providerName(w.cheapestOther)} (${v}).`);
  }
  if (s.topHalf && s.topHalf >= s.compared / 2) {
    pros.push(`In the cheaper half of providers in ${s.topHalf} of ${plural(s.compared, "destination")}.`);
  } else if (s.compared) {
    cons.push(`In the more expensive half of providers in ${s.compared - s.topHalf} of ${plural(s.compared, "destination")}.`);
  }
  if (o.hasFixed && o.hasUnlimited) pros.push(`Sells both fixed-data and unlimited plans, so you can match the plan to your trip.`);
  if (!o.hasFixed && o.hasUnlimited) cons.push(`No fixed-data plans in the destinations we track: on a short or light trip you still pay for unlimited.`);
  if (o.hasUnlimited && fairUseCapped(provider)) cons.push(`Its unlimited plans slow down after a daily amount of high-speed data (fair use).`);
  if (tp?.rating >= 4) pros.push(`Rated ${tp.rating} out of 5 on Trustpilot from ${Number(tp.review_count).toLocaleString("en-GB")} reviews.`);
  if (tp?.rating && tp.rating < 3.5) cons.push(`Rated ${tp.rating} out of 5 on Trustpilot from ${Number(tp.review_count).toLocaleString("en-GB")} reviews.`);

  let verdict = null;
  if (s.compared) {
    const head = s.cheapest.length
      ? `${name} is the cheapest option in ${s.cheapest.length} of ${plural(s.compared, "destination")} we compare it in.`
      : `${name} is not the cheapest option in any of the ${plural(s.compared, "destination")} we compare it in.`;
    const mid = s.medianRank ? ` In a typical destination it ranks #${s.medianRank} of ${s.medianOf} providers on ${unit}.` : "";
    verdict = head + mid;
  }
  return { name, verdict, pros, cons, standing: s };
}

/** FAQ "What are the downsides of X?" uit dezelfde nadelen. Null zonder nadelen. */
export function downsidesFaq(provider) {
  const { name, cons } = reviewPoints(provider);
  if (!cons.length) return null;
  return { q: `What are the downsides of ${name}?`, a: `${cons.join(" ")} We compare on price only, not network speed or support.` };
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
        Based on the prices we check, not on test trips: we did not measure speed, coverage or support. How we rank:{" "}
        <Link href="/methodology" className="underline underline-offset-2 hover:text-stone-900">methodology</Link>.
      </p>
    </section>
  );
}
