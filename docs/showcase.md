# Public showcase ("Made on EmmaForYou")

Visitors' results from the free tools are shown publicly at `/showcase`, on the homepage (flag `home-showcase`) and,
filtered by industry, on each `/niche/$slug` page.

## How an item gets there
1. A tool returns a **signed** result. Prototypes use `lib/ai/proto-sign.ts`; audits, email sequences, 90-day plans and
   makeovers use `lib/ai/content-sign.ts` (HMAC over `kind|stableStringify(content)`, server secret only).
2. The tool shows a checkbox (`components/showcase/ShowcaseOptIn.tsx`). It is ticked by default for prototypes,
   emails and plans, and unticked for audits and makeovers (those are about a real, existing website). The choice is
   remembered per tool in the browser.
3. If ticked, the browser posts to `POST /api/showcase` (`lib/ai/showcase-handler.ts`). The server re-checks the
   signature, rate-limits (20 per visitor, 500 site-wide per window), builds a privacy-safe item and inserts it.
   **There is no approval step**: the item is live immediately.
   - Prototypes wait 3.5 s after the build so a preview that reports a script error is auto-repaired first.
   - Goal plans are only published when the AI wrote them (not the standard fallback framework).

## Privacy rules (enforced on the server)
- Emails, phone numbers and links are removed from all text (`scrub`).
- The business name is removed unless the visitor ticks "Show my business name".
- An audit only shows the website address if the visitor ticks "It's my own website".
- Blocklisted words (`unsuitable`) are refused.
- Detail pages are `noindex`.

## Removing and hiding
- The visitor gets a private remove token stored in their browser (`efy_showcase_mine`). "Your items" on `/showcase`
  and the line under each result let them remove it (`DELETE /api/showcase`).
- Staff with `content.draft` can hide or show any item from the dashboard panel "Public showcase"
  (`components/dashboard/ShowcaseModeration.tsx`). Hidden items disappear from every public list at once.

## Counters
`showcase_stats()` counts real tool runs from `prototype_generations` (including internal tests) and shows
"Counted live from our tools since …". Never replace these with invented numbers.

## Tests
- `tests/showcase/logic.spec.ts`: industry detection, scrubbing, titles, schema, signatures.

## Defaults and HTML scrubbing (2026-12-13 review)
- History: `ef271e7` (2026-11-09) shipped `DEFAULT_SHOW` with audit and makeover **off**; `15e588f` (2026-11-25,
  "Growth upgrade") switched both **on** with no recorded reason (the opt-in component's comment still said
  "ticked by default for prototypes, plans and emails"); `d40c5a9` (2026-12-13) rewrote the failing test to match.
- Restored: audit and makeover are off by default again. Both start from an existing website that may not be the
  visitor's own, so its content and brand would go public without that site owner's knowledge. Prototypes, plans
  and email sequences (concepts the visitor described) stay on by default (owner decision: automatic publication).
- New: `scrubHtmlContacts` removes emails, phone numbers, mailto/tel/WhatsApp links and the business name (unless
  "show my business name" is ticked) from the visible text of every published prototype and makeover HTML.
  Before this, only the prompt text was scrubbed; generated HTML went public as generated.
- Existing items checked: 4 items. One makeover (2026-12-11, published while the default was on) contained seven
  phone numbers and was scrubbed in place (numbers and phone links only; not hidden or deleted). The other items
  contained no contact details (one placeholder `you@example.com`).
- Tests: `tests/showcase/logic.spec.ts` — the defaults test asserts the policy again, plus 9 HTML-scrubbing checks.

## Private by default (2026-12-14, owner rule)
Every opt-in box now starts **unticked** for every tool (`DEFAULT_SHOW` all false). Nothing a visitor makes reaches
`/showcase` or the homepage strip unless they tick "Publish the result…" themselves; a remembered choice is only
stored when the visitor changes the box. The server publishes prototypes only when the request carries `show: true`
from that box. Test: `tests/showcase/logic.spec.ts` ("nothing is published unless the visitor ticks it").
