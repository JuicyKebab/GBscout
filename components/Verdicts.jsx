import { money, T } from "@/lib/i18n";
import { providerName } from "@/lib/providers";
import { planLabel, unlimitedTerms } from "./PlanTable";

function Card({ title, row, currency, line, note, lang }) {
  if (!row) return null;
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5">
      <p className="text-xs font-medium uppercase text-stone-500">{title}</p>
      <p className="mt-2 text-lg font-semibold text-stone-900">{providerName(row.provider)}</p>
      <p className="text-sm text-stone-700">{planLabel(row, lang)}</p>
      {unlimitedTerms(row, lang) ? <p className="text-xs text-stone-600">{unlimitedTerms(row, lang)}</p> : null}
      <p className="mt-3 text-2xl font-semibold text-teal-800 tabular-nums">{money(row.price, currency, lang)}</p>
      <p className="mt-1 text-sm text-stone-600 tabular-nums">{line(row)}</p>
      {note ? <p className="mt-2 text-xs text-stone-600">{note}</p> : null}
    </div>
  );
}

export default function Verdicts({ offers, lang = "en" }) {
  const t = T[lang];
  const { verdicts, currency } = offers;
  if (!verdicts.lowestPerGb && !verdicts.cheapest5gb && !verdicts.cheapestUnlimited) return null;
  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-3">
      <Card
        lang={lang}
        title={t.vLowest}
        row={verdicts.lowestPerGb}
        currency={currency}
        line={(r) => `${money(r.perGb, currency, lang)} ${t.perGb}`}
        note={t.vLowestNote}
      />
      <Card
        lang={lang}
        title={t.v5}
        row={verdicts.cheapest5gb}
        currency={currency}
        line={(r) => `${money(r.perGb, currency, lang)} ${t.perGb}`}
        note={t.v5Note}
      />
      <Card
        lang={lang}
        title={t.vUnl}
        row={verdicts.cheapestUnlimited}
        currency={currency}
        line={(r) => `${money(r.perDay, currency, lang)} ${t.perDay}`}
        note={t.vUnlNote}
      />
    </div>
  );
}
