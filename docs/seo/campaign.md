# Organic ranking campaign

Measured data carries its source and date. Anything not measured is labelled **recommendation**. No ranking dates are promised.

## 0. Corrections to the first report (2026-11-29)
- The first baseline used the old `emmaforyou.lovable.app` Search Console property and called the domain "not indexed". **Wrong.** `site:emmaforyou.online` (Google, Chrome, 2026-11-29) returns about 10 result pages of indexed URLs, with snippets dated from 2026-10-11. The domain property `sc-domain:emmaforyou.online` was verified today and is still "processing"; Google backfills history once processing finishes. Record it then; don't treat "processing" as zero.
- Long-tail volumes were estimated as 10% of the head term. **Removed.** All volumes below are measured (Serpstat, Google US database, 2026-11-29).
- The custom "opportunity score" was presented like a probability. **Removed.** Section 3 ranks by measured volume, measured difficulty, the type of page Google ranks, and fit with a real service.
- A DataForSEO result outside the requested depth is reported as **"not found within checked depth"**, not "doesn't rank".

## 1. Domain transition
| Check | Finding (2026-11-29) | Status |
|---|---|---|
| Canonical on www.emmaforyou.online | Every page declares `https://www.emmaforyou.online/...` | OK (verified in live HTML) |
| emmaforyou.online → www | 308 redirect (Vercel) | OK |
| emmaforyou.lovable.app | Still serves the **18 Nov build** with self-canonical `og:url https://emmaforyou.lovable.app/...` | **Problem: duplicate site** |
| Why | Lovable's last synced commit is `b40cf58` (18 Nov). The GitHub repo moved to OhitsdiscosundaysLLC and Lovable stopped receiving pushes, so republishing would only republish the old build | Blocked: owner must reconnect GitHub in the Lovable editor (Settings → GitHub) |
| Google index of old domain | `site:emmaforyou.lovable.app` = 4 URLs (home, /ai-receptionist, /expertise/marketing-promotion, /checklists/ai-automation-readiness-checklist) | Small; consolidates once Lovable serves the www canonical |
| Old-domain GSC data | 12 Oct–27 Nov: 1 click, 39 impressions, avg pos 26.3 (all from those 4 URLs) | Kept as the old-domain baseline |
| External links to old domain | DataForSEO: emmaforyou.online has 5 referring domains; lovable.app not separately measured | Recheck after Lovable reconnects |

**Recommendation:** once Lovable is reconnected and republished, its pages declare www as canonical. A 301 from the lovable.app host to www would be stronger, but it would make the Lovable site unusable as a separate copy. Owner decision.

## 2. Claims audit
| Claim | Where | Source | Class | Action |
|---|---|---|---|---|
| +312% traffic, 47 leads/mo, 65% more bookings, 60% less no-shows, 3.5x audience, 3x test drives, 2x bookings, +38% retention, +40% enrolments, +45% direct, +212% orders, 5x launch revenue | Portfolio, results strip, niche/locale pages, Why EmmaForYou | `portfolio-data.ts` (owner's records); no analytics, client approval or case-study evidence | 4. Unsupported until evidence is supplied | **Hidden** (`claim:portfolio-outcomes`, `claim:results-ticker`); removed from portfolio meta descriptions |
| Client website addresses | Portfolio cards, project pages | `portfolio-data.ts` | Not the clients' sites: checked all 12 (see `claims.ts` note) | **Hidden** (`claim:portfolio-urls`) |
| Service result cards ("Clinic, London: no-shows cut by 70%", "Realtor, Maryland: Top 3", etc.) | Every service page | `services-data.ts` | 2/4. Illustrative, presented as real; some contradict the portfolio | **Hidden** (`claim:service-results`); new pages have none |
| "Load in 2 seconds… convert 3-5x better" | Website design page hero and meta | `services-data.ts` | 4. Unsupported | **Replaced** with factual copy (original kept in git history and claims note) |
| "53% of mobile users leave >3s", "80% of your traffic is mobile" | Website design page | Uncited | 4 | **Replaced** |
| Money-back guarantee / "Results in 30 days" | Homepage comparison table, pricing FAQ, FAQ page | Pricing FAQ says "Pro plan includes a 30-day money-back guarantee"; Pro features say "30-day results guarantee"; /terms has no refund policy | Unverified business term | Comparison rows **hidden** (`claim:comparison-guarantees`); FAQ wording **left for owner** (it is a policy, not a statistic) |
| "Most clients see meaningful traction within 30 days" | /faq, homepage FAQ | Uncited | 3/4 | Owner to confirm or reword |
| 500+ businesses, 500+ reviews, partners, since 2019, featured agency, 100+ case studies, 50+ niches, countdown, niche results | Homepage, service pages | `claims.ts` | 4 | Already hidden 2026-11-25 |
| Testimonials | Homepage, /testimonials | Owner | Owner's | **Kept visible** (owner instruction) |
| "12 businesses served", "3-5x conversion" as standalone lines | — | Searched site-wide: no other occurrence besides the hero sentence above | — | — |

To bring any of these back: add evidence in the control room (Content → Claims) and set Verified + Show.

## 3. Keywords: measured demand × what Google ranks
Source: Serpstat `keywords/info`, Google US, 2026-11-29 (volume, difficulty 0–100). SERP: DataForSEO `serp/google-organic`, US, English, desktop, 2026-11-29.

| Keyword | Volume | KD | What ranks (checked depth) | EmmaForYou (checked depth) | Target page | Verdict |
|---|---|---|---|---|---|---|
| ai receptionist for small business | 3,600 | 34 | Guides by small vendors: getnextphone.com/blog/best-ai-receptionist, neuralmarketer, salesbott, pfeifferdigital, dooza.ai, calldone.ai; Reddit (top 20) | Not found in top 20 | /blog/ai-receptionist-small-business | **Strong**: intent = guide/comparison, small sites rank |
| website redesign services | 5,400 | 11 | Agency service pages: phenomenonstudio, digitalsilk, scnsoft, 3plains, twistwebstudio, appnet, WSI (top 20) | Not found in top 20 | /expertise/website-redesign (new) | **Strong**: real service, beatable pages |
| website redesign | 2,900 | 11 | AI redesign tools (shuffle.dev, macaly, redesignr.ai), Figma/Wingify guides (top 10) | Not found in top 10 | /makeover (AI redesign tool) | Good fit for the free tool |
| website audit | 3,600 | 6 | Explanatory guides: mytasker, webupon, mavlers, agencydashboard (top 10) | Not found in top 10 | /website-audit | Medium: tool + explanation |
| small business website design | 1,900 | 8 | Lists, how-to guides, local pack (top 20) | Not found in top 20 | /services/website-design | Medium |
| shopify expert | 1,300 | 1 | Hiring guides (ipraxa, naturaily, hiredigital), Reddit (top 10) | Not checked beyond top 10 | /expertise/shopify-ecommerce | Next batch: hiring-guide angle |
| ai consulting for small business | 590 | 3 | Cost guides: multiqos, talentelgia, vendasta, cloudmotiv, paretotalent (top 20) | Not found in top 20 | /blog/ai-consulting-small-business | Good |
| ai automation agency | 4,400 | 19 | Small agencies' small-business pages + lists (top 10) | Not found in top 100 | /services/ai-automation | Medium-term |
| ai automation for small business | 210 | 3 | not checked | — | /services/ai-automation | Supporting term |
| business process automation | 1,300 | 12 | not checked | — | /solutions/automation | Next batch: check SERP type |
| workflow automation | 2,900 | 24 | not checked (likely software) | — | — | Check before targeting |
| wordpress developer | 1,900 | 26 | not checked | — | /expertise/wordpress | Next batch |
| shopify store setup | 1,000 | 22 | not checked | — | /expertise/shopify-ecommerce | Next batch |
| ecommerce automation | 260 | 7 | not checked | — | /services/ecommerce | Supporting |
| website redesign cost | 260 | 8 | not checked | — | /expertise/website-redesign FAQ | Supporting |
| ai receptionist cost | 210 | 4 | not checked | — | receptionist guide (cost section) | Supporting |
| website design company | 12,100 | 13 | Directory "best agencies" lists, local pack | Not found in top 100 | — | Only via directory listings |
| email marketing services | 9,900 | 15 | Email software reviews | Not found in top 100 | — | Intent mismatch: skip |
| ai receptionist | 74,000 | 37 | Receptionist software | Not found in top 100 | — | Product intent: skip |
| digital marketing agency in nigeria (NG) | 1,000 | 3 | GoodFirms, StarNgage, Nairaland, listicles | Not found in top 100 | — | Via directories |
| website design company in nigeria (NG) | 210 | 5 | Agencies, DesignRush, F6S, ensun.io | Not found in top 100 | — | Via directories |

## 4. Positioning (recommendation)
The homepage hero says "AI-native growth studio" and lists fashion stores, clinics, restaurants, coaches and real estate across 50+ business types, with two CTAs. The navigation exposes ~25 expertise pages, 6 solution areas with 100+ demo pages, 13 free tools, ecommerce and publishing suites, a community and Web3.
- **Primary positioning:** "Websites and AI automation that win small businesses more customers." Core services: (1) website design and redesign, (2) AI automation (receptionist, booking, follow-up), (3) ecommerce/Shopify.
- **Supporting capabilities:** marketing (SEO, ads, email, social), apps and custom software, UI/UX.
- **Experimental/tools:** solutions catalogue demos, free tools, publishing, Web3, community.
- **One primary CTA** per page (free strategy call or the matching free tool), WhatsApp as secondary.
- Not changed yet: homepage restructure is a design decision for the owner.

## 5. Batch log
### Batch 1: 2026-11-29 (`a0f52fc`, `98997c6`)
AI receptionist guide rewritten; AI consulting guide added; /ai-receptionist strengthened; GuideLinks on service pages; AI automation FAQs.
**Audit (2026-11-29):** prices match `pricing-data.ts`. Pareto Talent and CloudMotiv figures match their pages verbatim (published 2026-10-07 and 2026-10-27; both are commercial AI firms, now stated). Removed "We don't sell a strategy document on its own" (unverified) and the unverified clinic result. All internal links resolve to sitemap routes. "Updated Nov 29, 2026" reflects a real rewrite.

### Batch 2: 2026-11-29 (`0d3d548`)
Claims corrections (section 2); /services/website-design rewritten for small businesses; new /expertise/website-redesign; /makeover retitled for "AI website redesign"; /website-audit explains what an audit includes.

## 6. Authority prospects (none contacted; nothing sent)
| Prospect | URL | Why EmmaForYou deserves the reference | Route | Status |
|---|---|---|---|---|
| Techpoint Africa | https://techpoint.africa/general/guest-contributor-techpoint/ | Nigerian tech audience; a practical "AI receptionists for Nigerian SMEs: what works on WhatsApp" piece with no self-promotion fits their rules | Full draft to their guest address, subject "Guest Contributor" | Draft needed; owner approval to send |
| TechCabal | https://techcabal.com/come-write-for-us/ · https://techcabal.com/submit-an-opinion/ | Business-of-tech / opinion on SME automation in Africa | 300–400 word pitch | Owner approval |
| Small Business Straight Talk (Amber De La Garza) | https://amberdelagarza.com/guestrequest/ | "Experts in complementary fields" interviews; AI receptionist topic | Guest form | Owner approval |
| BIGVU Small Business Spotlight | https://bigvu.tv/creators/be-a-guest-on-the-bigvu-podcast/ | Small-business owner stories | Guest form | Owner approval |
| AlternativeTo, SaaSHub, FutureTools, TopAI.tools | via https://grouglobal.com/blog/ai-tool-directories | Free listings for the free AI receptionist demo, website audit and prototype builder (real, working tools) | Free submission, needs an account | Owner sign-up |
| GoodFirms, DesignRush, Clutch, F6S, ensun.io | — | They rank for the agency terms above | Free profiles | Owner sign-up (copy ready in directory-profile.md) |

**Published and verified links: none yet.** Referring domains on 2026-11-29: 5 (DataForSEO).

## 7. Measurement
Compare equal 28-day periods. Keep this baseline.
- **Search Console** (`sc-domain:emmaforyou.online` once processed; old property kept separately): clicks, impressions, CTR, position by page, query, country and device.
- **Rank tracking:** same DataForSEO settings (US, en, desktop, depth 20 or 100) on the same keywords; report "not found within checked depth" where absent.
- **Leads:** first-party `site_events` (lead_submitted, call_booked, whatsapp_click) by landing page, which also covers visitors who decline cookies; GA4 `generate_lead` once the first event arrives.
- **Authority:** DataForSEO referring domains monthly; list each new link with its URL.

| When | Check |
|---|---|
| 30 days (≈2026-12-29) | Pages indexed? (URL Inspection for the 8 changed URLs); impressions for the target queries; first referring domains from directories |
| 60 days | Positions within top 100 / top 20 for section 3 keywords; CTR on pages with impressions; organic leads by landing page |
| 90 days | Which pages moved and which didn't; second-round improvements; new referring domains vs competitors |


---

# Phase 2 (2026-11-29, evening)

## P2.1 Portfolio evidence
Full registry: `docs/seo/portfolio-evidence.md`; machine-readable status: `src/lib/portfolio-evidence.ts`; untouched backup of every record: `docs/seo/portfolio-records-backup-2026-11-29.json` (commit `f738a98`).
- 12 client projects → **2. CLIENT PROJECT, EVIDENCE OR APPROVAL REQUIRED** (none verifiable; an inaccessible domain is not treated as proof the work didn't happen).
- Ad examples, automation systems → **3. DEMONSTRATION**; videos without URLs → **4. ARCHIVE**.
- Homepage testimonials (12 named quotes) → class 2; `/testimonials` page reviews are **generated in code** → recommended **4. REMOVE/ARCHIVE** (owner decision; currently labelled "Sample").
- Live: /portfolio shows names, descriptions and stack with "Client project · details awaiting client approval"; URLs, figures and result panels hidden; project titles say "Project", not "Case Study".

## P2.2 Domain migration
| Host | Behaviour now | Target |
|---|---|---|
| www.emmaforyou.online | Canonical; sitemap, robots, structured data and og:url all on www (verified live) | — |
| emmaforyou.online | 308 → www (Vercel) | done |
| emmaforyou.vercel.app | Serves the same build with canonical www | **Kept on purpose:** `blog_settings.site_url` and the cron jobs call it; a redirect would turn their POSTs into GETs and stop the blog autopilot |
| emmaforyou.lovable.app | Old 18 Nov build, self-canonical | 301 to the same path on www: **code done** (`src/lib/host-redirect.ts`, exact-host match, 7/7 tests) but only runs once Lovable builds current code |

**Why Lovable is stuck:** its last synced commit is `b40cf58` (2026-11-18). The repo moved to OhitsdiscosundaysLLC/emmaforyou afterwards; Lovable hasn't received a commit since. GitHub's API is not available to this session, so the connection state couldn't be read directly.
**Owner step:** Lovable editor → Settings → GitHub → reconnect to `OhitsdiscosundaysLLC/emmaforyou` (branch `main`) → Publish. Then check `https://emmaforyou.lovable.app/ai-receptionist` returns 301 to www.
**URL map:** same path → same path. The 4 URLs Google has indexed on lovable.app (`/`, `/ai-receptionist`, `/expertise/marketing-promotion`, `/checklists/ai-automation-readiness-checklist`) all exist on www (checked against the sitemap). After the 301 is live, use Search Console's Change of Address only if the lovable.app property is verified for this account (it is: `https://emmaforyou.lovable.app/`).
**DNS:** no changes needed or made; MX, SPF, DKIM and the two verification records untouched.

## P2.3 Positioning (commit `53b5455`)
Homepage services section is now **"Websites, AI Automation & Digital Growth for Businesses"** with six core groups, each linking to a real page and a free tool or demo:
| Group | Page | Evidence/demo available |
|---|---|---|
| Website Design & Development | /services/website-design | Free prototype builder |
| Website Redesign & Optimisation | /expertise/website-redesign | Free audit, AI redesign tool |
| AI Automation & Business Workflows | /services/ai-automation | /solutions/automation demos |
| AI Receptionist & Customer Messaging | /ai-receptionist | Live demo |
| Ecommerce & Shopify | /services/ecommerce | Ecommerce Intelligence tools |
| Business Apps & Custom Software | /services/app-development | /solutions/business-apps demos |
Email, social, ads, SEO, UI/UX, WordPress, Web3, eBooks and consulting: "Also from EmmaForYou" links plus the full service explorer (nothing removed; no owner overrides existed). All six still need **verified client evidence** before claims of past results return.

## P2.4 Competitor dossier
Search engine data: Google US, English, desktop, 2026-11-29. Volume/KD: Serpstat. Ranking URLs: Firecrawl web search (US) and DataForSEO SERP. Referring domains: DataForSEO backlinks summary (2026-11-29). Firecrawl's web search is not identical to a Google SERP; positions are indicative.

### Website redesign services (5,400/mo, KD 11): intent = hire an agency
| # | URL | Offer / structure | USP | Ref. domains |
|---|---|---|---|---|
| 1 | phenomenonstudio.com/service/website-redesign-services/ | UX/branding/performance redesign | Design studio portfolio | 1,287 |
| 2 | impactplus.com/services/website-redesign | Redesign + team training | "A site your team can manage" | 14,124 |
| 3 | appnet.com/websites/website-redesign/ | What is a redesign → signs → protecting SEO → why us → FAQ; no proof, no prices | SEO protection | 1,134 |
| 4 | digitalsilk.com/web-design/website-redesign-services/ | ROI-focused agency page | Big-brand portfolio | not measured |
| 5 | superside.com/blog/website-redesign-services | "12 services" listicle | Comparison | not measured |
| 6 | 3plains.com, fiverr.com | Niche agency / marketplace | — | not measured |
**Gap EmmaForYou can address:** published price route, free audit + AI redesign concept first, explicit URL-keeping process. **Hard part:** authority (1,000+ referring domains). Expect this to take links, not just content.

### AI automation agency (4,400/mo, KD 19) / for small business (210, KD 3)
| # | URL | Offer / structure | Ref. domains |
|---|---|---|---|
| 1 | theaiautomationagency.ai | 90-day done-for-you offer; 7 automation categories; "100+ uses"; pricing table (call / £87 weekly support); partner logos; testimonials; revenue claim | 141 (site first seen Nov 2025) |
| 2 | dappasol.com/guides/best-ai-automation-agencies-for-small-business/ | Listicle | 95 |
| 3–7 | Reddit / Quora / LinkedIn threads | Discussions | — |
**Gap:** EmmaForYou has published monthly prices and working demos; the leader has neither demos nor prices. A clear "what we automate" category list linking to /solutions/automation demos plus a fixed first-project offer would match its structure honestly. **Most winnable cluster** (leader has 141 referring domains).

### AI receptionist for small business (3,600/mo, KD 34)
| URL | Type | Ref. domains |
|---|---|---|
| getnextphone.com/blog/best-ai-receptionist | Vendor comparison guide, tested picks, FAQ, prices | 660 |
| goto.com/connect/ai-virtual-receptionist | Product page | not measured |
| calldone.ai blog | Options guide | ~59 |
| neuralmarketer, salesbott, pfeifferdigital, dooza.ai | Guides | not measured |
| reddit.com/r/AIReceptionists, r/Entrepreneur | Discussions | — |
**Gap:** EmmaForYou is the only one with a free live demo of the experience; guide now covers cost, comparison, when not to use one (batch 1).

### Small business website design (1,900/mo, KD 8): intent = mostly informational
forbes.com/advisor (best practices), reddit r/smallbusiness ×2, dribbble.com tags, canva.com (builder), innovativemediacreators.com (examples), quora. **Not agency pages.** The service page alone won't match; a practical guide ("what a small business website needs, with examples") linking to the service would. Next batch.

### Shopify expert (1,300/mo, KD 1) / hire shopify expert
shopify.com/partners/directory, upwork.com, pro.fiverr.com, reddit r/shopify ×2, quora, ecommerce.folio3.com (hire page with $50–$200/hr). **Marketplaces dominate**; the realistic route is a **Shopify Partners directory listing** (requires a Shopify Partner account; owner) plus the hiring FAQ now on /services/ecommerce.

### Custom business software for small business (210/mo, KD 13)
buildableworks.com/industries/custom-software-for-small-businesses (356 RDs), vrinsofts.com (cost $20k–$60k claim; 2,118 RDs, mostly low quality), milesit.com listicle, zite.com, fively.dev, clutch.co/developers/small-business. **Gap:** working demos in /solutions/business-apps; an honest "buy vs build" guide.

## P2.5 Service page changes
| Page | Change | Commit |
|---|---|---|
| /services/ai-automation | Removed unsupported "500+ businesses across 3 continents" from the hero; specific FAQs (batch 1) | `53b5455` |
| /services/ecommerce (Shopify) | Factual hero; FAQs: what a Shopify expert does, how to hire, price route, timeline, Shopify vs WooCommerce | `53b5455` |
| /services/app-development | FAQs: what we build, Enterprise quote route, first version, ownership agreed in writing, buy vs build | `53b5455` |
| /expertise/website-redesign | Added "how often to redesign" and "keep my domain" answers (Appnet gap) | this commit |
| /portfolio/* | "Project" instead of "Case Study" in titles | `53b5455` |

Distinct intents checked: website-design (new build) vs website-redesign (existing site) vs /makeover (AI redesign tool) vs /website-audit (audit tool/explainer); /services/ecommerce is canonical for the Shopify expertise page (no duplicate).

## P2.6 Authority prospects
| Prospect | Relevance | Submission requirements | Cost | Editorial standard | EmmaForYou contribution | Status |
|---|---|---|---|---|---|---|
| Techpoint Africa | Nigerian tech/business readers | Full Doc to the guest address, subject "Guest Contributor" | Free | Original, not self-promotional, sourced data, no product reviews | Article "Before you put an AI assistant on your business WhatsApp" (**draft ready**, outreach-drafts.md §1) | Awaiting approval |
| TechCabal | African tech business | 300–400-word pitch / opinion submission | Free | New knowledge about a sector | Opinion pitch (§2) | Awaiting approval |
| Small Business Straight Talk | US small-business owners | Guest form ("experts in complementary fields") | Free (as published) | Practical | AI receptionist topic (§3) | Awaiting approval |
| BIGVU Small Business Spotlight | Small-business owners | Airtable form | Free (as published) | Owner stories | §4 (only with verified clients) | Awaiting approval |
| AlternativeTo, SaaSHub, FutureTools, TopAI.tools | Free-tool discovery | Account + listing form | Free tiers (grouglobal 2026 test) | Real, working tools | 4 free tools (§5 text) | Owner sign-up |
| Shopify Partners directory | Ranks #1 for "hire shopify expert" | Shopify Partner account | Free to join | Requires store work | Listing | Owner decision |
| GoodFirms, DesignRush, Clutch, F6S | Rank for agency/Nigeria terms | Accounts | Free basic tiers | Accurate profile | directory-profile.md | Owner sign-up |
**Verified new links: none.** Referring domains 2026-11-29 evening: **5** (unchanged).

## P2.7 Measurement status (evidence)
| Source | State | Evidence |
|---|---|---|
| GA4 `G-VQRT3F7Q5C` | **Working** | Headless Chrome (Vercel sandbox, iad1, 2026-11-29 ~16:58 PT): 0 Google requests before consent; after Accept, gtag loaded and `/g/collect` returned 204 for page_view (gcs=G101, npa=1) on 2 pages; `whatsapp_click` reached /g/collect; after "No thanks", 0 Google requests. These test visits appear in GA Realtime as US visitors. |
| GA4 key events | Pending | `generate_lead` can be starred once the first real lead event arrives; `whatsapp_click` now exists and can be starred. |
| Search Console | Domain property verified; data was "processing" at last check | Recheck when the owner's Chrome is online (this session's browser was offline) |
| Bing Webmaster | Verified, sitemap processing | — |
| First-party `site_events` | Working (independent of cookies) | — |
| Rank tracking | DataForSEO, settings above | Rerun 2026-12-13 / 12-27 |
| Referring domains | DataForSEO summary | 5 on 2026-11-29 |

## P2.8 Decisions still needed from the owner
1. Evidence per client (real URL + confirmation + permission) → projects move to class 1 and their results return.
2. `/testimonials` generated reviews: archive (recommended) or keep labelled.
3. The real refund/guarantee policy (pricing says money-back, Pro plan says results guarantee, terms say neither).
4. Reconnect Lovable to GitHub and publish (activates the 301).
5. Approve sending Techpoint / TechCabal / podcast drafts; sign up for directories and Shopify Partners.

---

# Phase 3: Google SEO execution (2026-11-29, night)
Execution record. "Verified" = observed on production or in the named tool on this date.

## P3.1 Search Console (owner's Chrome, account with the domain property)
| Item | Result | Evidence |
|---|---|---|
| `sc-domain:emmaforyou.online` performance | "Processing data, please check again in a day or so" (no query data yet) | Performance report, 28 days |
| Old property `https://emmaforyou.lovable.app/`, last 90 days (Oct 12–Nov 27) | **1 click, 39 impressions, CTR 2.6%, avg position 26.3**. Pages: `/` 1 click/24 impr; `/checklists/ai-automation-readiness-checklist` 10; `/expertise/marketing-promotion` 7; `/ai-receptionist` 5. Only 1 query shown ("book ai receptionist demo") | Performance → Pages |
| Sitemap | `https://www.emmaforyou.online/sitemap.xml`: submitted and read Nov 29, **Success, 442 discovered** | Sitemaps report |
| Homepage URL inspection | **Indexed**; crawled Nov 29 12:16 (Googlebot smartphone); user-declared canonical = Google-selected canonical = `https://www.emmaforyou.online/` | URL Inspection |
| Re-index request | Homepage: **"Indexing requested"** (it changed after the last crawl) | URL Inspection dialog |

## P3.2 Google Business Profile
- **Rules read** (support.google.com/business/answer/13763036, /3038177): a business must "make in-person contact with customers during its stated hours"; service-area businesses travel to customers and hide their address; online-only businesses are ineligible; virtual offices / P.O. boxes are not allowed; service area should stay within ~2 hours' drive of the base.
- **Owner's answer (2026-11-29):** the owner visits clients in person. → **Eligible as a service-area business.**
- **Created** in Business Profile Manager under the owner-chosen Google account: name **EmmaForYou**, primary category **Website designer** (Google has no AI-automation category), no customer-facing location, service area **Lagos, Nigeria**, website `https://www.emmaforyou.online/`. No phone (none published; not invented).
- **Status: NOT verified.** Google's next step asks for the owner's **mailing address** (hidden from the public; P.O. boxes not allowed) and then a verification method. Owner must complete it. "Worldwide" can't be a service area; overseas clients are reached through organic search, not the profile.

## P3.3 Production crawl (483 URLs: 444 sitemap + discovered internal links; Vercel sandbox iad1)
| Check | Result |
|---|---|
| Status | 481 × 200, 1 × 307 (`/login?next=…`, noindex), 1 × 404 (`/cdn-cgi/l/email-protection`) |
| Titles / descriptions | 0 missing; duplicates only on query-parameter variants that canonicalise to the clean URL; 20 titles > 65 chars |
| H1 | 0 multiple; missing only on 2 noindex app pages |
| Canonicals | All indexable pages self-canonical; noindex pages carry none (intended) |
| noindex in sitemap | 0 |
| Images without alt | 0 of 1,823 |
| JSON-LD | 0 invalid; Organization/WebSite/Person on all; BreadcrumbList 445, FAQPage 230, Service 222, BlogPosting/Article 129 |
| Orphans (in sitemap, no internal link) | `/lab`, 6 `/free-resources/*` toolkits (linked only after the lead form) |
| Indexable but outside sitemap | `/cases`, `/testimonials`, `/community/groups` |
| External links | 144; 2 × 403 (retaildive.com blocks bots; links fine in browsers) |
| Host variants | `http://emmaforyou.online` → 308 → 308 → www (2 hops); apex/http-www → 308 → www; `emmaforyou.vercel.app` → 200 with canonical www (kept on purpose for cron); **`emmaforyou.lovable.app` → 200, self-canonical, indexable (duplicate site; needs the Lovable reconnect)** |
| Trailing slash | `/services/website-design/` → **307** (temporary) |
| `/cdn-cgi/l/email-protection` | Cloudflare email obfuscation rewrites example addresses (e.g. hello@company.com) in 2 knowledge-base articles and `/ecommerce/profit` into a link that 404s for bots. Low impact; left as is |

**Fixed (commit `c3c344e`, verified on production):** trailing slash → **308**; `<title>` drops " | EmmaForYou" when it pushes past ~60 chars (og:title unchanged); `/cases` (100 procedurally generated case studies with invented results, no disclosure) and `/testimonials` (disclosed sample reviews) → **noindex** (pages kept, owner decides); `/lab` linked from the footer.

## P3.4 Core Web Vitals (Lighthouse 12, own run: the keyless PageSpeed API quota was exhausted)
| Page | Mobile perf / LCP / CLS | Desktop perf / LCP / CLS | SEO |
|---|---|---|---|
| `/` | 50 / **11.9 s** / 0 | 72 / 2.8 s / 0.026 | 100 |
| `/services/website-design` | 62 / 6.9 s / 0.023 | 91 / 1.4 s / 0.01 | 100 |
| `/services/ai-automation` | 63 / 7.0 s / 0.034 | 93 / 1.2 s / 0.009 | 100 |
| `/ai-receptionist` | 53 / 5.1 s / **0.289** | 94 / 1.2 s / 0.08 | 100 |
Causes found: the mobile LCP element was the hero subtitle, animated in JS from opacity 0 (waits for hydration); CLS on `/ai-receptionist` = "Web font loaded" shifts. Fixes: subtitle rendered as plain text (`5cab911`); metric-matched local fallbacks for Poppins/Inter (`3b8f19f`). After-values in P3.7.

## P3.5 Rank baseline (DataForSEO `serp/google-organic`, desktop, language en, 2026-11-30 01:57 UTC)
| Keyword | US | NG | UK | DE | FR | ZA |
|---|---|---|---|---|---|---|
| ai automation agency (depth 100) | not found | not found | not found | not found | not found | not found |
| website redesign services (100) | not found | not found | not found | — | — | not found |
| ai receptionist for small business (100) | not found | not found | not found | — | — | — |
| emmaforyou (10) | not found; **Google rewrites the query to "miaforyou"** | same | | | | |
| emmaforyou.online (10, US) | not found | | | | | |
Reading: the new domain is indexed but has almost no ranking signals yet (5 referring domains; brand not recognised as an entity). Brand signals are the first lever: verified Business Profile, consistent listings, `alternateName` in Organization/WebSite schema (added in `5cab911`), then `sameAs` once real profiles exist.

## P3.6 Authority
- Unlinked brand mentions: web search for "EmmaForYou" and "emmaforyou.online" outside the site found **none**.
- Directory/editorial prospects: unchanged from P2.6; **verified new backlinks: none.**

## P3.7 Core Web Vitals after the fixes (production, Lighthouse 12 mobile, 2026-11-30)
| Page | Before (simulated) LCP / CLS | After (simulated) LCP / CLS | After (DevTools-throttled, measured) FCP / LCP |
|---|---|---|---|
| `/` | 11.9 s / 0 | **7.9 s** / 0 | 3.6 s / 3.6 s |
| `/services/website-design` | 6.9 s / 0.023 | **5.0 s** / 0.019 | 2.8 s / 2.8 s |
| `/services/ai-automation` | 7.0 s / 0.034 | **5.3 s** / 0.03 | 2.8 s / 7.2 s |
| `/ai-receptionist` | 5.1 s / **0.289** | 5.1 s / **0.037** | 2.3 s / 2.5 s |
| `/expertise/website-redesign` | — | 5.0 s / 0.032 | 2.7 s / 6.8 s |
Fixes live: hero subtitle no longer JS-faded (`5cab911`); size-matched Poppins/Inter fallbacks (`3b8f19f`); Google Fonts CSS no longer render-blocking (`0d904e2`, fonts still load: 15 faces, no console errors, verified in Chromium). SEO score 100 on every page tested.
**Still open (development, next priority):** the app stylesheet is one large render-blocking file (Lighthouse: ~4.4 s of blocking under DevTools throttling on `/`) and the homepage JS bundle causes ~0.5–3 s of main-thread blocking. Splitting critical CSS and deferring below-the-fold homepage sections is the next CWV step. Lab numbers vary between runs; Google's field data (CrUX) for the new domain doesn't exist yet.

## P3.8 Indexing and submissions
| Action | Result |
|---|---|
| GSC sitemap | Success, 442 URLs (Nov 29) |
| Bing sitemap | Success, 442 URLs discovered (Nov 29), 0 errors |
| GSC request indexing | `/` requested; `/expertise/website-redesign` inspected (**indexed**), request refused: **daily quota exceeded** → retry 2026-11-30 for `/expertise/website-redesign`, `/services/website-design`, `/services/ai-automation`, `/ai-receptionist` |
| IndexNow (existing key `6981…c338.txt`, live) | 16 changed URLs submitted to api.indexnow.org and bing.com/indexnow: **HTTP 200** both |
| GSC Page indexing / Performance for the domain property | Still "processing" ~4 h later; recheck 2026-11-30/12-01 |

## P3.9 Directories
GoodFirms free listing: requires a **business-domain email** sign-up with password and email verification → owner. Clutch, DesignRush and The Manifest use the same model. Copy is ready in `directory-profile.md`; do **not** include portfolio outcome figures (claim `portfolio-outcomes` is hidden).

## P3.10 Owner actions (blocking)
1. **Verify the Business Profile:** Business Profile Manager → EmmaForYou → enter your real mailing address (hidden from the public; no P.O. box), then the verification method Google offers (often a video of you, your tools/work and a business document). Then add a phone number if you have a business line, hours, logo and photos.
2. **Directories:** sign up on GoodFirms/Clutch/DesignRush with a business email on your domain; paste the copy from `directory-profile.md`.
3. **Lovable:** reconnect GitHub and publish, so `emmaforyou.lovable.app` 301s to the canonical domain (today it serves a full duplicate, self-canonical, indexable).
4. **`/cases`** (100 generated case studies with invented results) and **`/testimonials`** (sample reviews): now noindex; decide whether to hide or replace them with real ones.

---

# Phase 4: SEO execution (2026-11-30)
Status key: **Verified** (observed on production / in the tool), **Done** (change made, effect pending Google), **Attempted**, **Pending**, **Blocked (owner)**.

## P4.1 Phase 3 fixes re-checked on production (Verified, 2026-11-30)
Trailing slash → 308; `/cases`, `/testimonials` noindex; shortened titles live; sitemap 446 URLs, 0 non-www; robots.txt points to the sitemap. 12 homepage testimonials unchanged (no diff to `TestimonialsPreview.tsx` since the backup commit `55a6ca1`).

## P4.2 Google Business Profile (ID 15462257085602639728)
| Field | Value | Status |
|---|---|---|
| Name / primary category | EmmaForYou / Website designer | Verified in editor |
| Business location | "No location; deliveries and home services only" (address hidden) | Verified |
| Service area | Lagos, Nigeria | Verified |
| Phone | 0915 300 5047 (+234 915 300 5047) | **Added**, shown on profile |
| Website | https://www.emmaforyou.online/ | Verified |
| Description | 496/750 chars, only facts published on the site | **Added**, saved |
| Services | Application development, Mobile app development, Software development (Google's), plus Website design, Website redesign, Shopify & ecommerce websites, AI automation & chatbots, AI receptionist for WhatsApp & web, Website audit & SEO | **Added (9)** |
| Hours | "Open with no main hours" | Pending: owner's real hours |
| Logo / photos | none | Pending: owner's real logo/photos |
| Verification | "Verification required" | **Blocked (owner): real mailing address, then Google's method** |
Only one EmmaForYou profile exists in the account (the account's other two businesses were not touched).

## P4.3 Indexing (Search Console URL inspection, 2026-11-30)
| URL | Google status |
|---|---|
| /services/website-design, /expertise/website-redesign, /services/ai-automation, /ai-receptionist, /services/app-development, /website-audit, /makeover, /blog/ai-receptionist-small-business, /blog/ai-consulting-small-business, / | **Indexed** |
| /services/ecommerce | **"URL is unknown to Google"** (200, indexable, self-canonical, in sitemap, linked from home/services). First in tomorrow's requests |
| /website-design-lagos | New today; in sitemap; IndexNow sent |
Request indexing: **refused twice: "Quota Exceeded"** (daily quota; resets on Google's day). Retry order: /services/ecommerce, /website-design-lagos, /services/website-design, /expertise/website-redesign, /services/ai-automation.
IndexNow (api.indexnow.org): 5 URLs incl. /website-design-lagos and /contact → **HTTP 200**.
Domain-property Performance/Page-indexing reports: still "processing" (verified 2026-11-29).
Lovable duplicate: `emmaforyou.lovable.app` still serves the old build (200, self-canonical, own sitemap). Repo redirect (`host-redirect.ts`, 7/7 tests: exact host, same path, cannot loop) reaches it only after the owner reconnects Lovable to GitHub and publishes.

## P4.4 Keyword recheck
Serpstat Google US (2026-11-30): website redesign services 5,400 / KD 11; website design services 4,400 / 46; ai automation agency 4,400 / 19 (commercial); website audit 3,600 / 6; ai receptionist for small business 3,600 / 34 (informational); small business website design 1,900 / 8; shopify expert 1,300 / 1; ecommerce website development 1,000 / 44; ai consulting for small business 590 / 3.
Serpstat Google UK: website redesign services 1,300 / 9; small business website design 1,000 / 32; shopify expert 390 / 12; ai receptionist for small business 140 / 5.
**New: DataForSEO (Google Ads), Nigeria, Oct 2026:** website design in lagos **480**, web design company in lagos **480**, website designer in lagos **480** (all LOW competition), website design company in nigeria 210, ai automation agency 170, website redesign services 110. Ranking Nigerian competitor (taculiadesigns.com.ng) has 16 referring domains → most winnable market.

## P4.5 Changes deployed (branch `seo-phase4`, merged to main, Verified on production)
- **New `/website-design-lagos`**: the business's real base and in-person service; H1 "Website design in Lagos", Service + FAQPage schema, links to website design / redesign / audit / ecommerce / pricing, phone, WhatsApp and booking CTAs; no local client names or results. 200, indexable, self-canonical, ~840 words, no console errors, no overflow (desktop + mobile).
- **Business identity (NAP) matches the Business Profile**: Organization schema `telephone`, `email`, `address` (Lagos, Lagos State, NG; no street), `areaServed` Lagos; phone + email on /contact and in the footer; footer "Based in Lagos, Nigeria" links to the Lagos page; contact FAQ corrected (in-person meetings across Lagos).
- `/services/ecommerce` title → "Shopify Expert & Ecommerce Website Development" (targets shopify expert 1,300/KD 1, ecommerce website development 1,000).

## P4.6 Authority (details: backlinks.md, directories.md, outreach-drafts.md §6–7)
- Current referring domains: 5, all scraper/spam (spam 15–55). **Real links: 0.** Nothing to disavow.
- Competitor gap measured for theaiautomationagency.ai (102 RDs), getnextphone.com (648), buildableworks.com (348), taculiadesigns.com.ng (16).
- GoodFirms: not a refusal; it needs a business-domain email. Form now **pre-filled** with help@emmaforyou.online in the owner's Chrome; owner sets password, passes the Cloudflare check, confirms the email.
- Editorial: Today Africa (contact@todayafrica.co) pitch and Peekwire flag text drafted. **Nothing sent.**
- **New backlinks acquired: none.**

## P4.7 Analytics
- GA4 property `a417721660p566235650`, stream 16441490941, measurement ID **G-VQRT3F7Q5C** (matches the site). Stream: "No data received in past 48 hours"; Events: none yet; key events: only GA defaults. `generate_lead` / `whatsapp_click` can't be starred until they arrive. Likely cause: consent-gated tag + GA's bot filtering of our headless tests; owner's Chrome sends GPC so it correctly never loads the tag. Recheck in 48 h; if still empty, test from a normal browser without GPC and accept cookies.
- First-party `site_events`, last 28 days: **7 search-referred sessions** (/: 4, /services/ecommerce: 2, /pricing: 1), 0 lead submissions, 4 WhatsApp clicks (≥1 was our test). Nov 28–30 session totals are inflated by our own browser tests.

## P4.8 Owner actions
1. **Business Profile verification**: enter the *real* mailing address (hidden from customers), complete Google's method. Never a generated or virtual address; Google suspends profiles for that.
2. Hours, logo, photos for the profile.
3. GoodFirms: finish the pre-filled sign-up; then Clutch, DesignRush, TechBehemoths with help@emmaforyou.online (copy in directory-profile.md).
4. Approve or edit the Today Africa email (§6); flag EmmaForYou on Peekwire (§7).
5. Lovable: reconnect to GitHub + publish (activates the 301 from lovable.app).

## P4.9 Next execution steps
1. 2026-12-01: request indexing for /services/ecommerce, /website-design-lagos, then the 3 commercial pages.
2. Recheck GSC Performance/Indexing once processed; record first queries and impressions.
3. When GA4 receives events, mark `generate_lead` and `whatsapp_click` as key events.
4. After the Business Profile is verified: add the Maps URL to Organization `sameAs`; add each live directory profile URL as it's verified.
5. Rank recheck 2026-12-13 (same DataForSEO settings), adding "website design in lagos" (NG) and "website designer in lagos" (NG).

## P4.10 Lagos rank baseline (DataForSEO, Google NG, en, desktop, depth 100, 2026-11-30 06:53 UTC)
| Keyword | EmmaForYou | SERP features | Local pack | Top organic |
|---|---|---|---|---|
| website design in lagos | not found within 100 (page live today, not yet crawled) | AI overview, local pack | RayHubs, Dleading Web Design, Mytehla | Top SEO Brands, Telegram, Cybo, macvertech.com, Surfweb |
| website designer in lagos | not found within 100 | AI overview, local pack, PAA | RayHubs, Dleading Web Design, DIGITO WEBS | Nigeria Business Directory, BusinessList.com.ng, macvertech.com, stackwebit.com, Top SEO Brands |
Reading: the local pack is driven by verified Business Profiles (verification is the biggest lever), and Nigerian directories rank on page 1 themselves (citations: backlinks.md #12).

---

# Phase 5: SEO audit (emmaforyou-seo-audit skill, 2026-12-01)
Sources: production crawl (Vercel sandbox iad1, 08:08 UTC: 461 URLs, 450 in sitemap, build `ec66ea9`), DataForSEO via Firecrawl (`serp/google-organic` depth 20, desktop, en; `keywords/search-volume` Google Ads; `domains/ranked-keywords`; `backlinks/summary`). Search Console not read: the owner's Chrome was offline.

**Verdict:** the redesign page targets the largest low-competition commercial cluster but was linked from only 3 pages (siblings: 458) because the Expertise menu left it out; fixed first. Second: Lagos rankings depend on owner steps (Business Profile verification, and listings on the directories that fill Lagos page 1).

## P5.1 Technical (Verified)
460 × 200, 1 × 404 (`/cdn-cgi/l/email-protection`, Cloudflare, known). 0 missing titles, descriptions or H1s; 0 duplicate titles/descriptions; 0 canonical mismatches; 0 noindex in sitemap; 0 invalid JSON-LD. Indexable outside sitemap: `/community/groups`. Orphans: 6 `/free-resources/*` (gated on purpose).

## P5.2 Rankings (live, 2026-12-01 ~08:10 UTC)
| Query | Market | Est. searches/mo | EmmaForYou |
|---|---|---|---|
| website design in lagos | NG | 480 | not in the first 20 results |
| web design company in lagos | NG | 480 | not in the first 20 results |
| website redesign services | US | 5,400 | not in the first 20 results |
| shopify expert | US | 880 | not in the first 20 results |
| emmaforyou | NG | — | Google shows "miaforyou" results; first EmmaForYou URL #13 (page 2), `/solutions/websites`; homepage not in first 20 |
DataForSEO ranked keywords: 0 (US), 0 (NG). Referring domains: 6 (was 5), spam score 43; no real links.
Lagos page 1–2 (both queries): local pack RayHubs (145 reviews), CKDIGITAL (136), Dleading (126) / DIGITO WEBS (91); organic dominated by lists and directories: GoodFirms, TechBehemoths, agencylist.com, BusinessList.com.ng, infoisinfo.ng, Warneo, TmatNetwork, topseos.com, 63webstudio "Top 5", Truelancer.
US "website redesign services": agency pages + Sortlist (twice); "shopify expert": Reddit, Quora, blogs, shopexperts.com (directory).
New NG demand: seo company in lagos 2,400; website developer / web designer in lagos 480 each; web design company in nigeria 210. US: website redesign 2,900; small business website redesign 1,900; shopify developer 2,400.

## P5.3 Content families
`/solutions` = 186 of ~450 indexable pages; 1,080 sibling pairs share ≥45% of 5-word phrases (max 70%, e.g. ai-invoice-assistant vs ai-bookkeeping-assistant). Templated. No evidence of harm yet (GSC page-indexing not processed); recheck "Crawled – currently not indexed" before acting; owner decision (noindex the sub-pages, keep the 6 hubs), never delete.

## P5.4 Change deployed
`/expertise/website-redesign` added to the navbar Expertise menu ("Build & systems", desktop + mobile). Branch `seo-redesign-nav` → main. Verification below.
**Verified on production (2026-12-01 ~08:25 UTC, build `e714b71`):** the link is in the server HTML of /, /services/ai-automation, /blog, /pricing, /website-design-lagos and /expertise/website-redesign (all 200 and self-canonical). IndexNow sent for /expertise/website-redesign and / to api.indexnow.org and bing.com/indexnow: HTTP 200 both. Testimonials untouched (0-line diff to `TestimonialsPreview.tsx` since `55a6ca1`). Search Console request indexing: pending, because the owner's Chrome was offline.
Report: Docs artifact "SEO audit" (2026-12-01).

## P5.5 Brand logo and site icon: founder portrait (2026-12-07)
Owner's instruction: use the founder portrait for all SEO and the favicon. Built from plain square crops of `/images/emmanuel.webp` (the same photo the owner sent; the sent screenshot's name banner was left off: unreadable at icon size, and its name order "Emmanuel Akinloye Oluwaseun" differs from the site's "Emmanuel Oluwaseun Akinloye").
- Files: `favicon.ico` (16/32/48, face crop), `icons/favicon-48.png`, `icons/favicon-96.png`, `icons/emmanuel-logo-192.png`, `icons/emmanuel-logo-512.png`, `icons/apple-touch-icon.png` (180), `icons/icon-512.png` (replaced the gold "E").
- Organization `logo` is now an ImageObject → `/icons/emmanuel-logo-512.png` (512×512).
- **Verified on production** (build `239c739`, 2026-12-08 ~02:50 UTC): the four icon link tags and the logo JSON-LD are in the homepage HTML, and every file returns 200 with the right content type. IndexNow sent for / and /about: HTTP 200 (api.indexnow.org and bing.com).
- Google shows the new favicon only after it recrawls the homepage (days to weeks). Search Console "Request indexing" for / is pending: Chrome did not respond.
- Owner actions: upload the same logo to the Google Business Profile (Photos → Logo), GoodFirms (480px) and TechBehemoths (220px).
- Directory owner-confirmed facts (2026-12-01): founded 2020, team 10–49, 25–40 projects/year, project size $1,000+.

---

# Phase 6: Growth campaign session (2026-12-08)
Owner's brief: "Master SEO, Google ranking & AI visibility growth campaign" + directory criteria (selective, evidence-led). Search Console, Business Profile and directory sign-ups were blocked all session: the owner's Chrome was unreachable.

## P6.1 Baseline (Verified, 2026-12-08 ~08:55 UTC)
- **Crawl** (Vercel sandbox iad1, build 4ec2629): sitemap 478 URLs; 517 crawled; 515 × 200, 1 × 307 (`/login?next=…`), 1 × 404 (`/cdn-cgi/l/email-protection`, Cloudflare). Soft 404s: none. Pages carrying noindex that the crawl reached: 12, all intentional (/cases, /testimonials, /login variants, /portal, /dashboard, /account, /interns, 2 community, 1 ecommerce account page). The other ~200 of the 216 "Excluded by noindex" in Search Console are URLs the crawl cannot reach (old/unlinked URLs). The exact list needs the Search Console export (owner's Chrome).
- **Priority pages:** all 9 (/services/website-design, /expertise/website-redesign, /services/ai-automation, /ai-receptionist, /services/ecommerce, /services/app-development, /website-audit, /makeover, /website-design-lagos) are 200, indexable, self-canonical and in the sitemap, with 512–513 internal links. /expertise/website-redesign went from 3 to 513 internal links (P5.4 fix confirmed).
- **AI crawler access:** robots.txt allows all public pages to OAI-SearchBot, ChatGPT-User, PerplexityBot, Bingbot and others. Each crawler's user agent (Googlebot, Bingbot, GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot, Claude-SearchBot, CCBot) received the full page with 200 (tested from Vercel IPs; Cloudflare may treat verified bot IPs differently).
- **Live Google positions** (DataForSEO, desktop, en, depth 50): EmmaForYou is **not in the top 50** for ai receptionist for small business (US), website redesign services (US), small business website redesign (US), ai automation for small business (US) or free website audit (US). For website designer in lagos (NG) it is not in the top 50.
- **Brand:** "emmaforyou" (US) → Google shows "miaforyou" results (unrelated, partly adult sites); no EmmaForYou result in the top 20. "emma for you website design" (NG): not in the top 20. Cause: too few external mentions of the brand string for Google to treat it as an entity; on-site naming is already consistent (titles, Organization and WebSite name "EmmaForYou", alternateName "Emma For You"). Fix = external mentions (verified Business Profile, directory profiles, editorial). No schema change is warranted.
- **Demand** (Google Ads, monthly): saved in `docs/seo/keyword-volumes-2026-12-08.tsv`. Strongest low-competition commercial terms: US website redesign services 5,400; ai receptionist for small business 3,600; ai virtual receptionist 2,900; website design services 4,400; ai automation agency 4,400; website audit 3,600. UK: website designer 6,600; ai receptionist 1,300. South Africa: low volumes (website designer 880). Nigeria: seo company in lagos 2,400; digital marketing agency in lagos 590; web design company / website designer in lagos 480 each.

## P6.2 Duplicate hosts
| Host | Before | Now |
|---|---|---|
| emmaforyou.online (apex) | 308 → www | unchanged |
| **emmaforyou.vercel.app** | 200 on every page (canonical → www); GSC showed site:vercel.app queries and vercel.app referring pages | **308 → same path on www** for GET/HEAD page requests; /api/* and /_* still 200 (pg_cron calls them) |
| preview hosts (*-di-sco-sundays-llc.vercel.app) | X-Robots-Tag noindex | unchanged |
| emmaforyou.lovable.app | 200, **self-canonical, indexable** old build (a0e91a8) | **Blocked: owner.** Reconnect the Lovable project to GitHub and publish, which ships the 301 already in the repo; Lovable's database is also unreachable |
Change: `src/start.ts` `legacyHost` middleware (branch `seo-host-consolidation`, commit 0ad49e3). **Verified on production** 2026-12-08 09:07 UTC: www pages 200; emmaforyou.vercel.app/ and /services/website-design?x=1 → 308 to www with the query kept; emmaforyou.vercel.app/api/site-config-status 200. pg_cron after deploy: blog/agents/inspiration ticks at 09:04 and 09:10 UTC succeeded, net responses 5 × 200.

## P6.3 AI visibility benchmark (round 1, 2026-12-08 ~09:05 UTC)
Google (DataForSEO live SERP, desktop): an AI Overview was shown for 4 of 5 questions; the Overview text and cited sources were not returned by the data source, so citations are **not established**. EmmaForYou is in neither the top-10 organic results nor any visible Overview data.
| Platform | Question | EmmaForYou appeared | Cited | Who appeared (organic top 10) |
|---|---|---|---|---|
| Google (US) | which agencies help small businesses implement ai automation | No | unknown (AIO text not returned) | comparebiztech, Toolify, datarecovee, Amenity Technologies, Infinite Rankers, aiagencymap, AIINX, Prismetric |
| Google (US) | where can a business find an ai receptionist implementation service | No | — (no AIO) | SelectedFirms, BBN Times, inexusagency, Onstipe, turbocall, Helplama, cgtsai, Appscribed, novam.us |
| Google (US) | which agencies provide shopify development and ecommerce solutions | No | unknown | Fyresite, SelectedFirms, Impulsebyte, KNB Communications, psdtowp, Sermondo, Agency Partner Interactive |
| Google (US) | who can help a business redesign an existing website | No | unknown | Silva Marketing, Lean Labs, Influencer Marketing Hub, Refresh Digital Strategy, Upclues, RankFirms, Awesomic |
| Google (NG) | which agencies help small businesses implement ai automation in nigeria | No | unknown | Jorion Technologies, Techzoid, Nanocodes, pinnacletechhub, abtoshdigitalservices, Albanny Technologies, Oxgital |
| Google (NG) | who provides website design services for small businesses in lagos | — | — | lookup failed; retry next round |
ChatGPT, Perplexity, Gemini and Copilot: **not tested**; they need the owner's browser. Repeat the round once Chrome is back, and monthly after that. Pattern worth acting on: lists and roundups (SelectedFirms, RankFirms, aiagencymap, Sortlist, GoodFirms) are what these answers draw on, so directory and roundup inclusion is the AI-visibility lever as well as the SEO one.

## P6.4 Directories: evaluated against the owner's 9 criteria (details: directories.md)
Link status was checked on live competitor profiles: Agency List **followed**; GoodFirms **nofollow**; TechBehemoths **nofollow** (profile indexable); Clutch: link goes through an r.clutch.co tracking redirect (no direct link), profile indexable; DesignRush **nofollow**; Finelib (Nigerian) **followed** but needs a street address; BusinessList.com.ng: **paid only** (Basic ₦42,000 one-time, Premium ₦140,000/yr, Lifetime ₦210,000), and its category pages rank #9 and #12 for "website designer in lagos".

## P6.5 Status board (2026-12-08)
- **Completed and verified:** vercel.app → www 308 (P6.2); founder-portrait favicon and Organization logo (P5.5); redesign page internal links (P5.4).
- **Implemented, not yet measured:** both of the above (Google recrawl pending).
- **Submitted, awaiting approval:** Agency List claim and submit (verification email sent to help@; owner must click it); indexing request for /services/ecommerce (2026-12-01).
- **Published and live:** no directory listing or backlink verified live yet.
- **Pending owner action:** Agency List email link; GoodFirms and TechBehemoths logo upload, then I finish the steps (the form state may be lost: re-check); Business Profile verification and logo; Lovable reconnect and publish; approve outreach drafts §6–§11; decision on BusinessList.com.ng (paid).
- **Blocked:** everything that needs Search Console (216 noindex list, 9 crawled-not-indexed, soft 404s, query/page data), AI benchmark on ChatGPT/Perplexity/Gemini/Copilot, GA4 check.
- **Not started:** Clutch, DesignRush and F6S sign-ups; Behance portfolio profile; solution-page classification (needs the GSC report).

## P6.6 Search Console (read 2026-12-08 ~09:30 UTC, owner's Chrome, u/0; data 2026-11-29 to 12-06)
**Performance (28-day view; data starts 11/29):** 4 clicks, 827 impressions, CTR 0.5%, average position 36; 152 queries, 199 pages, 73 countries (US 413 impressions / 3 clicks, UK 75, Brazil 34, Nigeria 31 / 1 click, Australia 26).
- **Impressions by family:** blog 52 pages / 316 impressions (1 click); knowledge-base 11 / 128 (1); solutions 33 of 186 pages / 93 (0); expertise 21 / 92; services 8 / 30; community 12 / 26; portfolio 4 / 20; niche 6 / 14. Commercial pages are barely shown: /services/website-design 6 impressions (avg position 31.5), /ai-receptionist 4 (35.5), /services/ai-automation 2 (49.5), /services/app-development 1, /website-audit 3 (4.0), /makeover 10 (14.6), /website-design-lagos 2 (5.0), /pricing 4 (70), /contact 4 (34).
- **Brand:** "emmaforyou" 12 impressions at **average position 40.9**; "emma 4 you" 2 (8.5); "emmanuel oluwaseun" 1 (9); "ai receptionist emma" 2 (43.5); "meet emma the ai receptionist" 1 (51); "emma wordpress" 13 (28.1). Google has not yet tied the brand string to the site.
- **Duplicate host:** 13 "site:vercel.app …" queries with 1–17 impressions each, now handled by the 308 (P6.2). `http://www.emmaforyou.online/` also appeared (4 impressions); it already redirects to https (checked 2026-12-08).
- The "Generative AI features" report showed the same totals as web search (827 impressions), so impressions inside AI features cannot be separated. AI-feature visibility: **not established**.

**Indexing:** 306 indexed / 354 not indexed.
| Reason | Count | Finding | Action |
|---|---|---|---|
| Excluded by noindex | 216 | 204 /inspiration/* (third-party gallery entries, noindex by design), 3 /showcase (including literal `/showcase/$slug`), 3 community, 2 login variants, /account, /interns, /testimonials, /cases | All intentional. None commercial. Keep |
| Alternate page with proper canonical | 113 | Parameter URLs (e.g. /community?topic=…, /?proto_kind=…) and vercel.app copies canonicalised to www | Expected; vercel.app copies now 308 |
| Page with redirect | 11 | Trailing-slash and apex/http variants (308s by design) | None |
| Soft 404 | 2 | `/?proto_kind=website&proto_idea=…` (prototype-builder prefill link; canonical → /) and **/solutions/mobile-desktop/desktop-application** | Keep the first. The second is evidence for the solution-page review |
| Not found (404) | 2 | `/checklists/$slug`, `/solutions/$category/`: route templates Google extracted from the JavaScript route manifest; real links render correct URLs | Harmless (404 is correct for non-existent URLs). No action |
| Blocked by robots.txt | 1 | Disallowed area (/api, /dashboard or /portal) | Intended |
| Crawled – currently not indexed | 9 | 5 community posts, 3 solution pages (/solutions/business-apps/reputation-management, /solutions/industries/manufacturing, /solutions/websites/vendor-portal), 1 auto-published news article (/blog/sheins-ftc-settlement-…) | Solution pages: first Google evidence for the P5.3 overlap; Google is choosing not to index them. Recheck in 2–4 weeks; if the count grows, differentiate the solution pages with impressions and noindex the zero-impression duplicates (owner decision, never delete) |

**Solution pages (186):** 33 earned impressions (93 total, 0 clicks) in the first week; 3 are crawled-not-indexed and 1 is a soft 404. Too early for page-by-page decisions; the next read should be ≥2026-12-22, when 3+ weeks of data exist.

## P6.7 Lovable reconnect (2026-12-08 ~20:25 UTC)
Owner reconnected Lovable to GitHub and published. Live check: emmaforyou.lovable.app still serves build **b40cf58** (built 2026-11-18, an ancestor of main), so the 301 in `src/lib/host-redirect.ts` is not live yet. Lovable's database answers again (`select 1` OK; site-config failures 0). This commit triggers a sync from main.

### P6.7 follow-up (2026-12-08 ~21:00 UTC)
- **Lovable sync:** Lovable's Git settings show the link is correct (Emmy-ints/emmaforyou, branch main, Connected) but report "GitHub is 41 commits ahead of Lovable", last synced 20 days ago. "Re-check" does not pull. The last 10 commits Lovable did pull (up to b40cf58) all show "Build unsuccessful". Its history check found 20 deleted files in the repo history. emmaforyou.lovable.app remains on b40cf58. This commit is a second push to trigger the pull.
- **Interns:** 9 intern profiles copied from the Lovable database into the live Supabase database (nothing deleted); /interns shows them on www.
- **Agency List:** profile live and verified, followed link: https://agencylist.com/agencies/emmaforyou/. First verified backlink.
- **Leads:** copy of 8 Lovable leads pending (Lovable free-plan query limit).
- **2026-12-08 ~20:47 UTC:** owner relinked Lovable to OhitsdiscosundaysLLC/emmaforyou (main). This commit is pushed to the new address to trigger Lovable's pull.
- **2026-12-08 ~20:50 UTC: Lovable synced and published.** Lovable pulled main (0e48541) after the relink and was published. Live check from a Vercel sandbox: `emmaforyou.lovable.app/`, `/services/website-redesign` and `/interns` each return **301 → https://www.emmaforyou.online/<same path>**. The lovable.app duplicate is now consolidated onto www; www serves 0e48541.
- **2026-12-08 ~21:28 UTC: leads copied.** 8 leads (all anonymous Business Analyser results, source `analyser_teaser`, no contact details) copied from the Lovable DB into the live DB with their original ids and dates. Lead-alert triggers (`notify_new_lead`, `agent_on_form`) were disabled for the insert and re-enabled (both enabled afterwards). Nothing deleted.
- **Data check:** md5 over every lead column (ordered by id) is identical in both databases (a4f79334…); interns 9 = 9 with identical md5 over id, slug, display_name (682c05fa…).

## P6.8 Visibility check and fixes (2026-12-08 ~21:30–22:00 UTC)
**Owner report:** "not seeing my website on some search tags".

**Live Google checks (DataForSEO, en, 2026-12-08):** emmaforyou.online is **not found** for: "emmaforyou" (NG, depth 30: Instagram/linktree/other people's accounts with the same name), "emma for you" (NG, 30), "website design in lagos", "web design company in lagos", "website designer in lagos", "website design company in nigeria", "ai automation agency nigeria" (NG, 100), "website redesign services", "ai receptionist for small business" (US, 100). "whatsapp chatbot for business nigeria" failed (provider 502): unknown.

**Search Console:** 306 indexed / 354 not indexed. 28 days: 827 impressions, 4 clicks, avg position 36; brand "emmaforyou" avg position 40.9; ~90 impressions came from `site:vercel.app` searches (the duplicate host, now 308).

**Bing (feeds ChatGPT search and Copilot): the site was not indexed at all.** `site:emmaforyou.online` returned another site; brand search shows other people's Instagram/Tumblr accounts and the GitHub repo (#8). Bing Webmaster Tools: sitemap read 2026-12-06 (469 URLs discovered) but the homepage was "Discovered but not crawled". Live URL test: "URL can be indexed by Bing".

**Done:**
- Bing: homepage "Request indexing" + 93 priority pages via URL Submission (services, Lagos, about, pricing, contact, book, expertise, portfolio, niche, compare, solution categories). IndexNow: all 491 sitemap URLs sent to api.indexnow.org (200), bing.com (200), yandex (202); key file 200.
- Code (commit 3fd454e, preview checked, merged, live on www): Organization `sameAs` (only the verified Agency List profile; list in `SAME_AS`, src/lib/seo.ts), `foundingDate` 2020, `numberOfEmployees` 10–49 (owner-confirmed); alt text on portfolio card images and the hero founder portrait (empty-alt images on the homepage 10 → 3; the 3 left are decorative logo marks inside aria-hidden). Testimonials untouched.
- Google: homepage re-crawl requested (URL Inspection → "added to a priority crawl queue").

**Checked and fine:** robots.txt allows Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, PerplexityBot, Claude bots; all get 200; llms.txt 200; sitemap 491 URLs; homepage title/description/canonical/robots correct; Organization/Person/WebSite/Service/FAQ JSON-LD with @ids present.

**Diagnosis:** on-page and AI-crawler access are not the bottleneck. The gaps are (1) Bing index (now submitted), (2) brand entity: other accounts named "emmaforyou" own the brand results and the site had no sameAs, (3) authority: one verified followed backlink (Agency List).

**Owner actions that move this most:** official EmmaForYou profiles (LinkedIn company page, Instagram, Facebook, X) that link to www.emmaforyou.online → add each to `SAME_AS`; Google Business Profile verification; GoodFirms/TechBehemoths logo upload; Clutch/DesignRush sign-up; approve outreach drafts.

**Recheck:** Bing index (site: and brand) and Google brand position on 2026-12-13 with the rank recheck.

## P6.9 Directory listings (2026-12-08 ~22:40 UTC)
Owner reported logos uploaded on GoodFirms/TechBehemoths and sign-ups on Clutch/DesignRush. Live state found and work done (logo uploads now work from this session):
- **GoodFirms:** form was empty (earlier logo upload not saved). Step 1 filled and saved (logo, name, tagline, founded 2020, 10–49, hourly rate NA, website, phone, help@, description, 3 reasons, ChatGPT as AI tool): profile 20%. **Blocked at step 2 (Locations): street address + postal code required.**
- **TechBehemoths:** restored the 2026-12-01 draft; step 1 complete (logo uploaded, website, 2020, description 1,461 chars of confirmed facts). **Blocked at step 2: street address + postcode required; hiding the address is a paid feature.** Draft kept in the open tab/browser.
- **Clutch:** onboarding steps 1–3 done and saved (goal: leads; company info, tagline, description, logo, $1,000+ minimum, hourly N/A). **Blocked at step 4: HQ zip code + street address required (validated in 7–10 business days).**
- **DesignRush:** agency info step filled (logo 600×300, slogan, short description, overview) and saved. **Blocked: requires at least 3 featured client names and 3 photos/videos;** no portfolio client is verified (portfolio-evidence.ts), so none entered. Locations step follows.
No address, client name or photo was invented.
- **Update ~23:00 UTC:** owner approved naming the 12 homepage testimonial clients. DesignRush step 2 now complete: 10 featured clients (name, business type, city from the testimonials), 3 photos (founder portrait, live homepage and /ai-receptionist screenshots), logo 600×300. Saved at step 3 (Locations), which also needs a street address + postcode. Owner says the address was given before: not found in repo docs, site settings DB or the Business Profile (still "Lagos, Nigeria — verification required"); asked again.

## P6.10 New service lines live (2026-12-08/09)
Games (3 pages), architecture/interiors/3D (3), writing/editing/translation (4), video & animation (5: /services/video-animation,
/expertise/2d-animation, 3d-animation, motion-graphics, explainer-videos). All 200, self canonical, index, FAQPage, "Custom quote"
(no invented prices or timelines). Sitemap 506 URLs; IndexNow 200 ×3 (api.indexnow.org, Bing, Yandex) on 2026-12-09.
Google "Request indexing" still to do for /services/writing-translation and /services/video-animation (needs the owner's Chrome).

## P6.11 Office addresses (2026-12-09, owner-provided)
Owner-confirmed 2026-12-09: Lagos = business address, not an office (15 Martins Street, Lagos Island, Lagos 101001);
US = mailing address only (7661 Arundel Mills Blvd #1033, Hanover, MD 21076). Neither is called an office anywhere;
only the Lagos address is in Organization `address` (no Place/location markup). Single source `src/lib/offices.ts` → Organization `address`/`location` JSON-LD, Contact ("Our offices"),
/website-design-lagos, Ask Emma answer, agents' company knowledge. Live on fb87dca. The US address is a suite/mailbox-style address:
don't use it for a Google Business Profile (GBP rejects mailboxes); fine for directories that accept a mailing address.

## P6.12 Emma AI (master spec phase 1, 2026-12-09)
Homepage Emma AI section (2nd section, flag `home-emma-ai`) sharing one conversation with the floating button; sales stages,
full catalogue + offices in every answer, consent-based team handover (`/api/assistant-escalate` → tool_requests + owner email
trigger), admin `/dashboard/emma` (inbox, unanswered questions, lead CRM, knowledge sync, 7-day content coverage per family),
blog engine topic areas + feeds for every service family. Fixed: tool_requests rejected "Ask Emma (qualified)" and
"AI assistant chat (qualified)" leads (name check), now allowed.

## P6.13 Emma AI completion (2026-12-09)
- Content families derived from the live catalogue (`lib/content-families.ts`): 22 active (the owner's 17 + lead gen,
  UI/UX & copy, Web3, strategy & coaching, eBook publishing); unclaimed services become their own family.
- Engine: per-family targeting (only families a story is about), destination blog / knowledge base / resource, tokens and
  cost recorded per run, monthly cap $0.50 (owner) paced per day. First measured runs: $0.0026 and $0.0012.
- Knowledge sync without deploys: triggers → `knowledge_sync_queue` → `knowledge_sync_process()` every minute →
  `knowledge_documents` (versioned, archived on unpublish, retries, log). Tested on production 2026-12-09 with a
  business fact: published → Emma answered it; changed → only the new value; archived → Emma declined to guess.
- Resource library at /free-resources (search, types, topics, tags, related; downloads only for real files) and
  database knowledge-base guides with sources + AI note; both in the sitemap and in Emma's knowledge.

## P6.14 Permanent content safeguards (2026-12-09, owner request)
- Content record: DB trigger logs every publish/update/unpublish/archive/delete (blog, KB, resources, Emma facts) with reason + actor
  in `content_audit_log`; backfilled the 16 existing published items and the Mazda unpublish (reason: relevance, owner-approved).
- Removal verification: `/api/content-guard` (cron every 10 min) checks each removal for 404, sitemap absence, Emma knowledge
  absence and leftover internal links → verified / needs attention (dashboard → Content record).
- Relevance check before publication: deterministic family fit + AI review requiring a distinct user need; failure = no publish.
- Bulk-delete guard on content, conversations, leads, tool_requests, lead_crm (needs an authorised reason).
- SEO cleanup monitor: daily batched crawl, reports outdated/broken internal links, orphans, duplicates, sitemap inconsistencies
  (dashboard → SEO monitor). Reports only.
- Spending limit $0.50/month and daily target 4 unchanged; settings changes now recorded in `blog_settings_history`.
- Verified on production (ead02e4): Mazda removal → verified (404, not in sitemap, not in Emma's knowledge, no internal links).
  First crawls: 516/518 URLs. Fixed 2 false positives in the monitor itself (Cloudflare `/cdn-cgi/l/email-protection`
  links; `/community` links were filtered out → false "orphans"). Real findings left for the owner: duplicate titles
  (a) /blog/5-signs-ready-to-scale vs /knowledge-base/5-signs-ready-to-scale (different pages, same title);
  (b) two engine articles on the same OpenAI–Salesforce story (2026-12-04 and 12-05) with the same search title —
  consolidation (unpublish one + 301) needs the owner's OK. Engine now refuses a search title already used by a live article.
  Cron `emmaforyou-content-guard` succeeding every 10 min. daily_target 4, cap $0.50: unchanged.

## P6.15 Indexing + directories (2026-12-10, owner's Chrome)
- Search Console: /services/writing-translation was "Crawled - currently not indexed" → **Indexing requested** (Google:
  "URL was added to a priority crawl queue"). Not indexed until URL Inspection says so.
- Search Console: /services/video-animation → URL Inspection says **"URL is on Google – Page is indexed"** (no request needed).
- GoodFirms: listing status shows **REJECTED** (reason not shown). Completed the missing steps (Lagos business address,
  services Web Design 40 / AI 30 / E-commerce 30 with focus areas, Small Business 100%, industries split by the 12
  portfolio projects) → "submitted for review"; dashboard badge still REJECTED. Not live. Owner: ask GoodFirms
  (support/research team) to re-review.
- Clutch: onboarding finished (Lagos business address, 1 employee at that address, Web Design 40 / AI Dev 30 /
  E-Commerce Dev 30). Dashboard: "under review and currently not published". Location validation 7–10 business days.
- DesignRush: locations + services (10) + areas of expertise + industries + Small Businesses → "Your profile is under review".
- TechBehemoths: restored 8 Dec draft; Lagos location (site auto-labels the only location "Head Office"; owner may
  want to check the wording), 4 service lines, 8 industries, Small Business ($500k–$1M band, owner to adjust),
  no portfolio (no real screenshots) → "Your company has been submitted!". Not live until approved.
- No paid upgrade accepted on any site. US mailing address not added anywhere (mailbox; directories show it as a location).
