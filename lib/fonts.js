import { Instrument_Sans, Geist_Mono } from "next/font/google";

// Rim-thema (Hallmark). Beide families via next/font/google: op build-tijd opgehaald en zelf gehost, dus geen
// verzoek naar Google bij een bezoek. Instrument Sans (OFL) staat in voor Switzer: die mag (ITF FFL) niet in
// deze publieke repo, en de productiebuild draait vanuit git (.github/workflows/refresh.yml).
export const sans = Instrument_Sans({ subsets: ["latin"], weight: ["400", "500"], variable: "--ff-sans", display: "swap" });
export const mono = Geist_Mono({ subsets: ["latin"], weight: ["400"], variable: "--ff-mono", display: "swap" });
