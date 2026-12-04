import { money } from "@/lib/format";
import { ROAMING_PER_DAY, ROAMING_CURRENCY, ROAMING_SOURCES, ROAMING_CAP_DAYS, roamingCost } from "@/lib/roaming";

// Bill-shock-blok: zet een ECHTE eSIM-prijs uit onze data naast een GECITEERD standaard-
// roamingtarief. De roaming-kant is nooit onze meting -- het is een carrier-day-pass ($12/dag,
// bron Verizon/AT&T) maal het aantal dagen, duidelijk als "typical standard roaming" gelabeld.
// Zonder eSIM-rij toont het blok alleen de kwalitatieve boodschap; nooit een verzonnen getal.
export default function RoamingCompare({ esim = null, days = 7, destinationName = null, className = "" }) {
  const tripDays = esim?.days || days;
  const roam = roamingCost(tripDays);
  const roamCur = ROAMING_CURRENCY;
  // AT&T stops charging after ROAMING_CAP_DAYS daily fees; Verizon does not. Past the cap the honest
  // figure is a range, and both ends assume a day pass is bought on every day of the trip.
  const low = roam.capped ? ROAMING_CAP_DAYS * ROAMING_PER_DAY : roam.total;
  const range = roam.capped
    ? `${money(low, roamCur)} to ${money(roam.total, roamCur)}`
    : money(roam.total, roamCur);
  const where = destinationName ? ` in ${destinationName}` : "";

  return (
    <div className={`rounded-xl border border-stone-200 bg-stone-50 p-5 ${className}`}>
      <p className="text-xs font-medium uppercase tracking-wide text-stone-500">
        Standard roaming vs an eSIM
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-stone-200 bg-white p-4">
          <p className="text-sm font-semibold text-stone-900">
            Your carrier&apos;s roaming pass
          </p>
          <p className="mt-2 text-2xl font-semibold text-stone-700 tabular-nums">
            ~{range}
          </p>
          <p className="mt-1 text-sm text-stone-600">
            If you use your phone abroad on all {roam.days} {roam.days === 1 ? "day" : "days"}, at {money(ROAMING_PER_DAY, roamCur)}/day
          </p>
          <p className="mt-2 text-xs text-stone-600 text-pretty">
            Typical standard roaming, cited from{" "}
            {ROAMING_SOURCES.map((s, i) => (
              <span key={s.carrier}>
                {i > 0 ? " and " : ""}
                <a href={s.url} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-stone-900">
                  {s.carrier} {s.plan}
                </a>
              </span>
            ))}{" "}
            — both {money(ROAMING_PER_DAY, roamCur)}/day. Not our data; day passes vary by carrier. You are
            charged only on days you use the phone, and a pass includes data for that day (Verizon: 5 GB at
            full speed), so it is not the same product as a fixed-data eSIM.
            {roam.capped ? ` AT&T caps at ${ROAMING_CAP_DAYS} daily fees, Verizon does not, hence the range.` : ""}
          </p>
        </div>

        {esim ? (
          <div className="rounded-lg border border-teal-200 bg-white p-4">
            <p className="text-sm font-semibold text-stone-900">This eSIM{where}</p>
            <p className="mt-2 text-2xl font-semibold text-teal-800 tabular-nums">
              {money(esim.price, esim.currency)}
            </p>
            <p className="mt-1 text-sm text-stone-600">
              {esim.provider ? `${esim.provider} · ` : ""}
              {esim.label}
            </p>
            <p className="mt-2 text-xs text-stone-600 text-pretty">
              Real plan price from our comparison, for the whole trip — not per day.
              {esim.perGb ? ` That is ${money(esim.perGb, esim.currency)} per GB.` : ""}
            </p>
          </div>
        ) : (
          <div className="rounded-lg border border-teal-200 bg-white p-4">
            <p className="text-sm font-semibold text-stone-900">A travel eSIM</p>
            <p className="mt-2 text-sm text-stone-700 text-pretty">
              A travel eSIM is a one-off plan for your trip, priced for the whole trip rather than per
              day. Across the destinations we track, a week of data is usually a single-digit to low
              double-digit figure — far below a stack of daily roaming fees.
            </p>
          </div>
        )}
      </div>
      {esim ? (
        <p className="mt-3 text-sm text-pretty text-stone-700">
          {roam.total > esim.price ? (
            <>
              Used every day, standard roaming would come to <strong>~{range}</strong>, against{" "}
              <strong>{money(esim.price, esim.currency)}</strong> for this eSIM. The roaming figure is
              illustrative and cited; the eSIM figure is a real plan price. Roaming costs less if you only
              need your phone on a few days.
            </>
          ) : (
            <>
              Compare the cited <strong>{money(roam.total, roamCur)}</strong> roaming day-pass total
              with the real eSIM price above before you travel.
            </>
          )}
        </p>
      ) : null}
    </div>
  );
}
