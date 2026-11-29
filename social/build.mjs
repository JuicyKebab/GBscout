// Generates all 30 GBScout Instagram posts (static + carousels) as PNGs + captions.
// Real, stable facts only (5 verified providers, founded/HQ/parent, 77 destinations,
// cost-per-GB method). No volatile prices in images. No invented figures.
import { writeFileSync, mkdirSync, rmSync } from "node:fs";

const URL = "gbscout.com";
// light theme, teal brand
const BG = "#f2f8f7", INK = "#0f172a", SUB = "#475569", LINE = "#d6e4e2";
const TEAL = "#0f766e", TEAL_D = "#115e59", AMBER = "#b45309";

const posts = [];
const P = (n, folder, title, caption, slides) => posts.push({ n, folder, title, caption, slides });
const CTA = (path = "") => ({ t: "cta", path });

P(1, "01-prices-no-sense", "Why eSIM prices make no sense",
`Two plans, same data, same country, wildly different price. The trick is to stop comparing the sticker price and start comparing the cost per GB.\n\nSwipe. Compare before you fly, link in bio.\n\nWe compare, we don't sell · #ad`,
[
  { t: "cover", kicker: "THE ONE NUMBER", h: "Why eSIM prices make *no sense*", sub: "Same data, same country, very different price. Here's the fix." },
  { t: "point", no: "", term: "The sticker price lies", body: "A '3 GB for $9' and a '5 GB for $12' aren't comparable at a glance. Different data, different validity, different value.", ex: "" },
  { t: "point", no: "", term: "Cost per GB cuts through it", body: "Divide price by data and suddenly every plan is on the same scale. The cheapest sticker is often not the cheapest data.", ex: "Unlimited? Rank by cost per day instead." },
  CTA(""),
]);

P(2, "02-how-it-works", "How GBScout works",
`No login, no eSIM to buy from us, no provider paying to sit at the top. Just prices, ranked by cost per GB, with the date we checked them.\n\nWe only earn if you buy through a provider link. Link in bio.\n\nWe compare, we don't sell · #ad`,
[
  { t: "cover", kicker: "THE HONEST VERSION", h: "How GBScout *works*", sub: "What we do, and what we don't." },
  { t: "point", no: "01", term: "We rank on price only", body: "Every plan sorted by cost per GB. No provider can pay to rank higher, because ranking ignores commission.", ex: "" },
  { t: "point", no: "02", term: "We show our work", body: "Every price carries the date it was checked. A methodology page explains exactly how we rank.", ex: "" },
  { t: "point", no: "03", term: "You buy from the provider", body: "We hand off via an affiliate link. We don't sell eSIMs or take payment. We earn a commission, you don't pay more.", ex: "" },
  CTA(""),
]);

P(3, "03-cost-per-gb", "The number that matters: cost per GB",
`Forget the headline price. Divide what you pay by the data you get, and every plan lines up on one honest scale.\n\nThat's all we rank on. Methodology in bio.\n\nWe compare, we don't sell`,
[{ t: "statement", lead: "The metric", big: "Compare *cost per GB*, not the sticker price.", body: "Plans differ in data, validity and extras, so the headline number tells you little. Price ÷ GB puts them all on the same footing. For unlimited plans, cost per day does the same job.", note: "It's the only thing GBScout ranks on.", path: "methodology" }]);

P(4, "04-phone-compatible", "Will an eSIM work on my phone?",
`Two things decide it: your phone has to support eSIM, and it has to be carrier-unlocked. Most phones from the last few years do.\n\nCheck yours before you buy. Guide in bio.\n\nWe compare, we don't sell`,
[{ t: "statement", lead: "Before anything else", big: "You need an *eSIM-capable, unlocked* phone.", body: "Most iPhones from the XS on, and recent Pixel, Galaxy and other flagships, support eSIM. If your phone is locked to a carrier, an eSIM usually won't activate. Check both first.", note: "", path: "" }]);

P(5, "05-setup-4-steps", "Set up an eSIM in 4 steps",
`It's a QR code and a few taps, not a SIM-swap in an airport toilet. Do it before you fly, on your home wifi.\n\nSwipe for the steps. Compare first, link in bio.\n\nWe compare, we don't sell · #ad`,
[
  { t: "cover", kicker: "NO SIM SWAP", h: "Set up an eSIM in *4 steps*", sub: "A QR code and a few taps. Do it before you fly." },
  { t: "point", no: "01", term: "Buy before you travel", body: "On home wifi, pick your plan and buy. You'll get a QR code or an activation code.", ex: "" },
  { t: "point", no: "02", term: "Scan to install", body: "Settings → add eSIM / mobile plan → scan the code. The profile installs in seconds.", ex: "" },
  { t: "point", no: "03", term: "Label and set data", body: "Name it (e.g. 'Japan trip'), and choose it for data. Keep your home SIM for calls if you like.", ex: "" },
  { t: "point", no: "04", term: "Turn on data roaming for it", body: "Switch on roaming for the travel eSIM only. It connects when you land.", ex: "" },
  CTA(""),
]);

P(6, "06-fixed-vs-unlimited", "Fixed data vs unlimited: which to pick",
`Unlimited sounds safer, but for a short trip a fixed GB plan is often cheaper and plenty. It depends on how heavy a user you are.\n\nSwipe. Compare both, link in bio.\n\nWe compare, we don't sell · #ad`,
[
  { t: "cover", kicker: "WHICH PLAN", h: "Fixed data vs *unlimited*", sub: "Unlimited feels safer. It isn't always cheaper." },
  { t: "twocol", label: "Fixed GB wins when", items: ["Short trip", "Mostly maps + messaging", "You use wifi a lot", "You want the lowest cost per GB"], label2: "Unlimited wins when", items2: ["Longer trip", "Heavy streaming / hotspot", "You don't want to track usage", "Fair-use cap is generous"] },
  { t: "point", no: "", term: "How to compare them fairly", body: "Rank fixed plans by cost per GB, unlimited by cost per day. Then see which total is lower for your trip length.", ex: "" },
  CTA("methodology"),
]);

P(7, "07-price-spread", "Same GB, very different price",
`For the exact same country and data amount, provider prices can sit surprisingly far apart. Picking blind means overpaying by default.\n\nWe track the spread. See it in bio.\n\nWe compare, we don't sell`,
[{ t: "statement", lead: "Why comparing pays off", big: "Same country, same GB, prices *spread wide*.", body: "Providers price the identical plan very differently. Without comparing, you're as likely to land on the dear one as the cheap one. We line them up by cost per GB so the gap is obvious.", note: "See the live spread on our price-spread page.", path: "esim-price-spread" }]);

P(8, "08-5-providers", "The 5 providers we actually verified",
`Not a 220-brand directory. Five providers we've checked, so the comparison stays honest and current.\n\nSwipe to meet them. Full pages in bio.\n\nWe compare, we don't sell · #ad`,
[
  { t: "cover", kicker: "CURATED, NOT CRAMMED", h: "The 5 providers we *verified*", sub: "A curated set we keep current, not a brand dump." },
  { t: "providers", rows: [
    ["Airalo", "2019 · Singapore", "Biggest catalogue, broad coverage"],
    ["Holafly", "2017 · Ireland", "Known for unlimited-data plans"],
    ["Saily", "2023 · Lithuania", "By Nord Security (NordVPN)"],
    ["Ubigi", "2017 · France", "By Transatel, part of NTT Group"],
    ["Yesim", "2019 · Switzerland", "App-first, flexible options"],
  ] },
  CTA("providers"),
]);

P(9, "09-rank-on-price", "Why we only rank on price",
`A comparison site that ranks by who pays the biggest commission isn't a comparison, it's an ad. Ours ignores commission entirely.\n\nHow we rank, in bio.\n\nWe compare, we don't sell`,
[{ t: "statement", lead: "No pay-to-rank", big: "The provider paying us most can't rank *higher*.", body: "Ranking uses cost per GB and nothing else. Our commission plays no part in the order. That's the only way a price comparison stays worth reading.", note: "", path: "methodology" }]);

P(10, "10-how-much-data", "How much data do you actually need abroad?",
`Most travellers overbuy. Maps and messaging sip data; video and hotspot gulp it. Match the plan to what you'll actually do.\n\nSwipe for rough guides. Compare in bio.\n\nWe compare, we don't sell`,
[
  { t: "cover", kicker: "DON'T OVERBUY", h: "How much data do you *need*?", sub: "Rough per-hour guides. Varies by app and quality." },
  { t: "usage", label: "Rough data use per hour (estimate)", rows: [
    ["Maps + navigation", "low"],
    ["Messaging + email", "low"],
    ["Social scrolling", "medium"],
    ["Music streaming", "medium"],
    ["Video streaming", "high"],
    ["Phone as a hotspot", "high"],
  ], note: "Rough guide only, real use varies by app and quality setting." },
  CTA(""),
]);

P(11, "11-esim-vs-sim-vs-roaming", "eSIM vs physical SIM vs roaming",
`Three ways to get data abroad, three very different costs and hassles. For most short trips, a travel eSIM is the sweet spot.\n\nSwipe. Compare eSIMs in bio.\n\nWe compare, we don't sell · #ad`,
[
  { t: "cover", kicker: "THREE OPTIONS", h: "eSIM vs SIM vs *roaming*", sub: "Same goal, very different cost and faff." },
  { t: "table", head: ["Option", "Setup", "Cost"], rows: [
    ["Travel eSIM", "Before you fly, no shop", "Low, you compare"],
    ["Local SIM", "Queue on arrival", "Low but a hassle"],
    ["Home roaming", "Nothing to do", "Often the priciest"],
  ] },
  { t: "point", no: "", term: "Why eSIM usually wins short trips", body: "No airport queue, no swapping out your home SIM, and you can price it up before you go.", ex: "" },
  CTA(""),
]);

P(12, "12-regional-vs-local", "Regional vs local eSIM: when each wins",
`Visiting one country? A local plan is usually cheapest per GB. Hopping several? A regional plan can beat buying one each.\n\nCompare both in bio.\n\nWe compare, we don't sell`,
[{ t: "twocol", lead: "Pick by your itinerary", label: "Local eSIM", items: ["One country", "Lowest cost per GB", "Longer single stay"], label2: "Regional eSIM", items2: ["Several countries", "One plan, many borders", "Short hops, less admin"], path: "" }]);

P(13, "13-phone-number", "Does an eSIM give you a phone number?",
`Most travel eSIMs are data-only, no number for calls or texts. That's fine: WhatsApp, FaceTime and the like run over data.\n\nMore basics in bio.\n\nWe compare, we don't sell`,
[{ t: "statement", lead: "Data-only, mostly", big: "Most travel eSIMs give you data, *not a number*.", body: "You keep your home number on your main SIM for the odd call or text, and use the eSIM's data for everything else. Apps like WhatsApp and FaceTime don't need a local number.", note: "", path: "" }]);

P(14, "14-hotspot", "Can you hotspot on an eSIM?",
`Often yes, but not always, and some unlimited plans limit tethering. If you need to share data to a laptop, check before you buy.\n\nCompare on the details in bio.\n\nWe compare, we don't sell`,
[{ t: "statement", lead: "Tethering", big: "Hotspot is *usually* allowed, not always.", body: "Many plans let you tether to a laptop or tablet, but some unlimited plans restrict or cap it under fair use. If hotspot matters, confirm it on the plan before buying.", note: "", path: "" }]);

const prov = (n, folder, title, name, meta, caption, body, path) => P(n, folder, title, caption,
  [{ t: "provider1", name, meta, body, path }]);

prov(15, "15-airalo", "Airalo: who they are", "Airalo", "Founded 2019 · HQ Singapore · parent AirGSM",
`One of the first and biggest travel-eSIM catalogues, with coverage in a huge range of countries.\n\nWe rank their plans on price with everyone else. Page in bio.\n\nWe compare, we don't sell · #ad`,
"One of the earliest and largest travel-eSIM catalogues. Broad country coverage and a familiar app. We rank Airalo's plans by cost per GB alongside the rest, no special treatment.", "providers/airalo");

prov(16, "16-holafly", "Holafly: who they are", "Holafly", "Founded 2017 · HQ Ireland",
`Best known for unlimited-data plans, handy for heavy users on longer trips.\n\nRanked on price like everyone else. Page in bio.\n\nWe compare, we don't sell · #ad`,
"Known for leaning into unlimited-data plans, which can suit heavy users and longer stays. We rank Holafly by cost per day for unlimited, cost per GB for fixed, same as all providers.", "providers/holafly");

prov(17, "17-saily", "Saily (by Nord Security): who they are", "Saily", "Founded 2023 · HQ Lithuania · by Nord Security",
`The newest of the five, built by Nord Security, the company behind NordVPN.\n\nWe rank it on price, not on brand. Page in bio.\n\nWe compare, we don't sell · #ad`,
"The newest provider in our set, from Nord Security (the NordVPN company). A recent entrant with a security-brand backing. We rank Saily purely on cost per GB, newness and brand aside.", "providers/saily");

prov(18, "18-ubigi", "Ubigi (Transatel / NTT): who they are", "Ubigi", "Founded 2017 · HQ France · by Transatel (NTT Group)",
`Telecom-backed, run by Transatel, part of the NTT Group.\n\nPriced and ranked like the rest. Page in bio.\n\nWe compare, we don't sell · #ad`,
"Backed by Transatel, part of the NTT Group, so there's a telecom operator behind it. We rank Ubigi's plans by cost per GB alongside the others, with no weight given to its parentage.", "providers/ubigi");

prov(19, "19-yesim", "Yesim: who they are", "Yesim", "Founded 2019 · HQ Switzerland · Genesis Group",
`App-first provider with flexible plan options.\n\nRanked on price, same as everyone. Page in bio.\n\nWe compare, we don't sell · #ad`,
"A Swiss, app-first provider with flexible plan options. We rank Yesim on cost per GB (or cost per day for unlimited) just like the rest of the set.", "providers/yesim");

P(20, "20-topup-or-new", "Top up or buy new?",
`Run low mid-trip? Topping up the same eSIM is usually simplest, but a fresh plan is sometimes cheaper per GB. Worth a quick check.\n\nCompare in bio.\n\nWe compare, we don't sell`,
[{ t: "statement", lead: "When data runs low", big: "Topping up is easy. A new plan can be *cheaper*.", body: "Adding data to your existing eSIM saves re-installing. But a brand-new plan sometimes beats the top-up on cost per GB. If you've got a minute, compare before you top up.", note: "", path: "" }]);

const dest = (n, folder, title, country, caption, body, path) => P(n, folder, title, caption,
  [{ t: "statement", lead: `eSIM · ${country}`, big: title.replace(country, `*${country}*`), body, note: "", path }]);

dest(21, "21-japan", "eSIM for Japan: what to know", "Japan",
`Great coverage in cities, a few providers use different local networks. Install before you land, data-only is fine.\n\nCompare Japan plans in bio.\n\nWe compare, we don't sell · #ad`,
"Japan has strong urban coverage, and different travel eSIMs ride different local networks. Set it up on home wifi before you fly. Data-only works: your usual apps run over data.", "esim/japan");

dest(22, "22-italy", "eSIM for Italy & Europe", "Italy",
`One plan can often cover Italy plus the rest of the EU, handy if you're hopping borders. Compare a local vs a regional plan.\n\nItaly plans in bio.\n\nWe compare, we don't sell · #ad`,
"Travelling Italy and beyond? A regional EU plan can cover several countries on one eSIM, while a local Italy plan may win on cost per GB for a single-country trip. Compare both.", "esim/italy");

dest(23, "23-usa", "eSIM for the USA", "the USA",
`Big country, big data needs if you're road-tripping with maps and streaming. Match the plan size to the trip.\n\nUSA plans in bio.\n\nWe compare, we don't sell · #ad`,
"The US is road-trip country, so maps and streaming can eat data fast. Size the plan to how you'll actually travel, and compare cost per GB rather than the headline price.", "esim/united-states");

dest(24, "24-thailand", "eSIM for Thailand", "Thailand",
`Popular, well-covered, and usually cheap per GB. A fixed-data plan is often plenty for a beach-and-city trip.\n\nThailand plans in bio.\n\nWe compare, we don't sell · #ad`,
"Thailand is well covered and usually among the cheaper destinations per GB. For a typical beach-and-city trip, a fixed-data plan is often ample. Compare before you buy.", "esim/thailand");

P(25, "25-myths", "5 eSIM myths",
`Half of what puts people off eSIMs is just wrong. Let's clear it up.\n\nSwipe for five. Compare in bio.\n\nWe compare, we don't sell`,
[
  { t: "cover", kicker: "MYTH-BUSTING", h: "5 eSIM *myths*", sub: "The wrong beliefs that make people overpay or avoid eSIMs." },
  { t: "mythlist", items: [
    ["“eSIMs are complicated.”", "A QR code and a few taps, done before you fly."],
    ["“The cheapest sticker price wins.”", "No. Compare cost per GB."],
    ["“I'll lose my phone number.”", "You keep it on your main SIM."],
    ["“Unlimited is always best.”", "Fixed GB is often cheaper for short trips."],
    ["“Any comparison site is biased.”", "Ask if ranking uses price or commission."],
  ] },
  CTA(""),
]);

P(26, "26-dated-prices", "Why we date every price we check",
`A price with no date is a guess. eSIM prices move, so every number on GBScout carries the day we last checked it.\n\nSee how we do it, in bio.\n\nWe compare, we don't sell`,
[{ t: "statement", lead: "Shown work", big: "Every price carries the *date* we checked it.", body: "eSIM pricing shifts with promos and plan changes. A dated price lets you judge how fresh it is, instead of trusting a number that might be months old.", note: "", path: "methodology" }]);

P(27, "27-dont-sell", "We don't sell eSIMs. Here's why that's good for you.",
`Because we don't take your payment, we've no reason to push one provider over another. We point you to the cheapest per GB, then step aside.\n\nLink in bio.\n\nWe compare, we don't sell · #ad`,
[{ t: "statement", lead: "No skin in which one you pick", big: "We don't sell eSIMs. That keeps us *neutral*.", body: "We send you to the provider to buy, and earn a commission if you do. Since ranking ignores that commission, our only job is to show you the cheapest data, honestly.", note: "", path: "" }]);

P(28, "28-unlimited-not-cheapest", "Unlimited isn't always cheapest",
`For a weekend of maps and messaging, a small fixed plan can cost a fraction of unlimited. Unlimited earns its keep on long, heavy trips.\n\nCompare in bio.\n\nWe compare, we don't sell`,
[{ t: "statement", lead: "The unlimited trap", big: "Unlimited is rarely the *cheapest* for short trips.", body: "If you mostly use maps and chat over a few days, a small fixed plan can undercut unlimited heavily. Rank fixed by cost per GB, unlimited by cost per day, then pick the lower total.", note: "", path: "methodology" }]);

P(29, "29-checklist", "The 60-second pre-trip checklist",
`Five quick checks before you buy an eSIM, so nothing trips you up at the gate.\n\nSwipe. Compare in bio.\n\nWe compare, we don't sell · #ad`,
[
  { t: "cover", kicker: "BEFORE YOU BUY", h: "The 60-second *checklist*", sub: "Five checks that save a bad surprise abroad." },
  { t: "list", label: "Tick these off", items: [
    "Phone is eSIM-capable and unlocked",
    "Plan covers your exact country / region",
    "Enough data for how you'll travel",
    "Hotspot allowed, if you need it",
    "Compared on cost per GB, not sticker price",
  ] },
  CTA(""),
]);

P(30, "30-compare-fly", "Compare before you fly",
`Pick your country, see the plans ranked by cost per GB, each with the date we checked it. Free, before you spend a thing.\n\nLink in bio.\n\nWe compare, we don't sell · #ad`,
[{ t: "finale", h: "Compare *before* you fly", sub: "Plans ranked by cost per GB, dated, across 5 verified providers and 77 destinations.", chips: ["Cost per GB", "5 verified providers", "77 destinations", "Dated prices", "We don't sell"] }]);

// ---------- rendering ----------
const em = (s) => s.replace(/\*(.+?)\*/g, '<em>$1</em>');
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const topbar = (post, idx) => `<div class="top"><div class="mark">GB<b>Scout</b></div>${post.slides.length > 1 ? `<div class="count">${idx + 1} / ${post.slides.length}</div>` : ""}</div>`;
const foot = (txt = URL) => `<div class="foot"><div class="url">${txt}</div><div class="hand">@gbscout</div></div>`;

function slideHTML(s, post, idx) {
  const top = topbar(post, idx);
  switch (s.t) {
    case "cover":
      return `${top}<div class="rule"></div><div class="h1">${em(s.h)}</div><div class="sub">${esc(s.sub)}</div><div class="grow"></div>${foot()}`;
    case "point":
      return `${top}<div class="grow"></div>${s.no ? `<div class="bignum">${s.no}</div>` : ""}<div class="term">${esc(s.term)}</div><div class="body">${esc(s.body)}</div>${s.ex ? `<div class="ex">${esc(s.ex)}</div>` : ""}<div class="grow"></div>${foot()}`;
    case "statement":
      return `${top}<div class="grow"></div><div class="kv">${esc(s.lead)}</div><div class="stmt">${em(s.big)}</div><div class="body">${esc(s.body)}</div>${s.note ? `<div class="note">${esc(s.note)}</div>` : ""}<div class="grow"></div>${foot(URL + (s.path ? "/" + s.path : ""))}`;
    case "list": {
      const items = s.items.map(i => `<div class="item"><span class="tick">✓</span>${esc(i)}</div>`).join("");
      return `${top}${s.label ? `<div class="label">${esc(s.label)}</div>` : ""}<div class="list">${items}</div><div class="grow"></div>${foot()}`;
    }
    case "twocol": {
      const col = (lbl, items, good) => `<div class="colbox ${good ? "good" : "alt"}"><div class="collbl">${esc(lbl)}</div>${items.map(i => `<div class="colitem"><span>${good ? "✓" : "◆"}</span>${esc(i)}</div>`).join("")}</div>`;
      return `${top}${s.lead ? `<div class="kv">${esc(s.lead)}</div>` : ""}<div class="cols">${col(s.label, s.items, true)}${col(s.label2, s.items2, false)}</div><div class="grow"></div>${foot(URL + (s.path ? "/" + s.path : ""))}`;
    }
    case "table": {
      const head = `<div class="trow th">${s.head.map(h => `<span>${esc(h)}</span>`).join("")}</div>`;
      const body = s.rows.map(r => `<div class="trow">${r.map((c, i) => i === 0 ? `<span class="tc0">${esc(c)}</span>` : `<span>${esc(c)}</span>`).join("")}</div>`).join("");
      return `${top}<div class="table">${head}${body}</div><div class="grow"></div>${foot(URL + (s.path ? "/" + s.path : ""))}`;
    }
    case "usage": {
      const dot = (lvl) => `<span class="lv lv-${lvl}">${lvl === "low" ? "●○○" : lvl === "medium" ? "●●○" : "●●●"} ${lvl}</span>`;
      const rows = s.rows.map(([a, lv]) => `<div class="frow"><span>${esc(a)}</span>${dot(lv)}</div>`).join("");
      return `${top}${s.label ? `<div class="label">${esc(s.label)}</div>` : ""}<div class="frows">${rows}</div><div class="note">${esc(s.note)}</div><div class="grow"></div>${foot()}`;
    }
    case "providers": {
      const rows = s.rows.map(([n, m, d]) => `<div class="prow"><div class="pn">${esc(n)}</div><div class="pm">${esc(m)}</div><div class="pd">${esc(d)}</div></div>`).join("");
      return `${top}<div class="plist">${rows}</div><div class="grow"></div>${foot(URL + "/providers")}`;
    }
    case "provider1":
      return `${top}<div class="grow"></div><div class="p1name">${esc(s.name)}</div><div class="p1meta">${esc(s.meta)}</div><div class="body" style="margin-top:34px">${esc(s.body)}</div><div class="grow"></div>${foot(URL + (s.path ? "/" + s.path : ""))}`;
    case "mythlist": {
      const items = s.items.map(([m, t]) => `<div class="myth"><div class="mclaim"><span>✕</span>${esc(m)}</div><div class="mtruth">${esc(t)}</div></div>`).join("");
      return `${top}<div class="myths">${items}</div><div class="grow"></div>${foot()}`;
    }
    case "finale": {
      const chips = s.chips.map(c => `<span class="chip">${esc(c)}</span>`).join("");
      return `${top}<div class="grow"></div><div class="h1">${em(s.h)}</div><div class="sub">${esc(s.sub)}</div><div class="chips">${chips}</div><div class="grow"></div>${foot()}`;
    }
    case "cta":
      return `${top}<div class="grow"></div><div class="ctah">Compare before<br>you fly</div><div class="ctaurl">${URL}${s.path ? "/" + s.path : ""}</div><div class="ctanote">Ranked by cost per GB. We compare, we don't sell. Provider links may earn us a commission. #ad</div><div class="grow"></div>`;
  }
  return top;
}

const CSS = `
*{margin:0;padding:0;box-sizing:border-box}
.slide{width:1080px;height:1350px;background:${BG};color:${INK};position:relative;
  font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:84px 92px 74px;
  display:flex;flex-direction:column;overflow:hidden}
.slide::before{content:"";position:absolute;top:0;left:0;right:0;height:10px;background:${TEAL}}
.slide>*{position:relative;z-index:2}
.grow{flex:1}
.top{display:flex;align-items:baseline;justify-content:space-between}
.mark{font-size:40px;font-weight:800;letter-spacing:-.02em;color:${INK}}
.mark b{color:${TEAL};font-weight:800}
.count{font-size:24px;font-weight:700;color:${SUB};letter-spacing:.08em}
.rule{height:5px;width:116px;background:${TEAL};border-radius:3px;margin:30px 0 0}
.h1{margin-top:44px;font-size:78px;line-height:1.06;font-weight:800;letter-spacing:-.03em;color:${INK}}
.h1 em{color:${TEAL};font-style:normal}
.sub{margin-top:30px;font-size:37px;line-height:1.4;color:${SUB};max-width:880px}
.label{margin-top:8px;font-size:23px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:${SUB}}
.kv{font-size:27px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:${TEAL}}
.bignum{font-size:120px;font-weight:800;color:${TEAL};line-height:.9;letter-spacing:-.04em}
.term{margin-top:24px;font-size:56px;font-weight:800;letter-spacing:-.02em;line-height:1.1}
.stmt{margin-top:18px;font-size:66px;font-weight:800;letter-spacing:-.025em;line-height:1.12}
.stmt em{color:${TEAL};font-style:normal}
.body{margin-top:26px;font-size:37px;line-height:1.4;color:${SUB}}
.ex{margin-top:28px;display:inline-block;align-self:flex-start;font-size:27px;font-weight:700;color:${TEAL_D};
  background:#dcefec;border-radius:100px;padding:12px 26px}
.note{margin-top:34px;font-size:29px;line-height:1.4;color:${SUB}}
.list{margin-top:30px;display:flex;flex-direction:column;gap:26px}
.item{display:flex;align-items:flex-start;gap:22px;font-size:38px;font-weight:600;line-height:1.25;color:${INK}}
.tick{flex:0 0 auto;width:46px;height:46px;border-radius:50%;background:#d3ebe7;
  display:flex;align-items:center;justify-content:center;color:${TEAL};font-size:26px;font-weight:900}
.cols{margin-top:34px;display:grid;grid-template-columns:1fr 1fr;gap:24px}
.colbox{background:#fff;border:1px solid ${LINE};border-radius:20px;padding:32px 30px}
.colbox.good{border-top:6px solid ${TEAL}}
.colbox.alt{border-top:6px solid ${AMBER}}
.collbl{font-size:26px;font-weight:800;letter-spacing:.03em;color:${INK};margin-bottom:22px}
.colitem{display:flex;align-items:flex-start;gap:14px;font-size:32px;font-weight:600;line-height:1.3;margin-bottom:20px;color:${INK}}
.good .colitem span{color:${TEAL};font-weight:900}
.alt .colitem span{color:${AMBER};font-weight:900}
.table{margin-top:24px;display:flex;flex-direction:column}
.trow{display:grid;grid-template-columns:1.3fr 1.4fr 1.3fr;gap:16px;padding:30px 4px;
  border-bottom:1px solid ${LINE};font-size:34px;align-items:center}
.trow .tc0{font-weight:800;color:${INK}}
.trow span:not(.tc0){color:${SUB};font-weight:600}
.trow.th span{font-size:23px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:${SUB}}
.frows{margin-top:30px;display:flex;flex-direction:column}
.frow{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:28px 0;border-bottom:1px solid ${LINE};font-size:37px}
.frow span{color:${INK};font-weight:600}
.lv{font-weight:800;letter-spacing:.04em;font-size:30px;text-transform:uppercase}
.lv-low{color:${TEAL}}
.lv-medium{color:${AMBER}}
.lv-high{color:#b91c1c}
.plist{margin-top:18px;display:flex;flex-direction:column;gap:14px}
.prow{background:#fff;border:1px solid ${LINE};border-left:7px solid ${TEAL};border-radius:16px;padding:20px 30px}
.pn{font-size:38px;font-weight:800;color:${INK};letter-spacing:-.02em;display:inline}
.pm{margin-top:4px;font-size:25px;font-weight:700;color:${TEAL_D}}
.pd{margin-top:6px;font-size:28px;color:${SUB};font-weight:500}
.p1name{font-size:110px;font-weight:800;color:${INK};letter-spacing:-.03em;line-height:.95}
.p1meta{margin-top:18px;font-size:34px;font-weight:700;color:${TEAL_D}}
.myths{margin-top:20px;display:flex;flex-direction:column;gap:22px}
.myth{background:#fff;border:1px solid ${LINE};border-radius:18px;padding:26px 30px}
.mclaim{display:flex;align-items:flex-start;gap:14px;font-size:34px;font-weight:700;color:${INK};line-height:1.25}
.mclaim span{color:#b91c1c;font-weight:900}
.mtruth{margin-top:12px;padding-left:38px;font-size:30px;color:${TEAL};font-weight:700;line-height:1.3}
.chips{margin-top:40px;display:flex;flex-wrap:wrap;gap:16px}
.chip{font-size:28px;font-weight:700;color:${TEAL_D};background:#dcefec;border-radius:100px;padding:13px 26px}
.ctah{font-size:80px;font-weight:800;line-height:1.08;letter-spacing:-.03em;color:${INK}}
.ctaurl{margin-top:34px;font-size:46px;font-weight:800;color:${TEAL}}
.ctanote{margin-top:28px;font-size:27px;color:${SUB}}
.foot{border-top:1px solid ${LINE};padding-top:30px;margin-top:10px;display:flex;align-items:center;justify-content:space-between}
.url{font-size:31px;font-weight:800;color:${INK}}
.hand{font-size:28px;font-weight:700;color:${SUB}}
`;

let html = `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>`;
const index = [];
for (const post of posts) {
  post.slides.forEach((s, i) => {
    const id = `p${post.n}s${i + 1}`;
    html += `<div class="slide" id="${id}">${slideHTML(s, post, i)}</div>`;
    index.push({ id, folder: post.folder, file: `slide-${i + 1}.png` });
  });
}
html += `</body></html>`;

const dir = "C:/Users/sncka/OneDrive/Bureaublad/Projecten/esim-compare/social";
writeFileSync(dir + "/_all.html", html);
let cap = "# GBScout — captions (30 posts)\n\n";
for (const p of posts) cap += `## ${p.n}. ${p.title}\n\n${p.caption}\n\n---\n\n`;
writeFileSync(dir + "/CAPTIONS.md", cap);

const pw = await import("file:///C:/Users/sncka/OneDrive/Bureaublad/Projecten/dealradar/railway/node_modules/playwright-core/index.js");
const chromium = pw.chromium || pw.default.chromium;
const b = await chromium.launch({ channel: "chrome" });
const page = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
await page.goto("file:///" + dir + "/_all.html");
await page.waitForTimeout(500);
rmSync(dir + "/posts", { recursive: true, force: true });
for (const it of index) {
  mkdirSync(`${dir}/posts/${it.folder}`, { recursive: true });
  await page.locator("#" + it.id).screenshot({ path: `${dir}/posts/${it.folder}/${it.file}` });
}
await b.close();
console.log(`rendered ${index.length} slides across ${posts.length} posts`);
