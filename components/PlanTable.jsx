import { money, gb, days, T } from "@/lib/i18n";
import { outbound, providerName } from "@/lib/providers";

export function planLabel(r, lang = "en") {
  const size = r.unlimited ? T[lang].unlimited : gb(r.dataGb, lang);
  return `${size}, ${days(r.days, lang)}`;
}

// Airalo noemt plannen "Operatornaam: 5 GB - 30 days". Alleen het deel voor de dubbele punt
// is informatie (de merknaam van het plan); de rest staat al in de kolommen.
function operatorOf(r) {
  if (!r.name || !r.name.includes(":")) return null;
  return r.name.split(":")[0].trim() || null;
}

// Onbeperkte dagbundels en snelheidslimieten: "Unlimited (1 GB/day, then 128 kbps)" -> "1 GB/day, then 128 kbps".
// Zonder deze regel leken een 500 MB/dag-bundel en een echt onbeperkt plan in de tabel identiek.
export function unlimitedTerms(r, lang = "en") {
  if (!r.unlimited) return null;
  const terms = /^Unlimited \((.+)\)$/.exec(r.name || "")?.[1] || null;
  if (!terms || lang !== "de") return terms;
  return terms
    .replace("/day", " pro Tag")
    .replace(", then reduced speed", ", danach gedrosselt")
    .replace(", then ", ", danach ")
    .replace(/^fair use (\d+(?:\.\d+)?) ?GB$/, "Fair Use $1 GB")
    .replace(/(\d)\.(\d)/g, "$1,$2");
}

// Eén markup voor mobiel en desktop. Vroeger stond elk plan twee keer in de HTML (kaarten voor
// mobiel + tabel voor desktop, één van beide verborgen met CSS): een landenpagina telde zo ruim
// 10.000 woorden aan dubbele rijen. Nu is het één tabel; onder `sm` wordt elke rij een kaart via
// CSS-grid (prijs rechtsboven, knop over de volle breedte).
function Rows({ rows, currency, mode, subid, startAt = 0, prev = null, lang = "en" }) {
  const t = T[lang];
  const unitLabel = mode === "unlimited" ? t.perDay : t.perGb;
  return rows.map((r, i) => {
    const link = outbound(r.provider, { url: r.sourceUrl, subid });
    // Vast: de laagste prijs per GB. Unlimited: de goedkoopste per reisduur (de tabel staat op duur).
    const before = i === 0 ? prev : rows[i - 1];
    const best = mode === "unlimited" ? !before || before.days !== r.days : startAt + i === 0;
    return (
      <tr
        key={`${r.provider}-${r.dataGb}-${r.days}-${r.price}-${i}`}
        className={`grid grid-cols-[1fr_auto] gap-x-3 py-3 sm:table-row sm:py-0 ${best ? "-mx-3 rounded-lg bg-teal-50 px-3 sm:mx-0 sm:rounded-none sm:px-0" : ""}`}
      >
        <td className="col-start-1 row-start-1 font-medium text-stone-900 sm:py-3 sm:pr-4">{providerName(r.provider)}</td>
        <td className="col-start-1 row-start-2 text-sm text-stone-700 sm:py-3 sm:pr-4">
          {r.unlimited ? t.unlimited : gb(r.dataGb, lang)}
          <span className="sm:hidden">, {days(r.days, lang)}</span>
          {operatorOf(r) ? <span className="block text-xs text-stone-600">{operatorOf(r)}</span> : null}
          {unlimitedTerms(r, lang) ? <span className="block text-xs text-stone-600">{unlimitedTerms(r, lang)}</span> : null}
        </td>
        <td className="hidden text-stone-700 tabular-nums sm:table-cell sm:py-3 sm:pr-4">{days(r.days, lang)}</td>
        <td className="col-start-2 row-start-1 text-right text-lg font-semibold text-stone-900 tabular-nums sm:py-3 sm:pr-4 sm:text-left sm:text-sm sm:font-normal">
          {money(r.price, currency, lang)}
        </td>
        <td className="col-start-2 row-start-2 text-right text-sm text-stone-900 tabular-nums sm:py-3 sm:pr-4 sm:text-left">
          {money(mode === "unlimited" ? r.perDay : r.perGb, currency, lang)}
          <span className="sm:hidden"> {unitLabel}</span>
        </td>
        {best || (mode === "unlimited" && r.fairUseCap) ? (
          <td className="col-span-2 row-start-3 mt-2 flex flex-wrap gap-2 sm:hidden">
            {best ? (
              <span className="rounded-full bg-teal-700 px-2 py-0.5 text-xs font-medium text-white">{mode === "unlimited" ? t.cheapest : t.lowest}</span>
            ) : null}
            {mode === "unlimited" && r.fairUseCap ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">{t.fairUseCap}</span>
            ) : null}
          </td>
        ) : null}
        <td className="col-span-2 row-start-4 mt-3 sm:mt-0 sm:py-3 sm:text-right">
          <span className="hidden sm:mr-3 sm:inline">
            {best ? (
              <span className="rounded-full bg-teal-700 px-2 py-0.5 text-xs font-medium text-white">{mode === "unlimited" ? t.cheapest : t.lowest}</span>
            ) : null}
            {mode === "unlimited" && r.fairUseCap ? (
              <span
                className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800"
                title={t.fairUseTitle}
              >
                {t.fairUseCap}
              </span>
            ) : null}
          </span>
          <a
            href={link.href}
            rel={link.rel}
            target="_blank"
            aria-label={t.buyAria(providerName(r.provider), planLabel(r, lang))}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-teal-700 px-3 text-sm font-medium text-white hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:w-auto"
          >
            {t.buyOn(providerName(r.provider))} &rarr;
          </a>
        </td>
      </tr>
    );
  });
}

export default function PlanTable({ rows, currency, mode = "fixed", subid, caption, initial = 10, lang = "en" }) {
  const t = T[lang];
  if (!rows.length) return <p className="text-sm text-stone-600">{t.noPlans}</p>;
  const head = rows.slice(0, initial);
  const rest = rows.slice(initial);
  const unitLabel = mode === "unlimited" ? t.pricePerDay : t.pricePerGb;
  // Alleen zeggen dat het affiliatelinks zijn als minstens één knop er echt een is.
  const anyAffiliate = rows.some((r) => outbound(r.provider, {}).affiliate);
  const tableClass = "block w-full text-sm sm:table sm:min-w-[40rem]";
  const bodyClass = "block divide-y divide-stone-100 sm:table-row-group";
  const Header = (
    <thead className="hidden sm:table-header-group">
      <tr className="border-b border-stone-200 text-left text-xs uppercase text-stone-500">
        <th scope="col" className="py-2 pr-4 font-medium">{t.colProvider}</th>
        <th scope="col" className="py-2 pr-4 font-medium">{t.colData}</th>
        <th scope="col" className="py-2 pr-4 font-medium">{t.colValidity}</th>
        <th scope="col" className="py-2 pr-4 font-medium">{t.colPrice}</th>
        <th scope="col" className="py-2 pr-4 font-medium">{unitLabel}</th>
        <th scope="col" className="py-2 text-right font-medium"><span className="sr-only">{t.colAction}</span></th>
      </tr>
    </thead>
  );
  return (
    <>
    <div
      role="region"
      aria-label={t.scrollable(caption)}
      tabIndex={0}
      className="relative overflow-x-auto rounded-xl border border-stone-200 bg-white px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:px-5"
    >
      <table className={tableClass}>
        <caption className="sr-only">{caption}</caption>
        {Header}
        <tbody className={bodyClass}>
          <Rows rows={head} currency={currency} mode={mode} subid={subid} lang={lang} />
        </tbody>
      </table>
      {rest.length ? (
        <details className="border-t border-stone-100 py-2">
          <summary className="cursor-pointer py-1 text-sm font-medium text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
            {t.showMore(rest.length)}
          </summary>
          <table className={`mt-2 ${tableClass}`}>
            <caption className="sr-only">{t.continued(caption)}</caption>
            {Header}
            <tbody className={bodyClass}>
              <Rows rows={rest} currency={currency} mode={mode} subid={subid} startAt={initial} prev={head[head.length - 1]} lang={lang} />
            </tbody>
          </table>
        </details>
      ) : null}
    </div>
    {mode === "unlimited" && rows.some((r) => r.fairUseCap) ? (
      <p className="mt-2 text-xs text-stone-600">
        {t.fairUseNote}
      </p>
    ) : null}
    {anyAffiliate ? <p className="mt-2 text-xs text-stone-600">{t.affiliateNote}</p> : null}
    </>
  );
}
