// Human-readable info page about the GBScout MCP server (the JSON-RPC endpoint
// itself lives at /mcp). Gives directories/AI users a page to link to and
// complements the machine layer (llms.txt).
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://gbscout.com";
const REPO = "https://github.com/JuicyKebab/gbscout-mcp";
export const revalidate = 86400;

const TOOLS = [
  ["compare_esim", "Compare the cheapest eSIM plans for a destination, ranked by price per GB."],
  ["list_destinations", "All published destinations with the lowest price per GB and a page link."],
  ["list_providers", "All eSIM providers with coverage and lowest price per GB, plus sourced facts."],
  ["get_price_history", "Price history for a destination: is today's price per GB actually low versus earlier (logged daily since Oct 2026)?"],
];

export async function generateMetadata() {
  return {
    title: "GBScout MCP server — AI access to eSIM price comparison",
    description: "Free MCP server (Streamable HTTP) for live eSIM price comparison across providers and destinations, with price history. Tools: compare_esim, list_destinations, list_providers, get_price_history.",
    alternates: { canonical: `${SITE}/mcp-server` },
  };
}

export default function McpServerPage() {
  const jsonLd = {
    "@context": "https://schema.org", "@type": "SoftwareApplication",
    name: "GBScout MCP server", applicationCategory: "DeveloperApplication",
    operatingSystem: "Any (Model Context Protocol / Streamable HTTP)",
    url: `${SITE}/mcp-server`, offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
    description: "MCP server for live eSIM price comparison with price history.",
    creator: { "@type": "Organization", name: "GBScout", url: SITE },
  };
  return (
    <div className="mcpp">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <style>{`
        .mcpp { max-width: min(760px, 100% - 2 * var(--gutter)); margin-inline: calc((100% - min(100%, var(--container))) / 2 + var(--gutter)) auto; padding: 48px 0 80px; color: var(--color-ink); line-height: 1.6; }
        .mcpp h1 { font-size: clamp(2rem, 4vw, 2.8rem); letter-spacing: -0.02em; margin: 0 0 10px; }
        .mcpp-sub { font-size: 1.1rem; color: var(--color-ink-2); margin: 0 0 36px; }
        .mcpp h2 { font-size: 1.3rem; margin: 36px 0 12px; }
        .mcpp-kv { display: grid; grid-template-columns: 140px 1fr; gap: 6px 14px; margin: 0 0 20px; font-size: 0.95rem; }
        .mcpp-kv dt { color: var(--color-muted); }
        .mcpp-kv dd { margin: 0; font-weight: 500; }
        .mcpp code, .mcpp pre { font-family: var(--font-outlier); }
        .mcpp pre { background: var(--color-paper-2); border: 1px solid var(--color-rule); border-radius: 0; padding: 14px 16px; overflow-x: auto; font-size: 0.88rem; }
        .mcpp-tools { list-style: none; padding: 0; margin: 0; }
        .mcpp-tool { padding: 12px 0; border-bottom: 1px solid var(--color-rule); }
        .mcpp-tool code { background: var(--color-paper-2); padding: 2px 7px; border-radius: 0; font-size: 0.85rem; font-weight: 400; color: var(--color-ink); }
        .mcpp-tool span { display: block; color: var(--color-ink-2); font-size: 0.9rem; margin-top: 4px; }
        .mcpp-links { display: flex; flex-wrap: wrap; gap: 10px 20px; margin-top: 20px; }
        .mcpp-links a { color: var(--color-ink); font-weight: 500; text-decoration: underline; text-decoration-color: var(--color-accent); }
        .mcpp-links a:hover { text-decoration-color: var(--color-accent-2); }
      `}</style>

      <h1>GBScout MCP server</h1>
      <p className="mcpp-sub">Give AI assistants live access to GBScout's eSIM price comparison across providers and destinations.</p>

      <h2>What is this?</h2>
      <p>A Model Context Protocol (MCP) server. AI assistants (like Claude and ChatGPT) can query live eSIM plans, prices per GB and price history directly. Free, no account, read-only.</p>

      <h2>Connect</h2>
      <dl className="mcpp-kv">
        <dt>Endpoint</dt><dd><code>{SITE}/mcp</code></dd>
        <dt>Transport</dt><dd>Streamable HTTP</dd>
        <dt>Auth</dt><dd>none (public, read-only)</dd>
      </dl>

      <h2>Install in Claude Code</h2>
      <pre>claude mcp add --transport http gbscout {SITE}/mcp</pre>

      <h2>Tools</h2>
      <ul className="mcpp-tools">
        {TOOLS.map(([name, desc]) => (
          <li key={name} className="mcpp-tool"><code>{name}</code><span>{desc}</span></li>
        ))}
      </ul>

      <h2>More</h2>
      <div className="mcpp-links">
        <a href={REPO}>Source &amp; listing (GitHub)</a>
        <a href={`${SITE}/llms.txt`}>Machine-readable (llms.txt)</a>
        <a href={SITE}>Back to GBScout</a>
      </div>
    </div>
  );
}
