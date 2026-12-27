import { getFacts } from "@/lib/data";
import { providerName } from "@/lib/providers";

// "Is X legit and safe?": built only from the sourced facts in data/providers-facts.json.
// Returns null when there is nothing verified to say.
export function legitFacts(provider) {
  const f = getFacts()[provider] || {};
  const entity = f.parent_company?.value || null;
  const country = f.hq_country?.value || null;
  const year = f.founded_year?.value || null;
  const tp = f.trustpilot?.value?.rating ? f.trustpilot : null;
  if (!entity && !country && !tp) return null;
  return { f, entity, country, year, tp };
}

function when(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export function legitFaq(provider) {
  const l = legitFacts(provider);
  if (!l) return null;
  const name = providerName(provider);
  const parts = [];
  if (l.entity && l.country) parts.push(`${name} sells through ${l.entity}, registered in ${l.country}${l.year ? ` and founded in ${l.year}` : ""}.`);
  else if (l.country) parts.push(`${name} is registered in ${l.country}${l.year ? ` and was founded in ${l.year}` : ""}.`);
  if (l.tp) {
    const v = l.tp.value;
    parts.push(`Trustpilot showed ${v.rating} out of 5 from ${Number(v.review_count).toLocaleString("en-GB")} reviews${when(v.date) ? ` on ${when(v.date)}` : ""}.`);
  }
  const seller = l.year || l.tp ? "an established seller" : "a registered company";
  parts.push(`That makes it ${seller}, not a guarantee that a plan suits your trip: coverage and speed depend on the network at your destination, and your phone must be eSIM-capable and network-unlocked.`);
  return { q: `Is ${name} legit and safe?`, a: parts.join(" ") };
}

function Row({ k, children }) {
  return (
    <div className="px-5 py-3 sm:flex sm:gap-6">
      <dt className="w-44 shrink-0 text-sm font-semibold text-stone-900">{k}</dt>
      <dd className="mt-1 text-pretty text-sm text-stone-700 sm:mt-0">{children}</dd>
    </div>
  );
}

function Src({ field }) {
  if (!field?.source) return null;
  return (
    <a href={field.source} rel="noopener nofollow" target="_blank" className="ml-1 text-xs text-stone-600 underline underline-offset-2 hover:text-stone-800">
      source
    </a>
  );
}

export default function LegitSection({ provider }) {
  const l = legitFacts(provider);
  if (!l) return null;
  const { f } = l;
  const name = providerName(provider);
  const v = l.tp?.value;
  return (
    <section aria-labelledby="legit" className="mt-12">
      <h2 id="legit" className="text-2xl font-semibold text-balance text-stone-900">Is {name} legit and safe?</h2>
      <p className="mt-2 max-w-3xl text-sm text-stone-600">
        What we could check on {name}&apos;s own pages{v ? " and on Trustpilot" : ""}. Each line links to its source.
      </p>
      <dl className="mt-4 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
        {l.entity || l.country ? (
          <Row k="Company">
            {[l.entity, l.country ? `registered in ${l.country}` : null].filter(Boolean).join(", ")}
            {l.year ? `, founded ${l.year}` : ""}.
            <Src field={f.parent_company || f.hq_country} />
          </Row>
        ) : null}
        {v ? (
          <Row k="Customer reviews">
            {v.rating} out of 5 on Trustpilot from {Number(v.review_count).toLocaleString("en-GB")} reviews, checked {when(v.date) || v.date}.
            <Src field={l.tp} />
          </Row>
        ) : null}
        {f.refund_policy?.value ? (
          <Row k="If something goes wrong">
            {f.refund_policy.value}
            <Src field={f.refund_policy} />
          </Row>
        ) : null}
        {f.support_channels?.value ? (
          <Row k="Support">
            {f.support_channels.value}
            <Src field={f.support_channels} />
          </Row>
        ) : null}
      </dl>
      <p className="mt-3 max-w-3xl text-sm text-stone-600">
        This tells you the seller is a real, {l.year || v ? "established" : "registered"} company. It does not tell you how good the network is where you
        travel{v ? ", and a rating near 4 out of 5 still means some customers had problems" : ""}. We rank on price only; check that
        your phone supports eSIM and is network-unlocked before you buy.
      </p>
    </section>
  );
}
