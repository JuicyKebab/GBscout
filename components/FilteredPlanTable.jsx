"use client";

import { useId, useState } from "react";
import PlanTable from "@/components/PlanTable";

const GB_OPTIONS = [1, 3, 5, 10, 20];
const DAY_OPTIONS = [7, 14, 30];

const selectClass =
  "mt-1 block min-h-11 rounded-lg border border-stone-400 bg-white px-3 text-sm text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700";

// Filtert de lijst op minimale data en minimale looptijd. De volgorde blijft strikt prijs per GB
// (de rijen komen al gesorteerd binnen). Standaard: alles, zoals voorheen.
export default function FilteredPlanTable({ rows, currency, subid, caption }) {
  const id = useId();
  const [minGb, setMinGb] = useState(0);
  const [minDays, setMinDays] = useState(0);
  const filtered = rows.filter((r) => (r.dataGb ?? 0) >= minGb && r.days >= minDays);
  const active = minGb > 0 || minDays > 0;

  return (
    <div>
      <form className="mb-4 flex flex-wrap items-end gap-4" onSubmit={(e) => e.preventDefault()}>
        <div>
          <label htmlFor={`${id}-gb`} className="block text-sm font-medium text-stone-800">Data needed</label>
          <select id={`${id}-gb`} className={selectClass} value={minGb} onChange={(e) => setMinGb(Number(e.target.value))}>
            <option value={0}>Any amount</option>
            {GB_OPTIONS.map((g) => (
              <option key={g} value={g}>{g} GB or more</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-days`} className="block text-sm font-medium text-stone-800">Trip length</label>
          <select id={`${id}-days`} className={selectClass} value={minDays} onChange={(e) => setMinDays(Number(e.target.value))}>
            <option value={0}>Any length</option>
            {DAY_OPTIONS.map((d) => (
              <option key={d} value={d}>{d} days or more</option>
            ))}
          </select>
        </div>
        {active ? (
          <button
            type="button"
            onClick={() => {
              setMinGb(0);
              setMinDays(0);
            }}
            className="min-h-11 rounded-lg px-3 text-sm font-medium text-teal-800 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            Clear filters
          </button>
        ) : null}
      </form>
      <p role="status" aria-live="polite" className="mb-3 text-sm text-stone-700">
        Showing {filtered.length} of {rows.length} plans.
        {active
          ? " Filters only narrow the list; plans stay ordered by price per GB. The highlighted row is the lowest price per GB among the plans shown, not necessarily on the whole page."
          : ""}
      </p>
      {filtered.length ? (
        <PlanTable rows={filtered} currency={currency} mode="fixed" subid={subid} caption={caption} />
      ) : (
        <p className="rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-700">
          No plans match these filters. Try a lower data amount or a shorter trip length.
        </p>
      )}
    </div>
  );
}
