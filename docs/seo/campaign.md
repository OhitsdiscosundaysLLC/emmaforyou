# Organic ranking campaign

Everything below is measured, with source and date, unless it is marked **estimate** or **recommendation**.

## 1. Baseline (recorded 2026-11-29, before batch 1)

### Search Console
| Property | Period | Clicks | Impressions | Avg. position |
|---|---|---|---|---|
| `https://emmaforyou.lovable.app/` (old address) | 2026-10-12 → 2026-11-27 | 1 | 39 | 26.3 |
| `sc-domain:emmaforyou.online` (verified 2026-11-29) | — | "Processing data" (no data yet) | — | — |

Pages with impressions (old property): `/` 24 impr, 1 click, pos 11.0 · `/checklists/ai-automation-readiness-checklist` 10 impr, pos 67.2 · `/expertise/marketing-promotion` 7 impr, pos 5.3 · `/ai-receptionist` 5 impr, pos 16.0.
Only query reported: "book ai receptionist demo" (1 impr, pos 63). Countries: US 20 impr, Singapore 6, Nigeria 4 (the only click), Bangladesh 4, others 1 each.

URL Inspection (2026-11-29): `/`, `/services/website-design`, `/services/ai-automation`, `/services/email-marketing`, `/expertise/seo`, `/blog/ai-receptionist-small-business` are indexed. `/ai-receptionist` and `/blog/ai-consulting-small-business` were "URL is unknown to Google". `/services/ai-automation` and `/expertise/seo` show "Page is not served over HTTPS" from an old crawl (current site is HTTPS-only; recrawl requested).

### Ranked keywords and backlinks (DataForSEO, 2026-11-29)
- Ranked keywords for emmaforyou.online in Google US: **0**.
- Backlinks: 5 from 5 referring domains (1 nofollow), domain rank 0.

### Live Google results (DataForSEO SERP, desktop, 2026-11-29)
| Keyword | Market | Monthly searches (Serpstat) | Difficulty | EmmaForYou | What ranks | Winnable? |
|---|---|---|---|---|---|---|
| website design company | US | 12,100 | 13 | not in top 100 | Directory "best agencies" lists (DesignRush etc.), local pack | Only via directory listings |
| email marketing services | US | 9,900 | 15 | not in top 100 | Reviews of email *software* | No: intent is tools, not agencies |
| ai receptionist | US | 74,000 | 37 | not in top 100 | Receptionist software and guides | Hard: product intent |
| ai automation agency | US | 4,400 | 19 | not in top 100 | Small agencies' "for small business" pages + lists | Yes, medium-term |
| ai receptionist for small business | US | n/a (long tail) | n/a | not in top 20 | Small sites' guides: neuralmarketer, salesbott, pfeifferdigital, dooza, calldone, getnextphone | **Yes** |
| ai consulting for small business | US | n/a (long tail; "ai consulting" 8,100, KD 6) | n/a | not in top 20 | Cost guides: multiqos, talentelgia, vendasta, cloudmotiv, paretotalent | **Yes** |
| website redesign services | US | 5,400 | 11 | not in top 20 | Agency service pages titled "Website Redesign Services" | Yes, needs a dedicated page |
| small business website design | US | 1,900 | 8 | not in top 20 | Lists and how-to guides | Medium |
| digital marketing agency in nigeria | NG | 1,000 | 3 | not in top 100 | GoodFirms, StarNgage, Nairaland, listicles | Via directories + a Nigeria page |
| website design company in nigeria | NG | 210 | 5 | not in top 100 | Agencies, DesignRush, F6S, ensun.io, listicles | Via directories |

## 2. Why competitors rank (gap report)

For the winnable long-tail terms, the ranking pages are **not** big brands. They win because they:
1. Open with a one-paragraph **quick answer**.
2. Give **cost ranges**, often citing dated sources ("updated September 2026").
3. Use **comparison tables** (options, tools, engagement types).
4. End with an **FAQ** (and FAQPage markup).
5. Show an **updated date**.

EmmaForYou had none of these on its matching pages. Its unique advantage: a **live AI receptionist demo** and published prices, which none of the guide sites have.

Backlinks are thin on both sides: `calldone.ai` ranks top 6 with ~59 referring domains, mostly spam; its genuine ones are GoodFirms, SaaSHub, LaunchIntel and AI-tool directories. `theaiconsultingnetwork.com` (764 referring domains) earns many from podcast guest appearances and AI directories.

## 3. Opportunity scoring

Score = monthly searches × (100 − difficulty)/100 × intent weight (transactional 1.5, commercial 1.2, informational 0.7) × SERP winnability (1.0 small sites/guides rank, 0.5 agency pages, 0.2 directories/tool reviews) × fit (1 = confirmed service). Long-tail terms without measured volume use the head term's volume × 0.1 and are marked **estimate**.

| # | Keyword | Target page | Score | Status |
|---|---|---|---|---|
| 1 | ai receptionist for small business | /blog/ai-receptionist-small-business (+ /ai-receptionist) | 3,260 (estimate) | **Batch 1 done** |
| 2 | ai consulting for small business | /blog/ai-consulting-small-business (new) | 914 (estimate) | **Batch 1 done** |
| 3 | ai automation agency | /services/ai-automation | 3,207 × 0.5 | Batch 2 |
| 4 | website redesign services | new /expertise/website-redesign | 4,806 × 0.5 | Batch 2 (needs owner OK for service page) |
| 5 | small business website design | /services/website-design | 1,749 × 0.5 | Batch 2 |
| 6 | law firm website design | /services/website-design + niche page | 2,160 × 0.5 | Batch 3 |
| 7 | mobile app development company | /services/app-development | 3,456 × 0.5 | Batch 3 |
| 8 | website audit (free) | /website-audit | 2,030 | Batch 2 (tool page, like /ai-receptionist) |
| 9 | digital marketing agency in nigeria | directories + Nigeria page | via listings | Owner sign-ups |
| 10 | website design company in nigeria | directories | via listings | Owner sign-ups |
| 11 | ki agentur / ki automatisierung (DE) | German AI automation page | 910 / 792 × 0.8 | Batch 3 (needs real German copy) |
| 12 | automatisation ia (FR) | French AI automation page | 670 × 0.8 | Batch 3 |
| — | email marketing services | — | deprioritised | Intent is software reviews |
| — | ai receptionist (head term) | — | deprioritised | Product intent |

## 4. Batch log

### Batch 1 — deployed 2026-11-29 (commit `a0f52fc`, production `dpl_E5QWPo38vKsuH7cu9zQ41oRFKs96`)
- **Pages changed:** `/blog/ai-receptionist-small-business` (rewritten: quick answer, AI vs human vs answering-service table, published plan prices, worth-it criteria, 6-question FAQ, updated date); `/ai-receptionist` (title/H1 for small business, 3 new answers, FAQPage, links to guide/comparison/service/pricing); new `/blog/ai-consulting-small-business`.
- **Site-wide:** blog tables, "Updated" date + `dateModified`, FAQPage from article FAQ sections; every service/expertise page now has a "Guides for …" block linking to its articles and comparisons.
- **Verified live:** tables, FAQPage (6 and 4 questions), dateModified and guide links present in production HTML.
- **Indexing requested (GSC):** both guides.
- **Follow-up measurement:** 2026-12-13 and 2026-12-27 (same queries, same SERP settings).

## 5. Measurement framework
- **Rank tracking:** rerun the DataForSEO SERP calls above (US desktop, depth 20–100) on the follow-up dates; record position or "not in top N".
- **Search Console (`sc-domain:emmaforyou.online`):** 28-day impressions, clicks, position per target page and query; compare equal periods only.
- **GA4 (`G-VQRT3F7Q5C`, consent-gated):** organic sessions by landing page; `generate_lead` events (mark as key event once the first one arrives).
- **First-party (`site_events`):** lead_submitted / call_booked / whatsapp_click by landing page, which works for visitors who decline cookies too.

## 6. Authority plan

**Published and verified links:** none yet.

**Prospects (genuine, relevant, free to list):**
| Site | Why | Status |
|---|---|---|
| goodfirms.co | Ranks for Nigeria agency terms; links to competitors | Needs owner sign-up |
| designrush.com | Ranks #2 for "website design company in nigeria" and in US lists | Needs owner sign-up |
| clutch.co | Agency directory, free profile | Needs owner sign-up (stopped at sign-in) |
| f6s.com | Ranks #4 for "web design companies in nigeria" | Needs owner sign-up |
| ensun.io | Ranks for "web design companies nigeria" | Needs owner sign-up |
| saashub.com / launchintel | List free AI tools; link to calldone.ai | Submit the free AI receptionist demo, website audit and prototype builder (owner approval) |
| Podcasts on small-business AI | Competitor earns links from podcast directories | Pitch below (owner approval to send) |

**Outreach draft: podcast guest pitch (not sent)**
> Subject: Guest idea: what small businesses actually get from an AI receptionist
>
> Hi {name}, I run EmmaForYou, a small agency that builds AI receptionists and websites for small businesses in Nigeria, the US and Europe. Your episode on {episode} made me think your listeners would like a practical one: what an AI receptionist can and can't do, what it costs, and how to test one before paying (we have a free live demo anyone can try at emmaforyou.online/ai-receptionist). No pitch, just specifics. Would that fit? — Emmanuel Oluwaseun Akinloye

## 7. Next 30 days
1. Owner: sign up on GoodFirms, DesignRush, Clutch, F6S (then I fill the profiles from `directory-profile.md`).
2. Batch 2: `/services/ai-automation` (small-business angle, quick answer, cost table, FAQ), `/website-audit` tool page, `/services/website-design` small-business section.
3. Decide whether "website redesign" gets its own service page (it is a real service: the Pro plan includes "Custom website (or rebuild)").
4. Mark `generate_lead` as a GA4 key event once received.
5. Measure batch 1 on 2026-12-13.
