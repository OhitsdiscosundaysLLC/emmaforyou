/** Content safeguards: relevance check before publication + SEO cleanup monitor analysis. */
import { deterministicRelevance, keywordHits, parseRelevance } from "@/lib/blog-auto/relevance";
import { analyze, extractLinks, pageFacts, type CrawledPage } from "@/lib/content-guard/analyze";
import { familyById } from "@/lib/content-families";

const R: [string, boolean, unknown?][] = [];
const t = (n: string, ok: boolean, info?: unknown) => R.push([n, ok, info]);

/* ---- relevance */
const rec = familyById("receptionist")!;
const fam = { id: rec.id, name: rec.name, href: rec.href, keywords: rec.keywords };
const good = deterministicRelevance({
  family: fam,
  title: "How an AI receptionist handles after-hours calls for a clinic",
  excerpt: "What a voice receptionist can answer, when to pass the call to staff, and how booking works.",
  body: `Missed calls cost clinics bookings. An AI receptionist answers each call, takes the booking and passes urgent calls to staff.\n\n## What the receptionist answers\nOpening times, appointment changes, directions. Every call is logged.\n\n## Booking\nThe appointment goes straight into the calendar. Try it on our [AI receptionist page](${fam.href}).`,
});
t("a genuinely related article passes", good.ok, good);
const mazda = deterministicRelevance({
  family: fam,
  title: "What Mazda's AI design work can teach you about car styling",
  excerpt: "Mazda used generative tools to explore body shapes.",
  body: "Mazda's designers used generative AI to sketch body panels and test aerodynamics. The design studio compared hundreds of shapes. [Read more](/blog).",
});
t("a stretched topic (Mazda car design → AI Receptionist) is rejected", !mazda.ok, mazda);
t("rejection explains itself", mazda.reasons.length >= 2 && mazda.reasons.some((r) => r.includes("service page")), mazda.reasons);
const noLink = deterministicRelevance({ family: fam, title: "AI receptionist call handling", excerpt: "Voice receptionist booking.", body: "call call receptionist booking appointment phone support" });
t("missing link to the family page is rejected", !noLink.ok && noLink.reasons.some((r) => r.includes(fam.href)));
t("keywords match whole words only ('ai' not in 'said')", keywordHits("He said it was plain", ["ai"]).length === 0 && keywordHits("AI tools", ["ai"]).length === 1);
t("plural keywords match", keywordHits("Two phones rang", ["phone"]).length === 1);
t("a general slot with no family isn't blocked by family rules", deterministicRelevance({ family: null, title: "x", excerpt: "y", body: "z" }).ok);
t("AI verdict parsed", parseRelevance('{"relevant": true, "user_need": "Clinic owners want to stop losing after-hours bookings.", "reason": "fits"}')?.relevant === true);
t("relevant without a stated user need is refused", parseRelevance('{"relevant": true, "user_need": "", "reason": "ok"}')?.relevant === false);
t("irrelevant verdict parsed", parseRelevance('Here: {"relevant": false, "user_need": "", "reason": "car design story"}')?.relevant === false);
t("garbage reply → null (not published)", parseRelevance("sure!") === null);

/* ---- SEO monitor */
const S = "https://www.emmaforyou.online";
const html = `<html><head><title>Web design</title><link rel="canonical" href="${S}/services/website-design"><meta name="description" content="d"></head><body><main><a href="/contact">c</a><a href="${S}/blog/x?utm=1#h">b</a><a href="https://other.com/">o</a><a href="/images/a.png">i</a><a href="/services/">s</a><a href="/dashboard">d</a><a href="/cdn-cgi/l/email-protection#abc">e</a><a href="/community/guidelines">g</a></main></body></html>`;
const links = extractLinks(html, S);
t("links: same-site, normalised, assets/private/Cloudflare skipped, public community kept", JSON.stringify(links.sort()) === JSON.stringify(["/blog/x", "/community/guidelines", "/contact", "/services"]), links);
const f = pageFacts(html);
t("page facts: canonical, title, not noindex", f.canonical === `${S}/services/website-design` && f.title === "Web design" && f.noindex === false, f);
t("noindex detected", pageFacts('<meta name="robots" content="noindex, follow">').noindex === true);

const P = (p: Partial<CrawledPage> & { path: string }): CrawledPage => ({ inSitemap: true, status: 200, location: null, canonical: `${S}${p.path === "/" ? "/" : p.path}`, noindex: false, title: `T ${p.path}`, description: `D ${p.path}`, bodyHash: `h${p.path}`, links: [], ...p });
const pages: CrawledPage[] = [
  P({ path: "/", links: ["/a", "/b", "/gone", "/old", "/dup1", "/dup2", "/redir-in-sitemap", "/noidx", "/canon"] }),
  P({ path: "/a", links: ["/b"] }),
  P({ path: "/b" }),
  P({ path: "/orphan" }),
  P({ path: "/dup1", title: "Same", bodyHash: "same" }),
  P({ path: "/dup2", title: "Same", bodyHash: "same" }),
  P({ path: "/redir-in-sitemap", status: 301, location: "/a" }),
  P({ path: "/noidx", noindex: true }),
  P({ path: "/canon", canonical: `${S}/a` }),
  P({ path: "/dead", status: 404 }),
  P({ path: "/gone", inSitemap: false, status: 404 }),
  P({ path: "/old", inSitemap: false, status: 308, location: "/a" }),
];
const { issues, summary } = analyze(pages, S);
const has = (k: string, p: string) => issues.some((i) => i.kind === k && (i.path === p || i.pages?.includes(p)));
t("broken internal link found (with linking page)", has("broken_link", "/gone") && issues.find((i) => i.kind === "broken_link")!.pages!.includes("/"), issues);
t("outdated (redirecting) internal link found", has("outdated_link", "/old"));
t("orphaned page found", has("orphaned", "/orphan") && !has("orphaned", "/a") && !has("orphaned", "/"));
t("duplicate title + duplicate content found", has("duplicate_title", "/dup1") && has("duplicate_content", "/dup2"));
t("sitemap: redirect, noindex, error, canonical mismatch", has("sitemap_redirect", "/redir-in-sitemap") && has("sitemap_noindex", "/noidx") && has("sitemap_error", "/dead") && has("canonical_mismatch", "/canon"));
t("clean pages raise nothing", !issues.some((i) => i.path === "/b" || i.path === "/a"), issues.filter((i) => i.path === "/a" || i.path === "/b"));
t("summary counts issues", summary.broken_link === 1 && summary.pages === pages.length, summary);

for (const [n, ok, info] of R) if (!ok) console.log("FAIL", n, String(JSON.stringify(info ?? null)).slice(0, 500));
console.log(`${R.filter((r) => r[1]).length}/${R.length} passed`);
if (R.some((r) => !r[1])) process.exit(1);
