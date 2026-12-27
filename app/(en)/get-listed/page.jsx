import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import FeedChecker from "@/components/FeedChecker";
import ApplyEmailLink from "@/components/ApplyEmailLink";
import { SITE } from "@/lib/site";
import { DESTINATIONS } from "@/lib/destinations";
import { ISO2 } from "@/lib/iso2.mjs";
import { getOffers, lapsedSince, providersWithData } from "@/lib/data";
import { providerName } from "@/lib/providers";
import { FEED_VERSION, MAX_FEED_AGE_DAYS, MAX_FEED_MB, REGIONS, UNLIMITED_DAYS } from "@/lib/feed-format.mjs";

export const metadata = {
  title: "Get your eSIM listed on GBScout",
  description:
    "How eSIM providers get listed on GBScout: publish a JSON feed of your plans in USD on your own domain. Listing is free and ranking is by price only.",
  alternates: { canonical: "/get-listed" },
};

const EXAMPLE = `{
  "version": ${FEED_VERSION},
  "provider": "Example eSIM",
  "currency": "USD",
  "updated_at": "2026-12-26T06:00:00Z",
  "plans": [
    {
      "country": "JP",
      "data_gb": 10,
      "validity_days": 30,
      "price": 12.50,
      "network": "NTT Docomo",
      "url": "https://example.com/esim/japan/10gb",
      "country_url": "https://example.com/esim/japan"
    },
    {
      "country": "JP",
      "unlimited": true,
      "daily_gb": 2,
      "after_cap": "slowed",
      "speed_after_cap": "512 kbps",
      "validity_days": 7,
      "price": 9.90,
      "network": "SoftBank",
      "url": "https://example.com/esim/japan/unlimited"
    },
    {
      "region": "europe",
      "countries": ["AT", "BE", "DE", "ES", "FR", "GB", "IT", "NL", "PT"],
      "data_gb": 20,
      "validity_days": 30,
      "price": 24.00,
      "url": "https://example.com/esim/europe/20gb"
    }
  ]
}`;

const DAYS = [...UNLIMITED_DAYS].join(", ");

const FIELDS = [
  ["version", "Recommended", `Feed format version, now ${FEED_VERSION}. Lets us change the format later without breaking your feed.`],
  ["currency", "Yes", "Always \"USD\". Prices are compared in US dollars only."],
  ["updated_at", "Recommended", `When your prices were last updated (ISO 8601). A feed older than ${MAX_FEED_AGE_DAYS} days is not used.`],
  ["country", "Country plans", "ISO 3166-1 alpha-2 code of the one country the plan covers, for example JP or US."],
  ["region", "Regional plans", `One of ${REGIONS.join(", ")}. Use either country or region, not both.`],
  ["countries", "Regional plans", "ISO codes of every country the regional plan covers."],
  ["name", "No", "Plan name as shown on your site. Plans with calls or SMS are not compared with data-only plans."],
  ["data_gb", "Fixed plans", "Total data in GB. Use decimals for MB plans: 0.5 for 500 MB."],
  ["unlimited", "Unlimited plans", "true for plans without a total data cap."],
  ["daily_gb", "No", "High-speed data per day on an unlimited plan, if there is a daily limit."],
  ["after_cap", "No", "\"slowed\" if data continues at a lower speed after the daily limit, \"stops\" if it stops."],
  ["speed_after_cap", "No", "Speed after the daily limit, for example \"512 kbps\"."],
  ["validity_days", "Yes", `Validity in whole days. Unlimited plans are compared at ${DAYS} days.`],
  ["price", "Yes", "Price in USD that a traveller pays on your site, taxes included, before any discount code."],
  ["network", "No", "Local network or networks, for example \"NTT Docomo\" or \"Docomo, SoftBank\"."],
  ["url", "Yes", "HTTPS page on your own domain where the plan can be bought. It can carry a referral code."],
  ["country_url", "No", "HTTPS overview page on your domain for the whole country or region. Used as the main link to you when given."],
  ["discount_code", "No", "A code for GBScout visitors, with price_with_code. Stored now, not shown on GBScout yet."],
  ["price_with_code", "No", "Price in USD with the code applied. Must be lower than price."],
];

const LINK = "underline underline-offset-2 hover:text-stone-900";

function Section({ id, title, children }) {
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="text-2xl font-semibold text-balance text-stone-900">{title}</h2>
      <div className="mt-3 space-y-3 text-pretty text-stone-700">{children}</div>
    </section>
  );
}

function joinNames(names) {
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0] || "";
}

export default function GetListedPage() {
  const trail = [
    { name: "Home", path: "/" },
    { name: "Get listed", path: "/get-listed" },
  ];
  const email = SITE.contactEmail;
  const providers = providersWithData().filter((p) => !lapsedSince(p));
  const covered = DESTINATIONS.filter((d) => getOffers(d.slug).hasPage);
  const countries = covered.filter((d) => ISO2[d.slug]).sort((a, b) => a.name.localeCompare(b.name));
  const regions = covered.filter((d) => !ISO2[d.slug]);
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Breadcrumbs trail={trail} />
      <h1 className="mt-6 text-3xl font-semibold text-balance text-stone-900 sm:text-4xl">
        Get your eSIM listed on {SITE.name}
      </h1>
      <p className="mt-4 text-lg text-pretty text-stone-800">
        Listing is free, and so is staying listed. Publish a feed of your plans on your own domain in the format below. We check it
        against your site before your plans go live. Every plan is ranked by price only, so a lower price per GB is the only way to
        rank higher.
      </p>
      {providers.length ? (
        <p className="mt-3 text-pretty text-stone-700">
          {SITE.name} compares {providers.length} providers across {covered.length} destinations, with prices updated daily:{" "}
          {joinNames(providers.map(providerName))}.
        </p>
      ) : null}

      <Section id="get" title="What you get">
        <ul className="list-disc space-y-2 pl-5">
          <li>Your plans on every destination page where you sell a plan, ranked by price per GB next to the other providers.</li>
          <li>A provider page with your prices per destination, and a page per destination for your brand.</li>
          <li>Daily price updates from your feed, so the prices on {SITE.name} follow yours.</li>
          <li>
            Your plans in the public price data that AI assistants read: the <Link href="/mcp-server" className={LINK}>MCP server</Link>,{" "}
            <a href="/llms.txt" className={LINK}>llms.txt</a> and <a href="/plans.txt" className={LINK}>plans.txt</a>.
          </li>
        </ul>
        <p>
          An affiliate or referral programme is welcome but not required. It does not change your position: links to providers with
          a programme are marked as sponsored, and the order is the same either way. How the ranking works is on the{" "}
          <Link href="/methodology" className={LINK}>methodology</Link> page.
        </p>
      </Section>

      <Section id="need" title="What we need from you">
        <ol className="list-decimal space-y-2 pl-5">
          <li>A public URL on your own domain that returns your plans as JSON in the format below, updated whenever your prices change.</li>
          <li>A request from an email address on that same domain, so we know it comes from you.</li>
          <li>Optional: your affiliate or referral programme, if you want links from {SITE.name} to carry a code.</li>
        </ol>
      </Section>

      <Section id="format" title="Feed format">
        <p>
          One JSON object with your plans. Country plans and regional plans (Europe, Asia, worldwide) can sit in the same feed. The
          machine-readable version is the <a href="/gbscout-feed.schema.json" className={LINK}>JSON Schema</a>.
        </p>
        <pre style={{ background: "var(--color-paper-2)", border: "1px solid var(--color-rule)", padding: "14px 16px", overflowX: "auto", fontSize: "0.85rem" }}>{EXAMPLE}</pre>
        <div className="overflow-x-auto">
          <table className="mt-2 w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-300 text-stone-900">
                <th scope="col" className="py-2 pr-4 font-semibold">Field</th>
                <th scope="col" className="py-2 font-semibold">Meaning</th>
              </tr>
            </thead>
            <tbody>
              {FIELDS.map(([f, req, desc]) => (
                <tr key={f} className="border-b border-stone-200 align-top">
                  <td className="py-2 pr-4">
                    <span className="block font-mono text-stone-900">{f}</span>
                    <span className="block text-xs text-stone-600">{req === "Yes" ? "Required" : req === "No" ? "Optional" : req === "Recommended" ? "Recommended" : `Required for ${req.toLowerCase()}`}</span>
                  </td>
                  <td className="py-2">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <details className="mt-4">
          <summary className="cursor-pointer font-medium text-stone-900">
            Destinations {SITE.name} compares ({covered.length})
          </summary>
          <p className="mt-3 text-sm">
            Countries: {countries.map((d) => `${d.name} (${ISO2[d.slug]})`).join(", ")}.
          </p>
          {regions.length ? <p className="mt-2 text-sm">Regions: {regions.map((d) => `${d.name} (${d.slug})`).join(", ")}.</p> : null}
          <p className="mt-2 text-sm">Plans for other countries can stay in your feed. They are ignored until {SITE.name} adds that destination.</p>
        </details>
      </Section>

      <Section id="check" title="Check your feed">
        <p>
          Paste your feed to see which plans {SITE.name} would compare and which rows would be left out, with the reason. It uses the
          same rules as our import.
        </p>
        <FeedChecker />
      </Section>

      <Section id="process" title="How it works">
        <ol className="list-decimal space-y-2 pl-5">
          <li>You email us your feed URL. We aim to reply within 7 days.</li>
          <li>We compare a sample of plans with your site. When they match, your plans go live with the next daily update.</li>
          <li>From then on we read your feed once a day. Keep it under {MAX_FEED_MB} MB and serve it gzip-compressed.</li>
        </ol>
      </Section>

      <Section id="rules" title="Rules">
        <ul className="list-disc space-y-2 pl-5">
          <li>The feed and every link in it are on your own domain. Feeds from resellers on behalf of a brand are not accepted.</li>
          <li>Prices in the feed match the prices on your site.</li>
          <li>Regional plans are compared as you sell them. List the countries each one covers, so travellers can check coverage.</li>
          <li>Daily plans whose data stops after the daily limit are not shown, because they have no total to compare.</li>
          <li>If your feed cannot be read for several days, or its updated_at is older than {MAX_FEED_AGE_DAYS} days, your plans are removed until it is current again.</li>
        </ul>
      </Section>

      <Section id="terms" title="Using your data">
        <p>
          By sending us a feed, you allow {SITE.name} to publish the plans, prices, brand name and links in it on this site and in its
          public data: the MCP server, llms.txt, plans.txt and the embeddable widgets. You can ask us to remove your listing at any
          time, and we remove it within 7 days. We may decline or remove a listing, for example when prices do not match your site.
        </p>
      </Section>

      <Section id="link" title="Linking to us">
        <p>
          A link from your site is not required. If you want to show your listing, you can link to your provider page or embed one of
          our <Link href="/embed" className={LINK}>free widgets</Link>.
        </p>
      </Section>

      <Section id="contact" title="Apply">
        <p>
          {email ? (
            <>
              Email <ApplyEmailLink email={email} className={LINK} /> from your company address with your feed URL and, if you have
              one, your affiliate programme.
            </>
          ) : (
            <>Contact details are on the <Link href="/about" className={LINK}>about page</Link>.</>
          )}
        </p>
      </Section>
    </div>
  );
}
