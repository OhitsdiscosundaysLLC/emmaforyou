# Tool upgrades (Nov 2026)

- **AI receptionist: "Try my business"** — visitors type their own name, hours, services (one per line, "Service - price")
  and rules, then chat with their own receptionist. Details stay in their browser (`efy_rx_mine`) and are sent only with
  each demo message (`business: "custom"`, validated by `customBusinessSchema`). The prompt marks the details as facts,
  not instructions. After a short chat a lead form offers to set it up for real.
- **Website audit** — every audit is remembered in the browser (`lib/audit-history.ts`); re-checking the same site shows
  the change since last time and a score trend. "Compare with a competitor" audits another homepage and shows who leads
  on each area. "Re-check after changes" reruns the audit in one tap.
- **Email sequence** — three views (emails, WhatsApp version, phone inbox preview), copy per email, test send via your
  email app, and CSV / text downloads for importing into email tools (`lib/email-tools.ts`). The WhatsApp version is
  built without AI from the email itself, so the meaning never changes.
- **Prototype builder** — every build and refinement in a visit is kept as a version (v1, v2…) the visitor can switch back to.
- **90-day goal planner** — the plan and ticks are saved in the browser with a progress bar and "Continue my plan" on return;
  "Add the 12 weeks to my calendar" downloads an .ics with one all-day event per week plus milestones (`lib/goal-calendar.ts`).
- **ROI calculator** — Cautious / Expected / Ambitious scenarios (scaled from the default assumptions, clearly inputs, not
  promises), a shareable link (`?roi=…`, numbers only) and Save as PDF (`lib/roi-share.ts`).
- **Proposal** — yearly price shown where published, "Compare with the other plans" table from `pricing-data`, and a
  30-day validity date. No online payment (no payment provider is connected).

Tests: `tests/tools/logic.spec.ts`.

## Dec 2026 (free-only phase)

- **Website audit: "Check your key pages"** (`components/tools/AuditKeyPages.tsx`, `lib/audit-pages.ts`,
  `POST /api/audit-pages`). After the homepage report, the visitor taps "Find my key pages": the server reads the
  homepage links (nav/header links and service, pricing, contact, booking and product pages rank first; files, admin,
  cart/login and other sites are skipped) and suggests five. The visitor ticks up to six or types their own paths
  (validated in the browser and again on the server: same host only, `www.` ignored, no credentials). Each page gets 11
  checks (loads, title, description, H1, noindex incl. `X-Robots-Tag`, canonical, viewport, image alt text, word count,
  HTML weight, server response, plus mixed content) and titles repeated across pages are flagged. Downloads: a CSV fix
  list (one row per check, formula-safe, opens in Excel/Sheets), a Markdown checklist (fixes first) and the raw JSON.
  No AI, no paid API; every fetch goes through `net/safe-fetch` (DNS check, per-hop redirects, caps); a redirect to
  another site isn't followed into it. Limits via `ai/guard.ts`: discovery 30/hour per visitor, checks 6/hour (600/150
  global), refunded when nothing could be checked. Nothing is stored or published by this step.
  Tests: `tests/tools/audit-pages.spec.ts` (32), browser flow `tests/browser/audit-pages.flow.mjs` (38, mocked APIs,
  390 px and 1280 px, incl. downloads and axe).

## Content pages
- **Knowledge base articles** — "Listen to this article" (browser voice, visitor's language, `speakLong` in `lib/use-voice.ts`)
  and a "Put this into practice" box linking each topic to its matching free tool.
- **Inspiration examples** — "Want something like this?" opens the prototype builder with an *original* idea in the same
  style (kind, mood, industry). It never asks for a copy of the example.
- **Tools page** — live usage counters and the showcase strip.
- **Store audit (`/ecommerce/grow`)** — the address box accepts `mystore.com` (it was a `type="url"` field, so the browser
  refused anything without `https://`) and explains bad input inline; fixes are listed high → medium → low priority;
  "Expand all / Collapse all"; the PageSpeed card is labelled a Lighthouse *lab* test with Google's measurement time
  and a note when the result was reused; downloads without an account: CSV fix list (formula-safe), Markdown checklist,
  raw JSON, and "Print or save as PDF" (every check expanded, form and buttons hidden). Saving to a workspace still
  needs an account, as before. Pure logic in `lib/ecom/audit-export.ts`. Tests: `tests/tools/store-audit-export.spec.ts`
  (16), `tests/browser/store-audit.flow.mjs` (30, mocked API, 390/1280 px, downloads, print, axe).
- **Store platform detection fix** (`lib/ecom/platforms.ts`) — WooCommerce, BigCommerce, Squarespace, PrestaShop,
  Shopware, Ecwid and commercetools were "detected" whenever the page *mentioned* the name (found on 14 Dec 2026: our
  own homepage, which lists platforms we work with, was labelled WooCommerce). Detection now uses only each platform's
  own code markers (asset paths, CDN hosts, script globals, body classes). Tests: `tests/tools/platform-detect.spec.ts` (14).
- **Proposal (`/proposal`)** — "Build my proposal" and "Accept proposal" are no longer silently disabled: pressing them
  lists what's missing, marks the fields (`aria-invalid` + message) and moves focus to the first one; errors offer
  "Try again"; the website question is a radio group. Answers and the finished proposal are kept privately in this
  browser for 30 days (`efy_proposal_draft_v1`, never sent anywhere until the visitor builds or accepts; "Start over"
  clears it). New "Copy as text" and "Download text (.md)" next to Download PDF, for pasting into an email (prices from
  `pricing-data` only). After accepting, the page no longer claims "Emmanuel has been notified" (the alert email is
  best-effort): it says the acceptance is saved and Emmanuel will message to confirm before any invoice.
  Tests: `tests/tools/proposal-tools.spec.ts` (13), `tests/browser/proposal.flow.mjs` (34, mocked API, insert intercepted).
- **ROI calculator** — number fields keep what the visitor types (a field can be cleared and retyped; before, emptying
  one snapped to 0 so typing "35" gave "035"), out-of-range values are explained ("The highest value is 100; using
  100") and settle when leaving the field; new "Month by month (CSV)" download of the projection, labelled as an
  estimate. Contrast fix for the assumption pills (violet on lilac was 3.9:1). Tests: `tests/tools/roi-export.spec.ts`
  (9), `tests/browser/roi.flow.mjs` (16).
- **Accent text, site-wide** — the 25 CSS rules that coloured TEXT with the brand violet now use `--emma-violet-text`
  (see the accessible accent text block at the end of `styles.css`); borders, fills and buttons keep `--emma-violet`.
- **Email sequence generator** — every field has a visible label (dropdowns linked by `id` so their names don't
  include the selected option); tone and view switches report their state (`aria-pressed`); each email can be edited
  in place (subject, preview, body; "(edited)" mark, per-email undo) and copies/exports use the edits; answers, emails
  and edits are kept privately in this browser for 30 days (`efy_email_draft_v1`; never the email address or phone
  number), with "Start over"; the page now says that name, business and contact details are saved for follow-up and the
  emails are not (unless the visitor ticks the showcase box, which stays unticked by default). CSV export neutralises
  `= + @` formulas and has a BOM for Excel. Tests: `tests/tools/email-tools.spec.ts` (9), `tests/browser/email.flow.mjs`
  (28, API mocked, lead insert intercepted).
- **Growth quiz** — keyboard and screen-reader friendly (focus moves to each new question once it has slid in, the
  question number is announced, emoji hidden from screen readers, progress bar has a value); "Change last answer" and
  "Start again"; answers kept privately in this browser (`efy_quiz_v1`) so a reload resumes; results list every gap
  ranked by `weight` (not just the first three in question order), each linking to a real catalogue page (ids checked
  in tests); copy/download a Markdown checklist or print. Sending the result now needs a WhatsApp number (an empty
  submission used to be saved) and says what is stored. Content fixes: question 1's fix was about websites (now about
  leads); "could 2–3x your growth" (unsupported) removed. Tests: `tests/tools/quiz.spec.ts` (8),
  `tests/browser/quiz.flow.mjs` (30, insert intercepted, linked pages checked for 200).
- **90-day goal planner** — "Build" explains a too-short goal and focuses it instead of staying silently disabled;
  errors offer "Try again"; private weekly notes under each week (saved with the ticks in `efy_goal_plan_v1`, printed
  in the PDF); "Copy as checklist" / "Download checklist (.md)" with ticks and notes (`planMarkdown`); the page says the
  plan stays in the browser and nothing is published without the (unticked) showcase box. Tests:
  `tests/tools/goal-text.spec.ts` (4), `tests/browser/goal.flow.mjs` (18, API mocked).
- **Smart contract check** — explains a too-short paste instead of a silent disabled button; detects things that are
  clearly secrets (hex private keys assigned to key-like names, PEM keys, Infura/Alchemy/QuickNode/Ankr URLs with keys,
  explorer API keys, 12/24-word recovery phrases; ordinary 64-hex Solidity constants are not flagged) and stops before
  sending until the visitor confirms; the server redacts the same patterns before the AI review (`redactSecrets`); the
  page says the code goes to the server and the AI provider and isn't stored; findings sorted critical → info;
  "Download report (.md, for GitHub)"; footer domain fixed; "Try again" on errors. **Blocked (not free to run here):**
  Slither/solc static analysis would need a separate always-on server (Slither is also AGPL), so it isn't used; the
  pattern scan + AI review remain, labelled "not a security audit". Tests: `tests/tools/contract-secrets.spec.ts` (6),
  `tests/browser/contract.flow.mjs` (18).
- **App feature planner (`/solutions/app-planner`)** — an optional "What is the app for?" field; each ticked feature can
  be set to "Version 1" or "Later" (essentials start in version 1); first-version size counts version-1 features only;
  "Copy plan" (reports when the browser blocks copying instead of showing "Copied") and "Download (.md)" split by phase;
  "Build a clickable prototype of version 1" hands the idea + version-1 features to the prototype builder through
  `sessionStorage` (one use), so the visitor's idea never appears in a URL or in Google Analytics page views. State is
  kept privately in `efy_app_planner_v2` (the old `efy_app_planner` list migrates). Logic: `lib/app-planner.ts`.
  Tests: `tests/tools/app-planner.spec.ts` (7), `tests/browser/app-planner.flow.mjs` (22).
- **Prototype builder** — accepts the planner hand-off (above); its existing private resume, versions, HTML download and
  opt-in-only showcase (unticked by default) are unchanged.
- **Ask Emma** — under the chat box: chats stay in the browser for 7 days and are saved by EmmaForYou for up to 90 days
  (longer when passed to the team), matching `assistant_conversations_prune()` (checked 14 Dec 2026), and a warning not
  to share passwords or payment details; "Download this chat" (text transcript with sources); the "pass to the team"
  and "leave your details" forms say what's missing instead of staying silently disabled; the confirmation no longer
  says "Emmanuel has your answers and will get back to you" (saved ≠ notified). Test: `tests/browser/emma.flow.mjs` (16,
  APIs mocked).
- **Publishing tools** — all 10 `/publishing` pages scanned on 14 Dec 2026: no axe WCAG A/AA violations and no
  horizontal overflow at the 9 widths. Fixed the number fields that couldn't be retyped (royalty calculator inputs, cover
  page count, readiness listing): a shared `NumberInput` in `components/publishing/shared.tsx` (uses `parseNumberInput`)
  keeps what's typed, explains out-of-range values and settles on blur; the cover page count used to snap an empty field
  to 1, so typing 240 gave 1240 → 828. Test: `tests/browser/publishing-numbers.flow.mjs` (22). Existing private drafts,
  in-browser file generation and account-only saving are unchanged. **Costs money:** AI cover art calls a paid,
  usage-based image API (OpenAI) and needs an account; nothing new was added that uses it.

