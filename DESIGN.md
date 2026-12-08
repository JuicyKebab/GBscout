---
name: GBScout
description: Rim (Hallmark theme): an instrument at night. Warm black paper, warm off-white ink, square hairline surfaces, one orange signal and a sky-blue second; every price, time and duration in mono.
source: app/_rim/tokens.css, app/_rim/site.css, app/_rim/home.css, app/layout.jsx
colors:
  paper: "oklch(9% 0.008 75)"
  paper-2: "oklch(12.5% 0.009 75)"
  paper-3: "oklch(6.5% 0.007 75)"
  ink: "oklch(94% 0.010 80)"
  ink-2: "oklch(84% 0.011 80)"
  muted: "oklch(68% 0.012 80)"
  muted-2: "oklch(50% 0.010 80)"
  rule: "oklch(25% 0.010 78)"
  rule-2: "oklch(16% 0.009 78)"
  accent: "oklch(72% 0.17 45)"
  accent-ink: "oklch(10% 0.02 45)"
  accent-2: "oklch(74% 0.12 250)"
  focus: "oklch(78% 0.15 45)"
  caution: "oklch(22% 0.045 75)"
  caution-ink: "oklch(86% 0.11 80)"
typography:
  display: "Instrument Sans 500, tracking -0.04em (hero) / -0.03em (sections), line-height 1.02 to 1.04"
  body: "Instrument Sans 400, 16px+, line-height 1.55"
  measure: "Geist Mono 400, tabular figures: prices, per-GB, times (always with UTC), dates, counts"
rounded:
  everything: "0"
spacing: "--space-3xs 2px, 2xs 4, xs 8, sm 12, md 16, lg 24, xl 40, 2xl 64, 3xl 96, 4xl 144"
container: "--container 1200px, --gutter 64px (24px under 60rem, 16px under 40rem)"
---

# Design System: GBScout (Rim)

## Overview

GBScout reads as a ground-station readout for travel data: what a gigabyte costs, on which network, for how many days, and exactly when we read it. The theme is **Rim** from the Hallmark skill (colourway `night`), applied to the whole site in December 2026.

- Warm black paper, warm off-white ink. Dark only; there is no light mode.
- Square edges and 1px hairlines do the dividing. No radius, no shadow, no glow, no gradient.
- One orange signal (the action and the current or best state) and one sky blue (a window, a second state, link hover). Nothing else is coloured.
- Every measurement is set in Geist Mono with tabular figures. A time always carries its zone (UTC).
- The audience is ordinary travellers: calm and legible first, contrast always passing.

## Where it lives

| File | Role |
| --- | --- |
| `app/_rim/tokens.css` | All tokens on `:root` (unlayered, so they beat Tailwind's `@layer theme`). Also remaps the Tailwind palette the pages use onto Rim, and themes the cookie banner (`#cc-main` variables). |
| `app/_rim/site.css` | Loaded in the root layout after `globals.css`. Element defaults in `@layer base`, small utility overrides in `@layer utilities`, the nav, footer, buttons, search field and page-wrapper alignment. |
| `app/_rim/home.css` | Homepage only (`.rm` wrapper): hero, the price-check console, the destination board, ranking rows, compare band. Its resets are scoped to `.rm`. |
| `app/layout.jsx` | Loads the faces with `next/font/google` (self-hosted at build time) as `--ff-sans` and `--ff-mono` on `<html>`. |
| `app/opengraph-image.js`, `app/icon.svg` | Share card and favicon in Rim colours (sRGB equivalents of the tokens). |
| `public/embed/*.html` | The partner widgets: a self-contained dark Rim card with the same colours as hex, system sans and system mono. |

Inner pages keep their Tailwind classes. `tokens.css` maps the old classes onto Rim, so `bg-white`, `text-stone-900`, `bg-teal-700` and the like render in the new design without page edits:

| Old class colour | Rim token |
| --- | --- |
| `white` (cards, tables) | `paper-2` |
| `stone-50` (page) | `paper` |
| `stone-100` (washes, dividers) | `rule-2` |
| `stone-200` (hairlines) | `rule` |
| `stone-300` to `stone-600` (field edges, secondary text) | `muted` |
| `stone-700` | `ink-2` |
| `stone-800`, `stone-900` | `ink` |
| `teal-700` (buy buttons, badges) | `accent` (text on it is `paper-2`, which passes) |
| `teal-800`, `text-teal-*` (links, figures) | `ink`, with an accent underline |
| `amber-100` / `amber-800` (fair-use badge) | `caution` / `caution-ink` |
| all `--radius-*`, `rounded-full` | `0` |
| `font-semibold` | 500 |

## Colour

OKLCH everywhere. The accent is a signal, not a fill: buy buttons, the "Lowest/Cheapest" badges, the focus ring, the chart pins, the best plan's edge. Sky blue (`accent-2`) marks a window (the reading window on the homepage chart), the cheapest dot in the price-spread chart and link hover underlines. Surfaces step by lightness only: `paper-2` lifts a card or well, `paper-3` sinks a band or an input.

Contrast: `ink` and `ink-2` on any paper are far above 7:1; `muted` (68% L) is the floor for readable text and for field edges (3:1 or better). `muted-2` is never used for text you must read.

## Type

- **Instrument Sans** (SIL Open Font License) for display, body and labels. Display weight 500 (never bold), tight tracking, `text-wrap: balance` on heads.
- **Geist Mono** (OFL) for measurements only: prices, per-GB figures, durations, dates, times with UTC, counts in readouts. Never for heads, labels or paragraphs.
- Labels, captions and table heads: the body face a step smaller, sentence case, untracked. No eyebrows, no tracked capitals.
- Weights in use: 400 and 500.

## Layout

- One container: `--container` 1200px with a 64px gutter, centred; gutters grow past that width.
- Inner pages keep their own wrappers (`mx-auto max-w-5xl px-4`, `max-w-3xl` for prose). `site.css` aligns them with the nav: wide pages take the container, reading pages keep their measure flush with the wordmark.
- Homepage: Settled hero (headline, line, search and disclosure beside the price-check console), then the board of popular destinations as a ruled table, the ranking rules as hairline rows, and the compare pairs on a sunk `paper-3` band.

## Components

- **Nav:** edge-aligned, the wordmark left and Destinations, Compare, Methodology right; 64px tall, a hairline under it.
- **Footer:** the wordmark large over four index columns that hold the site's real sitemap (disclosure, destinations, compare pairs, provider reviews, about links).
- **Buttons:** `.btn` is a square outlined secondary; `.btn--primary` is the square orange fill with `accent-ink` text, one per screen. Old `bg-teal-700` buy buttons render the same way through the remap. Minimum 44px tall.
- **Search (`DestinationSearch`):** square field on `paper` with a `muted` edge; suggestions on `paper-2`.
- **Price-check console (homepage):** a `paper-2` well with corner ticks; readouts (providers, destinations, last check in UTC) above a pass log that pins each provider's latest reading on a UTC day axis. Built only from `fetched_at` in `data/plans.json`.
- **Tables:** horizontal rules only, tabular figures, the naming column one step heavier; on phones the homepage board restacks rows as blocks.
- **Embed widgets:** a contained dark card with a 1px rule edge (reads as a card on light and dark host pages), the best result edged in orange, figures in system mono, the same behaviour, data and attribution as before.
- **Cookie banner and revisit button:** themed through the vanilla-cookieconsent variables; square.

## Motion

Steady and exact: colour and border changes over 220ms on an ease-out curve. Nothing pulses, loops or reveals. Everything collapses under `prefers-reduced-motion`.

## Copy rules

- No em dashes in anything a visitor reads (pages, metadata, JSON-LD, OG, `llms.txt`, widgets). Use a comma, colon, full stop or parentheses. En dashes stay in numeric ranges. `scripts/ingest.mjs` turns an em dash in a provider's plan or network name into a comma.
- No arrows glued to new link text, no middle-dot meta strings in new copy.
- Never an invented number, quote or logo: every figure comes from `data/*.json`.

## Fonts and licences (hard rule)

This repository is **public** and production is built from it by GitHub Actions (`.github/workflows/refresh.yml`). Therefore:

- **No Fontshare / ITF fonts in this repo** (Switzer, General Sans, Satoshi and others under the ITF Free Font License). The FFL forbids making the font files available through a public repository. Rim's original display face is Switzer; GBScout uses Instrument Sans instead.
- Web fonts come from `next/font/google` (downloaded at build time, served from gbscout.com, no runtime request to Google) and must be OFL or similarly open.
- The OG image reads the official static TTFs in `app/_rim/og/` (Instrument Sans, from github.com/Instrument/instrument-sans, unchanged), with `OFL-Instrument-Sans.txt` beside them. Never convert or subset a Fontshare file for any purpose.
- The embed widgets use the system sans and system mono stacks, so they load no font at all.
