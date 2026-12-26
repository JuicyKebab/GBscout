import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import { SITE } from "@/lib/site";

export const metadata = {
  title: "Get your eSIM listed on GBScout",
  description:
    "How eSIM providers get listed on GBScout: send a public JSON feed of your plans in USD. Listing is free and ranking is by price only.",
  alternates: { canonical: "/get-listed" },
};

const EXAMPLE = `{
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
      "url": "https://example.com/esim/japan?ref=gbscout"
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
      "url": "https://example.com/esim/japan-unlimited?ref=gbscout"
    }
  ]
}`;

const FIELDS = [
  ["country", "Yes", "ISO 3166-1 alpha-2 code of the one country the plan covers, for example JP or US."],
  ["data_gb", "Fixed plans", "Total data in GB. Use decimals for MB plans: 0.5 for 500 MB."],
  ["unlimited", "Unlimited plans", "true for plans without a total data cap."],
  ["daily_gb", "No", "High-speed data per day on an unlimited plan, if there is a daily limit."],
  ["after_cap", "No", "\"slowed\" if data continues at a lower speed after the daily limit, \"stops\" if it stops."],
  ["speed_after_cap", "No", "Speed after the daily limit, for example \"512 kbps\"."],
  ["validity_days", "Yes", "Validity in whole days."],
  ["price", "Yes", "Price in USD that a traveller pays on your site, taxes included, before any discount code."],
  ["network", "No", "Local network or networks, for example \"NTT Docomo\" or \"Docomo, SoftBank\"."],
  ["url", "Yes", "HTTPS page where the plan can be bought. It can carry your affiliate or referral code."],
];

function Section({ id, title, children }) {
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="text-2xl font-semibold text-balance text-stone-900">{title}</h2>
      <div className="mt-3 space-y-3 text-pretty text-stone-700">{children}</div>
    </section>
  );
}

export default function GetListedPage() {
  const trail = [
    { name: "Home", path: "/" },
    { name: "Get listed", path: "/get-listed" },
  ];
  const email = SITE.contactEmail;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Breadcrumbs trail={trail} />
      <h1 className="mt-6 text-3xl font-semibold text-balance text-stone-900 sm:text-4xl">
        Get your eSIM listed on {SITE.name}
      </h1>
      <p className="mt-4 text-lg text-pretty text-stone-800">
        Listing is free. Send us a public feed of your plans in the format below, and we check it against your own site before
        your plans go live. Every plan is ranked by price only, so a lower price per GB is the only way to rank higher.
      </p>

      <Section id="get" title="What you get">
        <ul className="list-disc space-y-2 pl-5">
          <li>Your plans on every destination page where you sell a country plan, ranked by price per GB next to the other providers.</li>
          <li>A provider page with your prices per destination, and a page per destination for your brand.</li>
          <li>Daily price updates from your feed, so the prices on {SITE.name} follow yours.</li>
          <li>Your plans in the {SITE.name} <Link href="/mcp-server" className="underline underline-offset-2 hover:text-stone-900">MCP server</Link> and price data that AI assistants read.</li>
        </ul>
        <p>
          Outbound links to providers are marked as sponsored. Paying more commission does not change the order. How the ranking
          works is on the <Link href="/methodology" className="underline underline-offset-2 hover:text-stone-900">methodology</Link> page.
        </p>
      </Section>

      <Section id="need" title="What we need from you">
        <ol className="list-decimal space-y-2 pl-5">
          <li>A public URL that returns your plans as JSON in the format below. It should be updated whenever your prices change.</li>
          <li>An affiliate or referral programme, so links from {SITE.name} can carry our code.</li>
          <li>A logo and the name you want shown.</li>
        </ol>
      </Section>

      <Section id="format" title="Feed format">
        <p>One JSON object with your plans. Prices are compared in US dollars only, so the currency must be USD.</p>
        <pre style={{ background: "var(--color-paper-2)", border: "1px solid var(--color-rule)", padding: "14px 16px", overflowX: "auto", fontSize: "0.85rem" }}>{EXAMPLE}</pre>
        <div className="overflow-x-auto">
          <table className="mt-2 w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-300 text-stone-900">
                <th scope="col" className="py-2 pr-4 font-semibold">Field</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Required</th>
                <th scope="col" className="py-2 font-semibold">Meaning</th>
              </tr>
            </thead>
            <tbody>
              {FIELDS.map(([f, req, desc]) => (
                <tr key={f} className="border-b border-stone-200 align-top">
                  <td className="py-2 pr-4 font-mono text-stone-900">{f}</td>
                  <td className="py-2 pr-4 whitespace-nowrap">{req}</td>
                  <td className="py-2">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="rules" title="Rules">
        <ul className="list-disc space-y-2 pl-5">
          <li>Prices in the feed match the prices on your site. We spot-check plans before they go live.</li>
          <li>Only single-country plans are compared for now. Regional plans in the feed are ignored.</li>
          <li>Daily plans whose data stops after the daily limit are not shown, because they have no total to compare.</li>
          <li>If your feed cannot be read for several days, your plans are removed until it works again.</li>
          <li>We may decline a listing, for example when prices cannot be verified.</li>
        </ul>
      </Section>

      <Section id="link" title="Linking to us">
        <p>
          A link from your site is not required. If you want to show your listing, you can link to your provider page or embed one of
          our <Link href="/embed" className="underline underline-offset-2 hover:text-stone-900">free widgets</Link>.
        </p>
      </Section>

      <Section id="contact" title="Apply">
        <p>
          {email ? (
            <>
              Email <a href={`mailto:${email}?subject=Listing%20on%20GBScout`} className="underline underline-offset-2 hover:text-stone-900">{email}</a>{" "}
              with your feed URL, your affiliate programme and your logo. We read every request.
            </>
          ) : (
            <>Contact details are on the <Link href="/about" className="underline underline-offset-2 hover:text-stone-900">about page</Link>.</>
          )}
        </p>
      </Section>
    </div>
  );
}
