// Regiobundels (nu alleen "balkans"): "Balkan" betekent bij elke aanbieder een andere landenlijst, en Kosovo
// ontbreekt vaak. Daarom bewaren we per aanbieder welke landen de bundel dekt (ISO2, item.countries).
// Een aanbieder kan bundels met verschillende dekking verkopen: we houden de dekking met de meeste plannen over,
// zodat de landenlijst voor elk getoond plan klopt.
export function sameCoverage(list) {
  const groups = new Map();
  for (const { plan, countries } of list) {
    if (!plan || !countries?.length) continue;
    const codes = [...new Set(countries.map((c) => c.toUpperCase()))].sort();
    const key = codes.join(",");
    if (!groups.has(key)) groups.set(key, { countries: codes, plans: [] });
    groups.get(key).plans.push({ ...plan, network: null }); // netwerken van tien landen door elkaar zeggen niets
  }
  return [...groups.values()].sort((a, b) => b.plans.length - a.plans.length || b.countries.length - a.countries.length)[0] || null;
}

const NAMES = new Map([["macedonia", "MK"], ["turkey", "TR"], ["türkiye", "TR"], ["bosnia and herzegovina", "BA"], ["kosovo", "XK"]]);
const dn = new Intl.DisplayNames("en", { type: "region" });
for (const c of ["AL", "AT", "BG", "GR", "HR", "HU", "IT", "MD", "ME", "MK", "RO", "RS", "SI"]) NAMES.set(dn.of(c).toLowerCase(), c);

/** "Albania, Bosnia and Herzegovina, Serbia" -> ["AL","BA","RS"]. Een onbekende naam is een fout: liever geen lijst dan een halve. */
export function codesFromNames(names) {
  return names.map((n) => {
    const c = NAMES.get(n.trim().toLowerCase());
    if (!c) throw new Error(`unknown country name in regional plan: "${n}"`);
    return c;
  });
}
