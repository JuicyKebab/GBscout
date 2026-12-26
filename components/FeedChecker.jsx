"use client";

import { useState } from "react";
import { checkFeed, checkRow } from "@/lib/feed-format.mjs";
import { DESTINATIONS } from "@/lib/destinations";

const NAME = Object.fromEntries(DESTINATIONS.map((d) => [d.slug, d.name]));

// Controleert een geplakte feed in de browser met dezelfde regels als de echte feedlezer.
// Er wordt niets verstuurd: alles gebeurt lokaal.
function analyse(text, domain) {
  let json;
  try {
    json = JSON.parse(text);
  } catch (e) {
    return { fatal: [`Not valid JSON: ${e.message}`] };
  }
  const fatal = checkFeed(json);
  if (!Array.isArray(json?.plans)) return { fatal };
  const perDest = new Map();
  const reasons = new Map();
  let skipped = 0;
  json.plans.forEach((row, i) => {
    const r = checkRow(row, domain ? { domain } : {});
    if (r.plan) perDest.set(r.dest, (perDest.get(r.dest) || 0) + 1);
    else if (r.skip) skipped++;
    else {
      if (!reasons.has(r.reason)) reasons.set(r.reason, []);
      reasons.get(r.reason).push(i + 1);
    }
  });
  const accepted = [...perDest.values()].reduce((a, b) => a + b, 0);
  return { fatal, total: json.plans.length, accepted, skipped, perDest: [...perDest].sort((a, b) => b[1] - a[1]), reasons: [...reasons] };
}

function rowList(rows) {
  const shown = rows.slice(0, 8).join(", ");
  return rows.length > 8 ? `${shown} and ${rows.length - 8} more` : shown;
}

export default function FeedChecker() {
  const [text, setText] = useState("");
  const [domain, setDomain] = useState("");
  const [result, setResult] = useState(null);

  return (
    <div className="space-y-3">
      <label htmlFor="feed-input" className="block font-medium text-stone-900">Paste your feed JSON</label>
      <textarea
        id="feed-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={8}
        spellCheck={false}
        className="w-full font-mono text-sm"
        style={{ background: "var(--color-paper-2)", border: "1px solid var(--color-rule)", padding: "10px 12px", color: "inherit" }}
        placeholder='{ "currency": "USD", "plans": [ ... ] }'
      />
      <label htmlFor="feed-domain" className="block font-medium text-stone-900">Your domain (optional)</label>
      <input
        id="feed-domain"
        type="text"
        value={domain}
        onChange={(e) => setDomain(e.target.value.trim().replace(/^https?:\/\//, "").replace(/\/.*$/, ""))}
        spellCheck={false}
        autoComplete="off"
        className="w-full font-mono text-sm sm:w-80"
        style={{ background: "var(--color-paper-2)", border: "1px solid var(--color-rule)", padding: "8px 12px", color: "inherit" }}
        placeholder="example.com"
      />
      <p className="text-sm text-stone-600">With a domain, the checker also tests that every link points to it.</p>
      <button
        type="button"
        onClick={() => setResult(analyse(text, domain))}
        disabled={!text.trim()}
        className="px-4 py-2 font-medium"
        style={{ background: "var(--color-ink)", color: "var(--color-paper)", opacity: text.trim() ? 1 : 0.5 }}
      >
        Check feed
      </button>
      <p className="text-sm text-stone-600">Checked in your browser. Nothing is sent to GBScout.</p>

      {result ? (
        <div aria-live="polite" className="space-y-3 pt-2">
          {result.fatal.length ? (
            <div>
              <p className="font-semibold text-stone-900">The feed cannot be used yet:</p>
              <ul className="list-disc pl-5">{result.fatal.map((f) => <li key={f}>{f}</li>)}</ul>
            </div>
          ) : (
            <p className="font-semibold text-stone-900">The feed itself is valid.</p>
          )}
          {result.total != null ? (
            <>
              <p>
                {result.accepted} of {result.total} plans would be compared on GBScout.
                {result.skipped ? ` ${result.skipped} ${result.skipped === 1 ? "is" : "are"} valid but for destinations GBScout does not cover yet.` : ""}
              </p>
              {result.perDest.length ? (
                <p>
                  {result.perDest.map(([d, n]) => `${NAME[d] || d} ${n}`).join(", ")}.
                </p>
              ) : null}
              {result.reasons.length ? (
                <div>
                  <p className="font-semibold text-stone-900">Rows that would be left out</p>
                  <ul className="list-disc pl-5">
                    {result.reasons.map(([reason, rows]) => (
                      <li key={reason}>{reason} Rows: {rowList(rows)}.</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
