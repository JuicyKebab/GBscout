// Eén plan per aanbieder per variant: sommige aanbieders verkopen hetzelfde pakket via meerdere
// netwerken of leveranciers (eSIMMigo had 454 plannen voor Japan). Voor de bezoeker zijn die rijen
// gelijk (zelfde GB en dagen), dus we houden alleen de goedkoopste. Onbeperkte plannen verschillen
// wel op dagvolume en snelheid daarna (plan_name), dus die tellen mee in de sleutel.
export function dedupePlans(plans) {
  const best = new Map();
  for (const p of plans) {
    const key = p.unlimited ? `U|${p.validity_days}|${p.plan_name || ""}` : `F|${p.data_gb}|${p.validity_days}`;
    const cur = best.get(key);
    if (!cur || p.price < cur.price) best.set(key, p);
  }
  return [...best.values()];
}
