import { getReviewThemes } from "@/lib/data";
import { providerName } from "@/lib/providers";

// Wat reviewers prijzen en waarover ze klagen, geteld uit de recentste Trustpilot-reviews die we
// lazen. Eigen samenvatting per thema, geen citaten. Zonder data: geen sectie.

function when(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/** De meest genoemde klacht, als zin voor de FAQ. Null zonder data. */
export function topComplaint(provider) {
  const t = getReviewThemes(provider);
  const c = t?.negative?.themes?.[0];
  if (!c) return null;
  return `In the ${t.negative.read} most recent 1- and 2-star Trustpilot reviews we read, the most common complaint was: ${c.theme.charAt(0).toLowerCase() + c.theme.slice(1)} (${c.count} of ${t.negative.read}).`;
}

function Side({ title, side, tone }) {
  if (!side?.themes?.length) return null;
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5">
      <h3 className="text-sm font-semibold uppercase text-stone-500">{title}</h3>
      <ul className="mt-3 space-y-3 text-sm">
        {side.themes.map((t) => (
          <li key={t.theme}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-pretty text-stone-800">{t.theme}</span>
              <span className="shrink-0 tabular-nums text-stone-500">{t.count} of {side.read}</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-stone-100" aria-hidden="true">
              <div className={`h-1.5 rounded-full ${tone === "pro" ? "bg-teal-600" : "bg-rose-600"}`} style={{ width: `${Math.round((t.count / side.read) * 100)}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ReviewThemes({ provider }) {
  const t = getReviewThemes(provider);
  if (!t) return null;
  const name = providerName(provider);
  return (
    <section aria-labelledby="reviews" className="mt-12">
      <h2 id="reviews" className="text-2xl font-semibold text-balance text-stone-900">Good and bad {name} reviews</h2>
      <p className="mt-2 max-w-3xl text-sm text-pretty text-stone-600">
        We read the {[t.positive && `${t.positive.read} most recent 5-star`, t.negative && `${t.negative.read} most recent 1- and 2-star`].filter(Boolean).join(" and ")} reviews of {name} on{" "}
        <a href={t.source} rel="noopener nofollow" target="_blank" className="underline underline-offset-2 hover:text-stone-900">Trustpilot</a>
        {t.seen ? ` (${when(t.seen)})` : ""} and counted what came up again and again. A review can mention more than one thing.
        {!t.negative ? ` There were too few recent 1- and 2-star reviews to count complaints.` : ""}
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Side title="What people like" side={t.positive} tone="pro" />
        <Side title="What people complain about" side={t.negative} tone="con" />
      </div>
    </section>
  );
}
