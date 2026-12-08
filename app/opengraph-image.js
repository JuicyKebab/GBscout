import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { SITE } from "@/lib/site";

// Eén site-brede share-afbeelding in het Rim-thema. Wordt op build-tijd statisch gegenereerd (output: "export")
// en vult zowel og:image als twitter:image. Lettertype: Instrument Sans, de officiele statische TTF's uit
// github.com/Instrument/instrument-sans (SIL OFL 1.1, zie app/_rim/og/OFL-Instrument-Sans.txt), ongewijzigd.
export const dynamic = "force-static";
export const alt = `${SITE.name}: ${SITE.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Rim-kleuren (app/_rim/tokens.css) als sRGB, omdat de OG-renderer geen oklch kent.
const PAPER = "#030201";
const INK = "#efebe4";
const MUTED = "#9c9890";
const RULE = "#24211c";
const ACCENT = "#f97c3d";

const font = (file) => fs.readFileSync(path.join(/*turbopackIgnore: true*/ process.cwd(), "app/_rim/og", file));

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: PAPER,
          color: INK,
          padding: "72px 80px",
          fontFamily: "Instrument Sans",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 28, borderBottom: `1px solid ${RULE}` }}>
          <div style={{ fontSize: 44, fontWeight: 500, letterSpacing: "-0.03em" }}>{SITE.name}</div>
          <div style={{ width: 18, height: 18, background: ACCENT }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 76, fontWeight: 500, lineHeight: 1.04, letterSpacing: "-0.04em", maxWidth: 860 }}>
            Find the cheapest eSIM for your trip
          </div>
          <div style={{ fontSize: 32, color: MUTED }}>Every plan ranked by price per GB, with the date we checked it.</div>
        </div>
        <div style={{ fontSize: 28, color: MUTED }}>gbscout.com</div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Instrument Sans", data: font("InstrumentSans-Regular.ttf"), weight: 400, style: "normal" },
        { name: "Instrument Sans", data: font("InstrumentSans-Medium.ttf"), weight: 500, style: "normal" },
      ],
    }
  );
}
