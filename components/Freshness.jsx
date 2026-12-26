import { fullDate, T } from "@/lib/i18n";

// "Oldest price checked {date}" + "Data refreshes daily". fetchedAt is de oudste fetch van de
// getoonde providers, dus niet elke prijs is van vandaag. Zonder datum rendert er niets.
export default function Freshness({ fetchedAt, className = "", lang = "en" }) {
  const t = T[lang];
  const date = fullDate(fetchedAt, lang);
  if (!date) return null;
  return (
    <p className={`text-sm text-stone-500 ${className}`}>
      {t.freshness(date)} <span className="text-stone-600">{t.refreshes}</span>
    </p>
  );
}
