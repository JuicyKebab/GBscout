// Standaard-roamingtarieven zitten NIET in data/plans.json en zijn NIET van ons. We verzinnen
// geen per-land-roamingprijs. De cijfers hieronder zijn ECHTE, gepubliceerde "day pass"-roaming-
// tarieven van grote carriers, opgehaald op 30 november 2026 van hun eigen support-pagina's. Ze
// dienen uitsluitend als geciteerde, duidelijk gelabelde illustratie ("typical standard roaming"),
// nooit als onze eigen meetdata. Wie een prijs wil verifieren, volgt de bron-URL.
//
// Honesty note: pay-as-you-go/out-of-bundle roaming varies wildly by carrier, country and plan,
// so we do NOT show a per-country roaming price. Instead we cite the flat daily roaming pass that
// the two largest US carriers publish -- both land on the same $12/day -- as a transparent,
// sourced reference point for "what standard roaming costs" next to a real eSIM price.

export const ROAMING_FETCHED = "2026-11-30";
export const ROAMING_CURRENCY = "USD";

// Beide grote carriers publiceren $12/dag; dat is onze geciteerde referentie-dagprijs.
export const ROAMING_PER_DAY = 12;

export const ROAMING_SOURCES = [
  {
    carrier: "Verizon",
    plan: "TravelPass",
    perDay: 12,
    currency: "USD",
    note:
      "$12/day in 210+ countries and destinations ($6/day in Canada & Mexico). Unlimited talk, text and data, with 5 GB at high speed per day then 3G.",
    url: "https://www.verizon.com/support/international-travel-faqs/",
  },
  {
    carrier: "AT&T",
    plan: "International Day Pass",
    perDay: 12,
    currency: "USD",
    note:
      "$12/day on land in 210+ destinations, charged only on days you use your phone and capped at 10 daily fees ($120) per line each bill period.",
    url: "https://www.att.com/support/article/wireless/KM1175103/",
  },
];

// AT&T plafonneert op 10 dagen; Verizon TravelPass niet. Boven 10 dagen lopen carriers dus uiteen.
export const ROAMING_CAP_DAYS = 10;

/**
 * Illustratieve kost van standaard-roaming over `days` dagen tegen de geciteerde dagprijs. Dit is
 * GEEN meting uit onze dataset -- het is rekenwerk op een geciteerd carrier-tarief, zo te labelen.
 */
export function roamingCost(days, perDay = ROAMING_PER_DAY) {
  const d = Math.max(1, Math.round(Number(days) || 0));
  return { days: d, perDay, total: d * perDay, capped: d > ROAMING_CAP_DAYS };
}
