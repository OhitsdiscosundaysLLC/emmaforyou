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
