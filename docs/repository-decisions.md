# Repository decisions (dependency & license record)

Started 2026-12-13 from the owner's "repository map and implementation brief". Rule: **no dependency is added
until it has a row here** with its license read from the source, activity, where it runs, risks and a rollback.
AGPL, GPL, BSL/source-available and non-standard commercial licenses are **approval gates** (owner decision,
recorded below) — never added silently.

How licenses were checked (2026-12-13): npm registry metadata (`npm view <pkg> license version time.modified`)
for npm packages; the repository's own LICENSE/COPYRIGHT file (raw.githubusercontent.com) for everything else.
GitHub's licensing guidance: no detectable license = all rights reserved = not usable.

## 1. Deployment audit (as found)

| Item | Finding |
| --- | --- |
| Source | GitHub `OhitsdiscosundaysLLC/emmaforyou`, branch `main` (public repo: never commit secrets, leads or personal data) |
| Framework | TanStack Start (SSR) + React 19, Vite via `@lovable.dev/vite-tanstack-config`; Tailwind 4; shadcn/Radix |
| Vercel | Project `prj_BcbAp5sfcqGOxFFU4ZucgeWBAvu2`, production = www.emmaforyou.online (Node runtime via nitro). Build identity: `/api/site-config-status` (`commit`, `builtAt`, `buildHost`) |
| Lovable | Project "Emma's Growth Engine" (`b4e9ba91-…`), syncs from the same GitHub repo — editor was on `adef4b0` = Vercel production commit on 2026-12-13. Lovable builds for **Cloudflare Workers** (`wrangler.jsonc`, `nodejs_compat`). Publishing the Lovable copy is a manual action in the Lovable editor; the published Lovable URL was not verified in this pass |
| Runtime constraint | Server code must run on **both** Node (Vercel) and Workers (Lovable): no `node:dns`, no child processes, no native binaries in request handlers. Heavy tools (Chrome, FFmpeg, Pandoc, Slither) can only run in a **separate worker service**, never in the site's functions |
| Database / auth / storage | Supabase `aobcoawteallsvmcynvm` (Postgres + RLS, Auth email+password, pg_cron + pg_net, Vault for Resend key) |
| Vercel env (names only) | `VITE_SITE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PROJECT_ID`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID` (all public); `OPENAI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (secret, production only) |
| Read by code but **not set** on Vercel | `PAGESPEED_API_KEY` (Lighthouse falls back to Google's keyless quota, often exhausted), `CALENDLY_TOKEN` (next call times show the fallback), `VITE_GOOGLE_SITE_VERIFICATION`, `VITE_BING_SITE_VERIFICATION` (verification is via DNS, so optional), `OPENAI_MODEL`, `OPENAI_MODEL_CREATIVE` (defaults used), `LOVABLE_API_KEY` (Lovable-hosted AI path only) |
| Tests | Plain-Node specs under `tests/*` (run with tsx + an asset loader), browser suites run in Chromium (`tests/search/run.mjs`, `tests/prototype-point-and-change.browser.mjs`). Typecheck baseline ≈120 errors from the stale generated `routeTree.gen.ts` (regenerated at build) |

## 2. What already exists (reuse, don't re-import)

| Tool family | Already in the site | Consequence |
| --- | --- | --- |
| Website audit / SEO | `/website-audit` (`lib/ai/audit-handler.ts`): own crawler + checks; **Lighthouse already used via Google PageSpeed Insights API** (Google runs Lighthouse; no Chrome on our servers). Store audit `lib/ecom/audit-server.ts` does the same. `lib/search/*` (82 browser checks), content-guard SEO monitor, `/api/http-check` | Lighthouse-as-npm-package is **not needed** for visitor audits; set `PAGESPEED_API_KEY`. axe-core only for our own pages in CI (and later in a worker) |
| Prototype builder / planner | `#prototype` (AI-generated HTML in an opaque-origin sandboxed iframe + CSP, HMAC-signed), `/solutions/app-planner`, `/p/$slug` | Sandpack only if we start running *React* code previews; React Flow is a candidate for the planner's visual map |
| Forms / calculators / plans | react-hook-form, zod, recharts, date-fns **already installed**; ROI, goal planner, growth quiz, royalty calculator, Lab safe evaluator (`lib/lab/engine.ts`) | Nothing to add |
| 3D | three + @react-three/fiber + drei **already installed** | model-viewer only if GLB product previews are requested; Babylon.js not needed |
| Email / CRM | `/email-generator`, `/api/email-sequence`, `lead_crm`, Resend via DB `owner_alert_send` | React Email optional for nicer exports; no CRM import |
| Publishing | `/publishing/*`: files generated in the browser by `lib/books/*` (no Pandoc) | Keep browser path; Pandoc only behind the GPL gate |
| Smart contracts | `/smart-contract-check` (`lib/contract-check.ts`, rule-based + AI) | Slither only behind the AGPL gate, in a separate worker |
| Agents | Ask Emma / receptionist / community agents on the Vercel AI SDK with typed server actions, consent escalation, audit logs | LangGraph only if multi-step durable state is needed; LiveKit only for realtime voice |
| Booking / showcase / KB | Calendly, `/showcase` (signed output, server-side scrubbing, opt-in fields, self-removal, staff hide), knowledge base + resources | Cal.com/Outline/Appwrite not needed |

## 3. Candidate dependencies (licenses verified 2026-12-13)

| Candidate | Version (npm) | License (verified) | Last publish | Decision | Runs where | Notes / risk | Rollback |
| --- | --- | --- | --- | --- | --- | --- | --- |
| lighthouse | 13.8.0 | Apache-2.0 | 2026-12-11 | **Not installed** — use PageSpeed Insights API (already wired) | Google | Needs Chrome; can't run in Vercel/Workers functions | n/a |
| axe-core | 4.14.1 | MPL-2.0 (file-level copyleft; using unmodified is fine) | 2026-12-11 | **Approved, dev/test only (next step)** | CI / Playwright | Automated rules find only part of accessibility issues — label results "automated check", never "accessible/certified" | remove devDependency |
| @codesandbox/sandpack-react | 2.20.0 | Apache-2.0 | **2025-04-29** (stale ~20 months) | Hold | Browser (iframe to CodeSandbox bundler) | Loads a third-party bundler origin; slow release cadence. Current HTML previews already isolated | n/a |
| @xyflow/react (React Flow) | 13.1.0 | MIT | 2026-12-10 | Candidate for the app planner map | Browser | ~bundle size; lazy-load on the planner route | remove import |
| FFmpeg | — | LGPL-2.1+ (GPL if built `--enable-gpl`) | — | Gate: separate worker only | Worker service (not Vercel/Workers) | Use an LGPL build; ship license notices; no video features until a worker host is approved | n/a |
| @ffmpeg/ffmpeg / @ffmpeg/core (wasm) | 0.12.15 / 0.12.10 | MIT / **GPL-2.0-or-later** | 2025-04 | Rejected for now | Browser | Core is GPL; 30 MB wasm | n/a |
| fluent-ffmpeg | 2.1.3 | MIT | 2025-05 | Rejected | — | Upstream marked unmaintained | n/a |
| remotion / @remotion/renderer | 4.0.549 | **Remotion License (non-standard)** | 2026-12-07 | **Gate — owner decision** | Worker | Free only for individuals, for-profits with **≤3 employees**, non-profits, or evaluation. EmmaForYou's directory profiles state 10–49 staff → **Company License required**. Also forbids reselling a derivative of Remotion. v5 license change pending (PR #3750) | n/a |
| hyperframes (heygen) | 0.10.41 | Apache-2.0 | 2026-12-13 | Watch | Worker | Pre-1.0, very new | n/a |
| mathjs | 15.3.0 | Apache-2.0 | 2026-11-23 | Not needed | — | Plain TS formulas + existing Lab evaluator are transparent and tested | n/a |
| @react-email/components | 1.0.12 | MIT | 2026-11-12 | Optional (email export polish) | Server/browser | — | remove |
| @medusajs/medusa | 2.23.2 | MIT | 2026-12-10 | Rejected | — | Full commerce backend; margin tools don't need it | n/a |
| EspoCRM | — | **AGPL-3.0** (brief said GPL; the LICENSE file says AGPL-3.0) | — | Rejected | — | Full CRM; existing `lead_crm` covers needs | n/a |
| Mautic | — | **GPL-3.0+** | — | Rejected | — | Full marketing suite | n/a |
| listmonk | — | **AGPL-3.0** | — | Rejected (separate service only if ever needed) | — | — | n/a |
| Pandoc | — | **GPL-2.0+** | — | Gate | Worker | Browser path in `lib/books` already works | n/a |
| calibre | — | **GPL-3.0** | — | Rejected | — | Desktop app | n/a |
| epubjs | 0.3.93 | BSD-2-Clause | **2023-09** (stale) | Hold | Browser | Unmaintained since 2023 | n/a |
| pdf-lib | 1.17.1 | MIT | **2022-05** (stale) | Hold | Browser | Unmaintained since 2022; check open security issues before use | n/a |
| @langchain/langgraph | 1.8.0 | MIT | 2026-12-12 | Hold | Server | Current AI SDK + DB state covers Ask Emma; add only for multi-step durable workflows | n/a |
| @livekit/agents (JS) | 1.12.0 | Apache-2.0 | 2026-12-10 | Gate (paid provider) | Separate service | Realtime voice needs LiveKit Cloud/self-host + STT/TTS providers (paid) | n/a |
| Slither | — | **AGPL-3.0** | — | **Gate — legal approval** | Isolated worker | Results = "automated first check", never an audit | n/a |
| three | 0.187.0 | MIT | 2026-10-30 | Already installed (0.18x) | Browser | — | — |
| @google/model-viewer | 4.4.0 | Apache-2.0 | 2026-10-09 | Optional | Browser | Validate/cap uploaded GLB sizes | remove |
| @babylonjs/core | 9.39.0 | Apache-2.0 | 2026-12-08 | Not needed | — | three.js already present; never use Babylon's public CDN in production | n/a |
| phaser | 4.3.0 | MIT | 2026-12-10 | Optional (game demos) | Browser | Lazy-load per demo route | remove |
| @capacitor/core, expo | 9.2.0 / 58.1.3 | MIT | 2026-12 | Not for this repo | Separate project | Native builds don't belong in the website | n/a |
| zod, react-hook-form, recharts, date-fns | 4.6.7 / 7.93.0 / 3.11.3 / 4.4.0 | MIT | 2026 | Already installed | — | — | — |
| survey-core / survey-react-ui | 3.3.1 | MIT (library; the SurveyJS Creator is commercial) | 2026-12-08 | Not needed | — | Existing quiz/assessment code | n/a |
| @puckeditor/core (Puck) | 0.24.2 | MIT | 2026-12-11 | Not needed | — | Pre-1.0 visual editor; prototype builder already works | n/a |
| siteone-crawler | — | MIT | — | Not needed | Desktop/CLI | Own crawler + SEO monitor exist | n/a |
| freemock (jasonkneen) | — | MIT | — | Not needed | — | New (2026) | n/a |
| Cal.com / cal.diy | — | MIT (current LICENSE file) | — | Not needed | — | Calendly stays | n/a |
| Outline | — | **Business Source License 1.1** (source-available, not open source) | — | Rejected | — | — | n/a |
| Appwrite | — | BSD-3-Clause | — | Not needed | — | Supabase is the backend | n/a |

## 4. Decisions needed from the owner

1. **Remotion**: buy a Company License (EmmaForYou has more than 3 employees per its own directory profiles) or stay with FFmpeg-only video. Until decided: no Remotion.
2. **A worker host** for anything that needs native binaries (FFmpeg, Pandoc, Slither, headless Chrome for axe on visitor sites): e.g. a small container service. None of these can run in Vercel or Lovable request handlers.
3. **AGPL/GPL gates**: Slither (AGPL) and Pandoc (GPL) only as a separate network service, after a legal check.
4. **`PAGESPEED_API_KEY`** (free Google Cloud key, PageSpeed Insights API): set it in Vercel (and Lovable secrets) so the Lighthouse scores in the audits stop depending on the shared keyless quota.
5. **LiveKit** (realtime voice): needs paid providers — no work until approved.

## 5. Implemented

- **2026-12-13 — shared outbound-fetch guard** `src/lib/net/safe-fetch.ts` (no new dependency). Public hostnames only
  (no IP literals in any notation, no internal names, ports 80/443), DNS-over-HTTPS check that the host does not
  resolve to a private/loopback/link-local/CGNAT/metadata address, redirects followed by hand with every hop
  re-checked (max 5), timeouts and byte caps. Now used by the website audit (previously followed redirects
  automatically and read robots/sitemap without a size cap), community link previews (previously followed
  redirects automatically), the store audit (DNS check added), the inspiration crawler (DNS check per hop,
  robots.txt via the guard) and the blog engine's feed/source fetches (previously followed redirects
  automatically). Tests: `tests/net/safe-fetch.spec.ts` (67 checks: address rules, encoded IPs, private
  ranges, DNS answers, redirect to 169.254.169.254, redirect loops, byte cap, timeout, HEAD).
  Residual risk: DNS rebinding between our check and the platform's own lookup — Vercel functions and Workers
  can't reach private networks, so this is defence in depth.
- **2026-12-14 — browser test tooling (test-only, not in `package.json`)**: axe-core 4.11 (MPL-2.0, unmodified, no
  dependencies), Playwright 1.57 (Apache-2.0) and Lighthouse 12 (Apache-2.0) are installed in a scratch folder
  (`NODE_PATH=…`) when `tests/browser/*.mjs` run; nothing ships to visitors and nothing is paid. Where Playwright has no
  build for the host OS (the Vercel Sandbox runs Ubuntu 26.04) `PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu24.04-x64`
  works, or set `CHROME_PATH` to an installed Chrome. Sandboxes used for network tests stay inside Vercel's free allowance.
- **2026-12-14 — website audit, key pages step** (no new dependency): see `docs/tool-upgrades.md`. Reuses
  `net/safe-fetch` and `ai/guard.ts` limits; rule-based only.
- **Safe-fetch notes (2026-12-14)**: the DNS-over-HTTPS check fails open only when *both* resolvers (Cloudflare and
  Google) are unreachable; any private answer always blocks. On Node (Vercel) the connection itself refuses private
  addresses (`net/node-transport.ts`), so rebinding is also stopped at connect time; Cloudflare Workers (Lovable) have no
  lookup hook, so there only the pre-check applies (Workers can't reach private networks anyway).
- **PageSpeed (2026-12-13)**: `lib/pagespeed.ts` — keyless by default, optional `PAGESPEED_API_KEY`, 12 h cache
  (`pagespeed_cache`), 30-minute pause after quota errors, lab (Lighthouse) and field (Chrome UX Report) kept apart, and
  Google's own measurement time shown. No billing is needed or enabled.
