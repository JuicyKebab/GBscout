---
name: GBScout
description: Utility-first eSIM price comparison; stone neutrals, one teal accent, tables over decoration.
colors:
  brand-teal: "#0f766e"
  teal-deep: "#115e59"
  teal-tint: "#f0fdfa"
  teal-border: "#99f6e4"
  paper: "#fafaf9"
  surface: "#ffffff"
  stone-wash: "#f5f5f4"
  hairline: "#e7e5e4"
  input-border: "#d6d3d1"
  ink: "#1c1917"
  ink-strong: "#292524"
  ink-body: "#44403c"
  ink-muted: "#57534e"
  ink-faint: "#78716c"
  caution-bg: "#fef3c7"
  caution-text: "#92400e"
typography:
  display:
    fontFamily: "system sans-serif stack (Tailwind font-sans)"
    fontSize: "2.25rem (3rem from 640px)"
    fontWeight: 600
    lineHeight: "Tailwind default for size"
  headline:
    fontFamily: "system sans-serif stack"
    fontSize: "1.5rem to 1.875rem"
    fontWeight: 600
  title:
    fontFamily: "system sans-serif stack"
    fontSize: "1.125rem"
    fontWeight: 600
  body:
    fontFamily: "system sans-serif stack"
    fontSize: "0.875rem to 1.125rem"
    fontWeight: 400
  label:
    fontFamily: "system sans-serif stack"
    fontSize: "0.75rem"
    fontWeight: 500
rounded:
  sm: "4px"
  lg: "8px"
  xl: "12px"
  pill: "9999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
  section: "56px"
components:
  button-buy:
    backgroundColor: "{colors.brand-teal}"
    textColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "0 12px"
    height: "44px"
  button-buy-hover:
    backgroundColor: "{colors.teal-deep}"
  badge-best:
    backgroundColor: "{colors.brand-teal}"
    textColor: "{colors.surface}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
  badge-caution:
    backgroundColor: "{colors.caution-bg}"
    textColor: "{colors.caution-text}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
  input-search:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "12px 16px"
  card-link:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    padding: "16px"
  table-wrap:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    padding: "8px 20px"
---

# Design System: GBScout

## Overview

**Creative North Star: "The Price Ledger"**

GBScout is a plain, document-like comparison tool. Warm stone greys carry the page, white surfaces hold the data, and a single teal does all signalling: the cheapest row, the buy action, links, focus. There is no custom typeface, no imagery, no gradients and almost no shadow. The page reads as a ledger: tables, short headings, and visible "checked on" dates.

Density is moderate. Content sits in a centered column (max 64rem for pages, 48rem for prose) with generous section gaps and compact table rows. Decoration is absent; hierarchy comes from weight (semibold vs. medium vs. regular) and a stepped stone text ramp.

**Key Characteristics:**
- Neutral stone page (paper) with white surfaces and 1px hairline borders
- One accent, teal, used for action, best-value highlight, links and focus
- System sans-serif only; hierarchy by size and weight
- Flat at rest; one soft shadow, only on the search dropdown
- 44px minimum tap targets on interactive controls

## Colors

A restrained neutral-plus-one-accent palette. Hex values are the Tailwind stone, teal and amber steps the code references; the single custom token is `--color-brand: #0f766e`.

### Primary
- **Ledger Teal** (#0f766e, teal-700 and `--color-brand`): buy buttons, "Lowest/Cheapest" badge, text links, focus outlines, hover border on destination cards, cookie-preferences pill.
- **Deep Teal** (#115e59, teal-800): button hover, in-body link text and disclosure summaries.

### Secondary
- **Best-Row Tint** (#f0fdfa, teal-50): background of the best-value table row. Teal-200 (#99f6e4) appears as a border on highlighted callouts.

### Tertiary
- **Caution Amber** (#fef3c7 on #92400e): only the "daily fair-use cap" badge on unlimited plans.

### Neutral
- **Paper** (#fafaf9, stone-50): page background.
- **Surface White** (#ffffff): header, tables, cards, input.
- **Stone Wash** (#f5f5f4, stone-100): row dividers and subtle panels.
- **Hairline** (#e7e5e4, stone-200): card, table and header borders. Input border is #d6d3d1 (stone-300).
- **Ink** (#1c1917, stone-900): headings, primary values. Body steps down through #292524 (800), #44403c (700), #57534e (600, secondary text and nav), #78716c (500, captions, placeholders, meta).

### Named Rules
**The One Voice Rule.** Teal is the only chromatic accent. Amber is reserved for a single caution badge. Do not introduce a second brand hue.

**The Best-Row Rule.** The cheapest option is marked by teal tint plus a teal pill, never by color alone.

## Typography

**Display / Body / Label Font:** the Tailwind system sans-serif stack (no webfont is loaded; `font-sans` on body, antialiased).

**Character:** neutral and utilitarian. Semibold headings, medium table headers and labels, regular body. Numbers use tabular figures in tables and prices.

### Hierarchy
- **Display** (600, 2.25rem, 3rem from 640px, balanced wrap): home H1 only.
- **Headline** (600, 1.5rem to 1.875rem): page and section H1/H2.
- **Title** (600, 1.125rem): site wordmark, card titles, lead paragraph size (lg).
- **Body** (400, 0.875rem to 1.125rem): prose capped at max-w-2xl/3xl; tables at 0.875rem.
- **Label** (500, 0.75rem): badges, captions, secondary line under a plan name.

### Named Rules
**The Tabular Rule.** Every price, per-GB figure and count uses `tabular-nums`.

## Layout

Single centered column: `max-w-5xl` page container with 16px side padding; reading text is capped at `max-w-3xl` (headings, long copy) or `max-w-2xl` (lead text). Vertical rhythm is section-based: about 56px between sections (`mt-14`), hero padding 56px mobile / 80px from 640px. Destination cards sit in a responsive grid of links. Tables set a min-width (20rem to 40rem) and scroll horizontally inside a bordered wrapper on small screens. Header is a single row: wordmark left, three-link nav right, wrapping on narrow widths. Responsive changes are few and use the `sm:` breakpoint (640px) almost exclusively.

## Elevation & Depth

Flat. Depth is conveyed by white surfaces on a stone-50 page with 1px hairline borders. The only shadows are a medium Tailwind shadow on the search-suggestion dropdown and a small shadow on the fixed cookie-preferences pill.

### Shadow Vocabulary
- **Dropdown** (`shadow-md`): search suggestions list.
- **Floating pill** (`box-shadow: 0 2px 8px rgba(0,0,0,0.18)`): cookie preferences button, fixed bottom-left, z-index 40.

### Named Rules
**The Flat-By-Default Rule.** Cards and tables never carry a shadow; hover changes the border color to teal, not elevation.

## Shapes

Soft but not playful. Containers (tables, cards, search input) use 12px radius (`rounded-xl`); buttons use 8px (`rounded-lg`); badges and the cookie pill are fully round. Borders are always 1px. No clipping, no decorative geometry.

## Components

### Buttons
- **Shape:** 8px radius, min height 44px, 12px horizontal padding.
- **Primary (Buy):** teal-700 fill, white text, 14px medium, label "Buy on [Provider] arrow". Opens the provider in a new tab with a descriptive aria-label.
- **Hover / Focus:** fill to teal-800; focus-visible is a 2px teal-700 outline with 2px offset (used on all links and controls).
- **Secondary:** none; secondary actions are underlined teal text links (`font-medium`, underline offset 2px).

### Chips / Badges
- **Best:** full-round teal-700 pill, white 12px medium text ("Lowest", "Cheapest").
- **Caution:** full-round amber-100 pill with amber-800 text ("daily fair-use cap").

### Cards / Containers
- **Corner Style:** 12px.
- **Background:** white on the stone-50 page, 1px stone-200 border.
- **Shadow Strategy:** none; hover swaps the border to teal-700.
- **Internal Padding:** 16px for link cards; 20px horizontal and 8px vertical for table wrappers.

### Inputs / Fields
- **Style:** white fill, 1px stone-300 border, 12px radius, 16px/12px padding, 16px text, stone-500 placeholder. Max width 36rem.
- **Focus:** 2px teal-700 outline, 2px offset.

### Tables (signature)
The core component. Bordered white wrapper, 14px text, medium-weight column headers in stone-600, rows separated by stone-100 dividers with 12px vertical padding, numeric columns tabular. Best row has teal-50 background. Extra rows are folded into a `details` disclosure with a teal-800 medium summary.

### Navigation
Header: white, bottom hairline border, wordmark in 18px semibold ink, nav links 14px stone-600 turning stone-900 on hover, each at least 44px tall. A skip-to-content link appears on focus.

## Do's and Don'ts

### Do:
- **Do** keep teal (#0f766e) as the only accent and use it for action, best value, links and focus.
- **Do** put data in bordered white tables or cards on the stone-50 page.
- **Do** use `tabular-nums` for every price and count.
- **Do** keep tap targets at least 44px and keep the 2px teal focus outline.
- **Do** show freshness (checked dates) near prices; it is part of the product's visual voice.

### Don't:
- **Don't** add shadows to cards or tables; flat with hairline borders is the system.
- **Don't** add a webfont, imagery, gradients or illustration; none exist in the shipped design.
- **Don't** use amber or any second hue for anything beyond the fair-use caution badge.
- **Don't** rely on color alone to mark the best option; keep the text pill.
