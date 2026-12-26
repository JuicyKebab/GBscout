// Gegevens voor de Duitse pagina's: welke van de Duitse reiseziele een vergelijking hebben, en hreflang.
import { DE_DESTINATIONS, deBySlug } from "./i18n";
import { getOffers } from "./data";
import { offersInEur } from "./fx";

/** Duitse bestemmingen met een eigen vergelijkingspagina (zelfde drempel als de Engelse site) en een koers. */
export function deDestinationsWithPage() {
  return DE_DESTINATIONS.filter((d) => getOffers(d.slug).hasPage && offersInEur(getOffers(d.slug)));
}

/** hreflang-paar voor een Engelse bestemmingspagina, of null als er geen Duitse versie is. */
export function destinationAlternates(slug) {
  const d = deBySlug(slug);
  if (!d || !deDestinationsWithPage().some((x) => x.slug === slug)) return null;
  return { en: `/esim/${slug}`, de: `/de/esim/${d.de}`, "x-default": `/esim/${slug}` };
}

export const HOME_ALTERNATES = { en: "/", de: "/de", "x-default": "/" };
