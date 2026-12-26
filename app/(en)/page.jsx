// Homepage in het Rim-thema (Hallmark). Stijl: app/_rim/home.css (alleen hier) en app/_rim/site.css (site-breed).
import Link from "next/link";
import DestinationSearch from "@/components/DestinationSearch";
import { DESTINATIONS } from "@/lib/destinations";
import { getPopular, getDatasetMeta, getOffers, validPairs } from "@/lib/data";
import { money, plural } from "@/lib/format";
import { pairSlug, providerName } from "@/lib/providers";
import { HOME_ALTERNATES } from "@/lib/de";
import "../_rim/home.css";

export const metadata = {
  alternates: { canonical: "/", languages: HOME_ALTERNATES },
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY = 86400000;
const pad = (n) => String(n).padStart(2, "0");
const utcDate = (d) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
const utcTime = (d) => `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;

// Laatste meting per provider (uit dezelfde gerangschikte rijen als de bestemmingspagina's), op een UTC-as
// van middernacht voor de oudste tot middernacht na de nieuwste. Niets verzonnen: alleen fetched_at.
function passLog(providers) {
  const latest = new Map();
  for (const d of DESTINATIONS) {
    for (const r of getOffers(d.slug).rows) {
      if (!r.fetchedAt || !providers.has(r.provider)) continue;
      if (!latest.has(r.provider) || r.fetchedAt > latest.get(r.provider)) latest.set(r.provider, r.fetchedAt);
    }
  }
  const passes = [...latest.entries()]
    .map(([provider, iso]) => ({ provider, at: new Date(iso) }))
    .filter((p) => !Number.isNaN(p.at.getTime()))
    .sort((a, b) => a.at - b.at);
  if (!passes.length) return null;
  const start = Math.floor(passes[0].at.getTime() / DAY) * DAY;
  const end = Math.floor(passes[passes.length - 1].at.getTime() / DAY) * DAY + DAY;
  const pos = (t) => `${(((t - start) / (end - start)) * 100).toFixed(2)}%`;
  const days = Math.round((end - start) / DAY);
  const ticks = Array.from({ length: days + 1 }, (_, i) => {
    const d = new Date(start + i * DAY);
    const label = String(d.getUTCDate());
    return { key: d.toISOString(), x: pos(d.getTime()), label, iso: d.toISOString().slice(0, 10) };
  });
  const first = new Date(start), lastDay = new Date(end - DAY);
  const span = first.getUTCMonth() === lastDay.getUTCMonth()
    ? `${MONTHS[first.getUTCMonth()]} ${first.getUTCFullYear()}`
    : `${MONTHS[first.getUTCMonth()]} to ${MONTHS[lastDay.getUTCMonth()]} ${lastDay.getUTCFullYear()}`;
  return {
    span,
    days,
    ticks,
    window: { from: pos(passes[0].at.getTime()), to: pos(passes[passes.length - 1].at.getTime()) },
    passes: passes.map((p) => ({ ...p, x: pos(p.at.getTime()) })),
    last: passes[passes.length - 1].at,
  };
}

export default function HomePage() {
  const popular = getPopular(12);
  const withData = DESTINATIONS.filter((d) => getOffers(d.slug).hasPage);
  const providers = new Set(withData.flatMap((d) => getOffers(d.slug).providers));
  const meta = getDatasetMeta();
  const pairs = validPairs();
  const searchList = DESTINATIONS.map((d) => ({ slug: d.slug, name: d.name, soon: !getOffers(d.slug).hasPage }));
  const log = passLog(providers);
  const generated = meta.generatedAt ? new Date(meta.generatedAt) : null;

  return (
    <div className="rm">
      <section className="rm-hero" aria-labelledby="rm-title">
        <div className="rm-container rm-hero-in">
          <div className="rm-hero-text">
            <h1 id="rm-title">
              Compare eSIM prices by cost per GB, <br className="rm-br" />and see exactly when we checked
            </h1>
            <p className="lead">
              Other sites list every provider and leave the math to you. GBScout ranks each plan by price per gigabyte
              (unlimited plans by price per day) and shows the date each price was checked, so you land on the few worth
              buying for your destination.
            </p>
            <div className="rm-search">
              <DestinationSearch destinations={searchList} />
            </div>
            <p className="rm-disclosure">
              We rank on price only and link you straight to the provider. We may earn a commission if you buy; it never
              changes the order.
            </p>
          </div>

          {withData.length ? (
            <figure className="rm-console well ticks" aria-labelledby="rm-console-cap">
              <dl className="rm-readouts">
                <div>
                  <dt>Providers</dt>
                  <dd className="measure">{providers.size}</dd>
                </div>
                <div>
                  <dt>Destinations</dt>
                  <dd className="measure">{withData.length}</dd>
                </div>
                {generated ? (
                  <div>
                    <dt>Prices checked</dt>
                    <dd className="measure">
                      <time dateTime={meta.generatedAt}>
                        {utcTime(generated)}<span className="unit">UTC</span>
                      </time>
                      <span className="rm-readout-date">{utcDate(generated)}</span>
                    </dd>
                  </div>
                ) : null}
              </dl>

              {log ? (
                <div className="rm-passes" style={{ "--days": log.days }}>
                  <ol className="rm-pass-rows">
                    {log.passes.map((p) => (
                      <li key={p.provider} className="rm-pass">
                        <span className="rm-pass-name">{providerName(p.provider)}</span>
                        <span className="rm-pass-track" aria-hidden="true">
                          <span className="rm-pin" style={{ "--x": p.x }} />
                        </span>
                        <time className="rm-pass-time measure" dateTime={p.at.toISOString()}>
                          {p.at.getUTCDate()} {MONTHS[p.at.getUTCMonth()]}, {utcTime(p.at)} UTC
                        </time>
                      </li>
                    ))}
                  </ol>
                  <div className="rm-axis" aria-hidden="true">
                    <span className="rm-axis-track">
                      <span className="rm-window" style={{ "--from": log.window.from, "--to": log.window.to }} />
                      {log.ticks.map((t) => (
                        <span key={t.key} className="rm-tick measure" style={{ "--x": t.x }}>{t.label}</span>
                      ))}
                    </span>
                  </div>
                </div>
              ) : null}
              <figcaption id="rm-console-cap">
                Latest price reading per provider, in UTC{log ? `, days of ${log.span}` : ""}. The blue band is the
                window between the oldest and newest reading.
              </figcaption>
            </figure>
          ) : null}
        </div>
      </section>

      <section id="destinations" aria-labelledby="popular" className="rm-board">
        <div className="rm-container">
          <h2 id="popular">Popular destinations</h2>
          <table className="rm-table">
            <thead>
              <tr>
                <th scope="col">Destination</th>
                <th scope="col" className="r">From, per GB</th>
                <th scope="col">Plan</th>
                <th scope="col">Network</th>
              </tr>
            </thead>
            <tbody>
              {popular.map((d) => (
                <tr key={d.slug}>
                  <th scope="row">
                    <Link href={`/esim/${d.slug}`}>eSIM for {d.name}</Link>
                  </th>
                  {d.from ? (
                    <>
                      <td className="r" data-label="From, per GB">
                        <span className="rm-price measure">{money(d.from.perGb, d.currency)}</span>
                        <span className="unit">/GB</span>
                      </td>
                      <td className="measure" data-label="Plan">
                        {d.from.dataGb} GB, {plural(d.from.days, "day")}
                      </td>
                      <td data-label="Network">{d.from.network || "Not listed"}</td>
                    </>
                  ) : (
                    <td colSpan={3} className="rm-soon">Prices coming soon</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="rm-board-foot">
            <Link href="/esim" className="btn btn--primary">All {withData.length} eSIM destinations</Link>
          </p>
        </div>
      </section>

      <section aria-labelledby="how" className="rm-how">
        <div className="rm-container">
          <h2 id="how">How the ranking works</h2>
          <dl className="rm-rows">
            <div>
              <dt>Price per GB</dt>
              <dd>
                Fixed-data plans are ranked by what each gigabyte costs, so a 20 GB plan and a 1 GB plan can be compared
                fairly.
              </dd>
            </div>
            <div>
              <dt>Unlimited plans, by trip length</dt>
              <dd>
                Unlimited plans have no GB to divide by, so you pick your number of days and see the cheapest plan for
                that length.
              </dd>
            </div>
            <div>
              <dt>Dated prices</dt>
              <dd>
                Every page shows when its oldest price was checked. Read the{" "}
                <Link href="/methodology">methodology</Link> for what the numbers do not tell you.
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {pairs.length ? (
        <section id="compare" aria-labelledby="providers" className="rm-compare">
          <div className="rm-container rm-compare-in">
            <div className="rm-compare-head">
              <h2 id="providers">Compare providers</h2>
            </div>
            <ul className="rm-pairs">
              {pairs.map((p) => (
                <li key={pairSlug(p)}>
                  <Link href={`/compare/${pairSlug(p)}`}>
                    {providerName(p[0])} vs {providerName(p[1])}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="rm-reviews">
              <h3>Provider reviews</h3>
              <ul>
                {[...providers].sort().map((p) => (
                  <li key={p}>
                    <Link href={`/providers/${p}`} className="btn">{providerName(p)} eSIM review</Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : null}

    </div>
  );
}
