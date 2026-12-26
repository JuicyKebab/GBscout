// Euro-weergave voor de Duitse pagina's. Prijzen worden in USD opgehaald en gerangschikt; hier alleen
// omgerekend tegen de ECB-referentiekoers uit data/fx.json (scripts/fetch-fx.mjs). Volgorde verandert
// niet, want alle prijzen worden met dezelfde factor vermenigvuldigd.
import fs from "node:fs";
import path from "node:path";

let _fx;
export function getFx() {
  if (_fx === undefined) {
    try {
      _fx = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "fx.json"), "utf8"));
    } catch {
      _fx = null;
    }
  }
  return _fx;
}

/** Kopie van getOffers() met prijzen in EUR. Zonder koers: null (de pagina toont dan niets verzonnens). */
export function offersInEur(o) {
  const fx = getFx();
  if (!fx || o.currency !== "USD") return null;
  const k = 1 / fx.usd_per_eur;
  const map = new Map();
  const conv = (r) => {
    if (!r) return r;
    if (!map.has(r)) {
      map.set(r, {
        ...r,
        currency: "EUR",
        price: r.price * k,
        perGb: r.perGb == null ? null : r.perGb * k,
        perDay: r.perDay == null ? null : r.perDay * k,
      });
    }
    return map.get(r);
  };
  return {
    ...o,
    currency: "EUR",
    rows: o.rows.map(conv),
    fixed: o.fixed.map(conv),
    unlimited: o.unlimited.map(conv),
    verdicts: Object.fromEntries(Object.entries(o.verdicts).map(([key, r]) => [key, conv(r)])),
    fx,
  };
}
