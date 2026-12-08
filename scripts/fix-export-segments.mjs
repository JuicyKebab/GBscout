// Na `next build` (output: "export"): zet de RSC-segmentbestanden op de plek waar de client-router ze opvraagt.
//
// Waarom: Next 16.2 schrijft per pagina de prefetch-segmenten als `<route>/__next.<segment.pad>.txt`, waarbij het
// segmentpad van "/" naar "." wordt omgezet (convertSegmentPathToStaticExportFilename). Het pad komt uit
// path.relative(); op Windows bevat dat backslashes, die de regex niet omzet. path.join maakt daar dan
// submappen van: `out/esim/__next.esim/__PAGE__.txt` in plaats van `out/esim/__next.esim.__PAGE__.txt`.
// De browser vraagt het laatste op en krijgt een 404 op elke prefetch. Op Linux (CI) gebeurt dit niet en
// doet dit script niets. Het verplaatst alleen bestanden binnen out/, de inhoud blijft gelijk.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "out");

async function filesUnder(dir, rel = []) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    if (e.isDirectory()) out.push(...(await filesUnder(path.join(dir, e.name), [...rel, e.name])));
    else out.push([...rel, e.name]);
  }
  return out;
}

let moved = 0;
async function walk(dir) {
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const full = path.join(dir, e.name);
    if (e.name.startsWith("__next.")) {
      for (const parts of await filesUnder(full)) {
        const target = path.join(dir, [e.name, ...parts].join("."));
        await fs.rename(path.join(full, ...parts), target);
        moved += 1;
      }
      await fs.rm(full, { recursive: true, force: true });
    } else if (e.name !== "_next") {
      await walk(full);
    }
  }
}

try {
  await fs.access(OUT);
} catch {
  console.error("fix-export-segments: no out/ directory; run next build first");
  process.exit(1);
}
await walk(OUT);
console.log(`fix-export-segments: ${moved} segment file(s) moved to the client's request path`);
