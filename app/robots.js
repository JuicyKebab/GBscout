import { absoluteUrl } from "@/lib/site";

// Vereist voor `output: "export"` (statische build).
export const dynamic = "force-static";

// Alle crawlers, ook AI-crawlers, mogen alles lezen. Dat is een zakelijke keuze: AI-citaties
// zijn een groeikanaal voor deze site. Wil je ze weren, voeg hier per user-agent een regel toe.
export default function robots() {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/mcp$"] },
      // Expliciete allow voor AI-crawlers: AI-citaties zijn een groeikanaal voor deze site.
      { userAgent: ["GPTBot", "ChatGPT-User", "Google-Extended", "ClaudeBot", "anthropic-ai", "PerplexityBot", "Applebot-Extended", "Bytespider", "CCBot"], allow: "/", disallow: ["/mcp$"] },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
