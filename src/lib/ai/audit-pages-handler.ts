/**
 * POST /api/audit-pages — the website audit's "key pages" step (no AI, no paid service).
 *   { action: "discover", url }            → the site's important internal pages, read from its homepage
 *   { action: "check", url, pages: [...] } → search and mobile basics for up to 6 pages of THAT site
 * Pages must be on the audited site (same host, www ignored), so this can't be used to fetch arbitrary URLs.
 * Every request goes through lib/net/safe-fetch (public hosts, DNS-checked, per-hop redirect checks, caps).
 * Nothing is stored: results go back to the visitor's browser only.
 */
import { z } from "zod";
import { checkLimits, checkOrigin, readJson, refundLimit } from "./guard";
import { publicUrl, safeFetch } from "@/lib/net/safe-fetch";
import { MAX_PAGES, checkPage, crossPageChecks, discoverPages, samesitePage, type PageResult } from "@/lib/audit-pages";

const UA = "Mozilla/5.0 (compatible; EmmaForYouAudit/1.0; +https://www.emmaforyou.online/website-audit)";
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("discover"), url: z.string().min(3).max(500) }),
  z.object({ action: z.literal("check"), url: z.string().min(3).max(500), pages: z.array(z.string().min(1).max(500)).min(1).max(MAX_PAGES), homeTitle: z.string().max(300).optional() }),
]);
const json = (b: unknown, status = 200) => Response.json(b, { status, headers: { "Cache-Control": "no-store" } });
const get = (u: string, ms: number) => safeFetch(u, { timeoutMs: ms, maxBytes: 1_500_000, headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml,*/*;q=0.8", "Accept-Language": "en;q=0.9,*;q=0.5" } });

function errorText(r: { status: number; error?: string }): string {
  if (r.error === "blocked" || r.error === "redirect-blocked") return "This address points somewhere we can't check (a private or local address).";
  if (r.error === "timeout") return "The page took too long to answer.";
  if (r.error === "too-many-redirects") return "The page redirects too many times.";
  if (!r.status) return "The page couldn't be reached.";
  return [401, 403, 429, 503].includes(r.status) ? `The site blocked our automated check (error ${r.status}).` : `The page answered with error ${r.status}.`;
}

export async function handleAuditPages(request: Request): Promise<Response> {
  const bad = checkOrigin(request);
  if (bad) return bad.response;
  const body = await readJson(request, 6000);
  if (!body.ok) return body.response;
  const parsed = schema.safeParse(body.value);
  if (!parsed.success) return json({ message: "Choose between 1 and 6 pages of the audited website." }, 400);
  const input = parsed.data;
  const site = publicUrl(input.url);
  if (!site) return json({ message: "Enter a public website address, like yourbusiness.com." }, 400);

  if (input.action === "discover") {
    // One fetch of the homepage: cheap, but still rate limited so it can't be used as a fetch relay.
    const limit = await checkLimits(request, "audit-discover", { perVisitor: 30, global: 600, label: "page lookups", worksWithoutAi: true });
    if (!limit.ok) return limit.response;
    const home = await get(site.toString(), 15000);
    if (!home.ok || !/html/i.test(home.headers?.get("content-type") || "")) {
      await refundLimit(limit.logId);
      return json({ message: home.ok ? "That address isn't a web page." : errorText(home) }, 422);
    }
    const pages = discoverPages(home.body, home.url);
    return json({ site: home.url.toString(), pages, suggested: pages.slice(0, 5).map((p) => p.url) });
  }

  // check: every page must belong to the audited site; duplicates and the homepage itself are dropped.
  const urls = [...new Set(input.pages.map((p) => samesitePage(p, site)?.toString()).filter((u): u is string => Boolean(u)))]
    .filter((u) => new URL(u).pathname.replace(/\/$/, "") !== site.pathname.replace(/\/$/, "") || new URL(u).search)
    .slice(0, MAX_PAGES);
  if (!urls.length) return json({ message: "Those pages aren't on the audited website. Use paths like /contact or full addresses on the same site." }, 400);

  const limit = await checkLimits(request, "audit-pages", { perVisitor: 6, global: 150, label: "page checks", worksWithoutAi: true });
  if (!limit.ok) return limit.response;

  const results: PageResult[] = [];
  // Three at a time, so a slow site doesn't hold the request open for long.
  for (let i = 0; i < urls.length; i += 3) {
    const batch = await Promise.all(urls.slice(i, i + 3).map(async (u): Promise<PageResult> => {
      const r = await get(u, 12000);
      const url = new URL(u);
      if (!r.status || !r.headers) return { url: u, path: url.pathname || "/", status: r.status, ok: false, error: errorText(r), title: "", ms: r.ms, kb: 0, words: 0, checks: [] };
      // A redirect off the audited site isn't followed into someone else's page.
      if (r.url.hostname.replace(/^www\./, "") !== site.hostname.replace(/^www\./, "")) return { url: u, path: url.pathname || "/", status: r.status, ok: false, error: `Redirects to another website (${r.url.hostname}).`, title: "", ms: r.ms, kb: 0, words: 0, checks: [] };
      if (!r.ok) return { url: u, path: url.pathname || "/", status: r.status, ok: false, error: errorText(r), title: "", ms: r.ms, kb: 0, words: 0, checks: [] };
      if (!/html/i.test(r.headers.get("content-type") || "")) return { url: u, path: url.pathname || "/", status: r.status, ok: false, error: "Not a web page (it's a file or data).", title: "", ms: r.ms, kb: 0, words: 0, checks: [] };
      const res = checkPage(r.body, r.headers, r.url, r.status, r.ms);
      return { ...res, path: url.pathname || "/" };
    }));
    results.push(...batch);
  }
  for (const d of crossPageChecks(results, input.homeTitle ? { title: input.homeTitle, url: site.toString() } : undefined)) {
    results.find((p) => p.path === d.pagePath)?.checks.push(d.check);
  }
  if (results.every((r) => !r.ok)) await refundLimit(limit.logId); // nothing useful came back: don't spend the visitor's allowance
  return json({ site: site.toString(), checkedAt: new Date().toISOString(), pages: results });
}
