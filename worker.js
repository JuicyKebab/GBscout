// Cloudflare Worker: (1) bedient de MCP-server op /mcp, (2) redirect www->apex, (3) serveert de
// statische Next-export (out/) via de ASSETS-binding.
//
// Waarom hier en niet als app/mcp/route.js? De site is een statische export (output: "export");
// een dynamische POST-route kan daarin niet bestaan en zou `next build` breken. Vandaar de Worker,
// die de vergelijk-logica uit lib/data.js hergebruikt. De data komt uit de gebundelde JSON (geen fs
// op runtime): we voeden ze eenmalig in via provide*.
//
// site-xray-audit (27 okt): gbscout.com en www.gbscout.com serveerden allebei dezelfde content
// zonder 301 ertussen. Apex is canonical, dus www redirect hierheen -- behalve /mcp, dat op beide
// hosts werkt zodat een POST niet door een 301 sneuvelt.
import plansData from "./data/plans.json";
import factsData from "./data/providers-facts.json";
import historyData from "./data/price-history.json";
import { provideDataset, provideFacts } from "./lib/data.js";
import { handleMcp, provideHistory } from "./lib/mcp.js";

// Eenmalig de dataset in het geheugen zetten (module-init, buiten de hot path).
provideDataset(plansData);
provideFacts(factsData);
provideHistory(historyData);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/mcp" || url.pathname === "/mcp/") {
      return handleMcp(request);
    }

    if (url.hostname === "www.gbscout.com") {
      url.hostname = "gbscout.com";
      return Response.redirect(url.toString(), 301);
    }
    return env.ASSETS.fetch(request);
  },
};
