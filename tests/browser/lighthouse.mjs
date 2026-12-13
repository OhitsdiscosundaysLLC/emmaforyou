// Lighthouse LAB runs (mobile + desktop) for key pages, using the free Lighthouse CLI and a local Chromium.
// Lab numbers are simulated; they are not field data and say nothing about indexing or rankings.
//
//   cd /tmp/t && npm i lighthouse playwright && npx playwright install chromium
//   NODE_PATH=/tmp/t/node_modules node tests/browser/lighthouse.mjs https://www.emmaforyou.online /tmp/lh
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(path.join(process.env.NODE_PATH ?? process.cwd(), "x.js"));
const { chromium } = require("playwright");
const LH = path.join(process.env.NODE_PATH ?? "node_modules", ".bin", "lighthouse");
const BASE = (process.argv[2] ?? "https://www.emmaforyou.online").replace(/\/$/, "");
const OUT = process.argv[3] ?? "/tmp/lh";
const PAGES = (process.env.PAGES ?? "/,/services/ai-automation,/blog,/blog/nigerian-business-needs-website,/pricing,/contact,/community,/website-audit").split(",");
fs.mkdirSync(OUT, { recursive: true });

const summary = { base: BASE, at: new Date().toISOString(), kind: "lab (Lighthouse, simulated)", runs: [] };
for (const p of PAGES) {
  for (const form of ["mobile", "desktop"]) {
    const file = path.join(OUT, `${(p === "/" ? "home" : p.slice(1)).replace(/[^a-z0-9]+/gi, "-")}-${form}.json`);
    try {
      execFileSync(LH, [`${BASE}${p}`, "--quiet", "--output=json", `--output-path=${file}`, "--only-categories=performance,accessibility,best-practices,seo",
        `--chrome-flags=--headless=new --no-sandbox`, ...(form === "desktop" ? ["--preset=desktop"] : [])],
        { env: { ...process.env, CHROME_PATH: chromium.executablePath() }, stdio: "ignore", timeout: 120000 });
      const j = JSON.parse(fs.readFileSync(file, "utf8"));
      const score = (k) => (j.categories[k]?.score == null ? null : Math.round(j.categories[k].score * 100));
      const failed = (cat) => (j.categories[cat]?.auditRefs ?? []).map((r) => j.audits[r.id]).filter((a) => a && a.score !== null && a.score < 0.9 && a.scoreDisplayMode !== "notApplicable" && a.scoreDisplayMode !== "informative" && a.scoreDisplayMode !== "manual").map((a) => `${a.id}${a.displayValue ? ` (${a.displayValue})` : ""}`);
      summary.runs.push({
        page: p, form, performance: score("performance"), accessibility: score("accessibility"), bestPractices: score("best-practices"), seo: score("seo"),
        lcp: j.audits["largest-contentful-paint"]?.displayValue, cls: j.audits["cumulative-layout-shift"]?.displayValue, tbt: j.audits["total-blocking-time"]?.displayValue,
        weightKb: Math.round((j.audits["total-byte-weight"]?.numericValue ?? 0) / 1024),
        consoleErrors: (j.audits["errors-in-console"]?.details?.items ?? []).map((i) => String(i.description ?? i.source).slice(0, 140)).slice(0, 4),
        failedSeo: failed("seo"), failedBestPractices: failed("best-practices"), failedA11y: failed("accessibility"),
        perfOpportunities: (j.categories.performance?.auditRefs ?? []).map((r) => j.audits[r.id]).filter((a) => a?.details?.type === "opportunity" && (a.numericValue ?? 0) > 300).map((a) => `${a.id} (${a.displayValue ?? ""})`).slice(0, 5),
      });
      fs.unlinkSync(file); // keep the summary, not 2 MB per run
    } catch (e) { summary.runs.push({ page: p, form, error: String(e).slice(0, 200) }); }
    fs.writeFileSync(path.join(OUT, "lighthouse-summary.json"), JSON.stringify(summary, null, 1));
    console.log(`done ${p} ${form}`);
  }
}
console.log("ALL DONE");
