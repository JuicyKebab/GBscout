import { fullDate } from "@/lib/format";

// "Prices checked {date}" + een vaste regel "Prices verified daily" (data wordt dagelijks
// ververst). Toont alleen een echte datum uit de data; zonder datum rendert er niets.
export default function Freshness({ fetchedAt, className = "" }) {
  const date = fullDate(fetchedAt);
  if (!date) return null;
  return (
    <p className={`text-sm text-stone-500 ${className}`}>
      Prices checked {date}. <span className="text-stone-600">Prices verified daily.</span>
    </p>
  );
}
