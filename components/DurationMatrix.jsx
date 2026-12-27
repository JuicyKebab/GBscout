import { money, days, gb } from "@/lib/i18n";
import { outbound, providerName } from "@/lib/providers";
import { planLabel } from "@/components/PlanTable";

// Duitse tabel "goedkoopste tarief per reisduur": rijen 7/10/14/30 dagen, kolommen datahoeveelheid.
// Elke cel is het goedkoopste plan dat de hele reis dekt, dus soms een plan met langere looptijd.
function Cell({ r, subid }) {
  if (!r) return <td className="px-3 py-3 text-stone-400">kein Tarif</td>;
  const out = outbound(r.provider, { url: r.sourceUrl, subid });
  return (
    <td className="px-3 py-3 align-top">
      <span className="block font-semibold tabular-nums text-stone-900">{money(r.price, "EUR", "de")}</span>
      <a href={out.href} rel={out.rel} target="_blank" className="block text-sm text-teal-800 underline underline-offset-2 hover:text-teal-950">
        {providerName(r.provider)}
      </a>
      <span className="block text-xs text-stone-500">{planLabel(r, "de")}</span>
      {r.next ? (
        <span className="mt-1 block text-xs text-stone-500">
          danach {providerName(r.next.provider)}: {money(r.next.price, "EUR", "de")}
        </span>
      ) : null}
    </td>
  );
}

export default function DurationMatrix({ matrix, sizes = [3, 10, 20], subid, caption }) {
  const hasUnlimited = matrix.some((m) => m.unlimited);
  return (
    <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
      <table className="w-full min-w-[34rem] text-left">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-stone-200 bg-stone-50 text-sm text-stone-700">
          <tr>
            <th scope="col" className="px-3 py-2 font-semibold">Reisedauer</th>
            {sizes.map((s) => (
              <th key={s} scope="col" className="px-3 py-2 font-semibold">ab {gb(s, "de")}</th>
            ))}
            {hasUnlimited ? <th scope="col" className="px-3 py-2 font-semibold">Unbegrenzt</th> : null}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-200">
          {matrix.map((m) => (
            <tr key={m.days}>
              <th scope="row" className="px-3 py-3 align-top font-semibold text-stone-900">{days(m.days, "de")}</th>
              {m.fixed.map((r, i) => (
                <Cell key={sizes[i]} r={r} subid={subid} />
              ))}
              {hasUnlimited ? <Cell r={m.unlimited} subid={subid} /> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
