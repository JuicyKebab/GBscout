import { fullDate } from "@/lib/format";

// "Oldest price checked {date}" + "Data refreshes daily". fetchedAt is de oudste fetch van de
// getoonde providers, dus niet elke prijs is van vandaag. Zonder datum rendert er niets.
export default function Freshness({ fetchedAt, className = "" }) {
  const date = fullDate(fetchedAt);
  if (!date) return null;
  return (
    <p className={`text-sm text-stone-500 ${className}`}>
      Oldest price checked {date}. <span className="text-stone-600">Data refreshes daily.</span>
    </p>
  );
}
