// Voegt review-themes*.json (onderzoek per provider) samen tot data/review-themes.json.
// Gebruik: node scripts/merge-review-themes.mjs <map-met-review-themes*.json> data/review-themes.json
// Alleen kanten met >=10 gelezen reviews en thema's met >=3 vermeldingen; bron moet een Trustpilot-URL zijn.
import fs from "node:fs";
const [dir, out] = process.argv.slice(2);
const res = {};
for (const f of fs.readdirSync(dir).filter((f) => /^review-themes.*\.json$/.test(f)).sort()) {
  for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8")))) {
    const source = String(v.source || "").match(/https:\/\/www\.trustpilot\.com\/review\/[^\s)]+/)?.[0];
    if (!source) { console.log("skip (geen bron)", k); continue; }
    const side = (s) => (s?.read >= 10 ? { read: s.read, themes: (s.themes || []).filter((t) => t.count >= 3 && t.count <= s.read).sort((a, b) => b.count - a.count).slice(0, 5) } : null);
    const e = { source, seen: v.seen, rating: v.rating ?? null, review_count: v.review_count ?? null, positive: side(v.positive), negative: side(v.negative) };
    if (!e.positive?.themes.length && !e.negative?.themes.length) { console.log("skip (te weinig)", k, v.positive?.read, v.negative?.read); continue; }
    res[k] = e;
    console.log("ok", k, e.positive?.read ?? "-", e.negative?.read ?? "-");
  }
}
fs.writeFileSync(out, JSON.stringify(res, null, 2) + "\n");

// Trustpilot-cijfers in data/providers-facts.json verversen met de nieuwere meting (zelfde bron, één cijfer op de pagina).
const factsPath = out.replace(/review-themes\.json$/, "providers-facts.json");
const facts = JSON.parse(fs.readFileSync(factsPath, "utf8"));
for (const f of fs.readdirSync(dir).filter((f) => /^review-themes.*\.json$/.test(f))) {
  for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8")))) {
    const p = facts.providers[k];
    const source = String(v.source || "").match(/https:\/\/www\.trustpilot\.com\/review\/[^\s)]+/)?.[0];
    if (!p || !source || typeof v.rating !== "number" || !(v.review_count > 0)) continue;
    if (p.trustpilot?.seen && p.trustpilot.seen >= v.seen) continue;
    p.trustpilot = { value: { rating: v.rating, review_count: v.review_count, date: v.seen }, source, seen: v.seen, note: "Refreshed from the Trustpilot page when counting review themes." };
    console.log("facts trustpilot", k, v.rating, v.review_count);
  }
}
fs.writeFileSync(factsPath, JSON.stringify(facts, null, 2) + "\n");
