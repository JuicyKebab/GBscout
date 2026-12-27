import { absoluteUrl } from "@/lib/site";
import { DESTINATIONS } from "@/lib/destinations";
import { getDatasetMeta, getOffers, indexableProviderDestinations, providersWithAlternatives, providersWithData, validPairs } from "@/lib/data";
import { pairSlug } from "@/lib/providers";
import { deDestinationsWithPage, destinationAlternates, HOME_ALTERNATES } from "@/lib/de";

const langs = (a) => (a ? { languages: Object.fromEntries(Object.entries(a).filter(([k]) => k !== "x-default").map(([k, v]) => [k, absoluteUrl(v)])) } : {});

// Vereist voor `output: "export"` (statische build).
export const dynamic = "force-static";

export default function sitemap() {
  const meta = getDatasetMeta();
  const lastModified = meta.generatedAt ? new Date(meta.generatedAt) : undefined;
  // Alleen pagina's met echte data; de rest staat op noindex en hoort niet in de sitemap.
  const destinations = DESTINATIONS.filter((d) => getOffers(d.slug).hasPage).map((d) => ({
    url: absoluteUrl(`/esim/${d.slug}`),
    lastModified,
    changeFrequency: "weekly",
    priority: 0.8,
    alternates: langs(destinationAlternates(d.slug)),
  }));
  // Duitse versies (/de): zelfde hreflang-paar als de Engelse pagina.
  const de = [
    { url: absoluteUrl("/de"), lastModified, changeFrequency: "weekly", priority: 0.8, alternates: langs(HOME_ALTERNATES) },
    ...deDestinationsWithPage().map((d) => ({
      url: absoluteUrl(`/de/esim/${d.de}`),
      lastModified,
      changeFrequency: "weekly",
      priority: 0.7,
      alternates: langs(destinationAlternates(d.slug)),
    })),
    { url: absoluteUrl("/de/anbieter/roamic"), lastModified, changeFrequency: "weekly", priority: 0.6 },
  ];
  const pairs = validPairs().map((p) => ({
    url: absoluteUrl(`/compare/${pairSlug(p)}`),
    lastModified,
    changeFrequency: "weekly",
    priority: 0.6,
  }));
  const alternatives = providersWithAlternatives().map((p) => ({
    url: absoluteUrl(`/alternatives/${p}`),
    lastModified,
    changeFrequency: "weekly",
    priority: 0.6,
  }));
  const providers = providersWithData().map((p) => ({
    url: absoluteUrl(`/providers/${p}`),
    lastModified,
    changeFrequency: "weekly",
    priority: 0.7,
  }));
  // Provider x bestemming: alleen substantiele combinaties (>=2 plannen, bestemming gepubliceerd).
  // Dunne combinaties renderen wel maar staan op noindex en horen niet in de sitemap.
  const providerDestinations = indexableProviderDestinations().map(({ provider, slug }) => ({
    url: absoluteUrl(`/providers/${provider}/${slug}`),
    lastModified,
    changeFrequency: "weekly",
    priority: 0.6,
  }));
  return [
    { url: absoluteUrl("/"), lastModified, changeFrequency: "weekly", priority: 1, alternates: langs(HOME_ALTERNATES) },
    { url: absoluteUrl("/esim"), lastModified, changeFrequency: "weekly", priority: 0.7 },
    { url: absoluteUrl("/esim-price-index"), lastModified, changeFrequency: "weekly", priority: 0.6 },
    { url: absoluteUrl("/esim-price-changes"), lastModified, changeFrequency: "weekly", priority: 0.6 },
    { url: absoluteUrl("/esim-price-spread"), lastModified, changeFrequency: "weekly", priority: 0.6 },
    { url: absoluteUrl("/embed"), lastModified, changeFrequency: "monthly", priority: 0.4 },
    { url: absoluteUrl("/mcp-server"), changeFrequency: "monthly", priority: 0.4 },
    { url: absoluteUrl("/about"), changeFrequency: "yearly", priority: 0.3 },
    ...destinations,
    ...de,
    ...providers,
    ...providerDestinations,
    ...pairs,
    ...alternatives,
    { url: absoluteUrl("/methodology"), changeFrequency: "yearly", priority: 0.3 },
    { url: absoluteUrl("/get-listed"), changeFrequency: "yearly", priority: 0.3 },
    { url: absoluteUrl("/affiliate-disclosure"), changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/privacy"), changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/terms"), changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/travel-esim-guide"), changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl("/roaming-vs-esim"), lastModified, changeFrequency: "monthly", priority: 0.6 },
  ];
}
