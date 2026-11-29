# GBScout — free embeddable tool ideas

Pattern copied from AmIOwed's EU261 widget: single-job tool at `/embed/<tool>`, reuses existing data, bloggers embed it in their own guides → structural backlinks + affiliate clicks. Build as an iframe-able page with an attribution link back to gbscout.com.

---

## Tool 1 — "Cheapest eSIM for [country]" live widget  ⭐ build first

**What:** Visitor picks a country, widget shows the cheapest plan + cost/GB (or cost/day for unlimited) + the date the price was checked. A compact version of a destination page.

**Intent / keywords:** "cheapest esim for [country]", "best esim [country]", embedded inside third-party "eSIM for X" travel guides.

**Why it earns embeds:** Travel bloggers want a price table in their guide but don't want to maintain one. A live, dated widget they can drop in solves that. Every embed = a link. This is the most direct EU261-widget analogue.

**Reuses:** existing ranking logic + `data/plans.json`. Almost no new logic.

**MVP scope:**
- Country selector (the ~75 slugs already in data)
- Top 3 plans ranked by cost/GB, unlimited ranked by cost/day
- "Checked on {date}" line + "Compare all on GBScout" affiliate/brand link
- Responsive, no gating (pure SEO/affiliate)
- Skip: search, filters, accounts

**Build effort:** LOW (wrap existing data + ranking in `/embed/esim`).

---

## Tool 2 — "How much eSIM data do I need?" calculator

**What:** Input trip length + usage profile (maps, social, reels/video hours per day) → GB estimate → cheapest plan that covers it for the chosen country.

**Intent / keywords:** "how much esim data do i need", "esim data calculator", "is 30GB enough for [country]". This is the single most repeated question on r/eSIMs (see the Japan/China threads).

**Why it earns embeds:** Answers a universal pre-trip anxiety; bloggers and forums link/embed it as the definitive "work out your data" tool. Pairs naturally with Tool 1.

**Reuses:** a simple GB/hour table (maps ~0.5, social ~0.5, reels ~1-1.5, video ~2-3 GB/hr) + existing plan ranking.

**MVP scope:**
- Days input + 3-4 usage sliders/presets (light / normal / heavy / reels-addict)
- GB estimate + "recommended plan" for a selected country
- Link to full comparison
- Skip: per-app granularity, saving

**Build effort:** MEDIUM (estimate model is a small lookup table; ranking exists).

---

## Priority
1. Tool 1 (LOW build, highest backlink/maintenance ratio, direct EU261 clone)
2. Tool 2 (MEDIUM, captures the highest-volume question)

Both ungated. Revenue path: tool → full comparison → affiliate provider link.
