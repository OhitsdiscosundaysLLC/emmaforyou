# Accessibility and mobile checks

Automated checks only find part of the problems. Manual keyboard and screen-reader testing is still required (see
"Not yet done" below). Never describe the site as "accessible", "WCAG compliant" or "certified".

## How to run (free, test-only tools)

- `tests/browser/site-check.mjs BASE OUT [a11y|responsive|all]`: axe-core (WCAG 2.0/2.1/2.2 A+AA + best practice),
  headings, a 40-stop keyboard pass, mobile menu and search dialogs (role, aria-modal, name, focus moved in, Tab
  trapped, Escape, focus returned), page health, and responsive checks at 320/360/375/390/414/768/1024/1280/1440 px
  (horizontal overflow, targets under 24×24, text under 12 px, wide media, a screenshot per width).
- Flow tests with axe on the finished state: `tests/browser/{audit-pages,store-audit,proposal,roi}.flow.mjs`.
- `tests/browser/lighthouse.mjs BASE OUT`: Lighthouse lab runs (mobile + desktop, 8 pages).
- Install: `npm i --no-save playwright@1.57 axe-core@4.11 lighthouse@12` in a scratch folder and pass it as
  `NODE_PATH`; `CHROME_PATH` for an installed Chrome. `SHARE_QUERY=_vercel_share=…` opens protected previews.

## 14 Dec 2026 results (21 pages, branch `free-hardening-a11y`)

Fixed (severity from axe):

| Severity | Issue | Where | Fix |
|---|---|---|---|
| Serious | Violet text 4.2–4.3:1 (needs 4.5:1) | home, services, expertise, portfolio | `--emma-violet-text` for text only (≥5:1); 25 CSS text rules + Tailwind text utilities |
| Serious | Cookie notice buttons covered by the phone "Quick actions" bar (could not be tapped) | every page, < 768 px | notice sits above the bar, z-70 |
| Serious | Review rails scrollable but not keyboard-reachable (reduced motion) | home | labelled focusable regions |
| Serious | Invalid `<dl>` (icons/divs as direct children) | service, expertise, portfolio pages | one `<dl>` per fact |
| Serious | ROI assumption pills 3.9:1 | /roi-calculator (collapsed panel) | accessible text token |
| Moderate | Nested `<aside>`; content outside landmarks; no `<main>` / skip-link target on not-found screens | home, portfolio item, 404s | landmark fixes |
| Moderate (WCAG 2.5.3) | Accessible names that replace visible text (founder chip, "Book a call", Alerts, Create post) | most pages | names match the visible text |

Reviewed, not changed:

- The transformation slider's "before" mock-up has low-contrast 7 px text by design. It is a picture of an old
  website, already `aria-hidden`; WCAG 1.4.3 exempts incidental text in pictures.
- Project card links: axe's *experimental* `label-content-name-mismatch` wants every word of the card in the link name.
  The name is the visible heading (plus ", case study") with category and outcome as the description, which
  works for voice and screen-reader users.
- Small targets: mostly inline-style text links about 20 px tall in running text or lists (WCAG 2.5.8 exempts inline
  links and allows spacing); checkboxes keep their larger clickable labels.
- "Focus lost to body" on very short pages is Tab moving past the last control into the browser UI, not a trap.

Responsive: no horizontal overflow at any of the 9 widths on any of the 21 pages. Mobile menu and search pass every
dialog check.

Lighthouse lab baseline on production (commit d40c5a9, simulated, before these fixes; some runs overlapped other
tests): mobile performance 42–76, desktop 72–98; accessibility 87–97 mobile, 90–100 desktop; SEO 100 and best
practices 100 on all 16 runs. Mobile LCP 4.2–7.7 s is the main performance gap. Lab scores are not real-visitor
(field) data and say nothing about indexing or rankings.

## Not yet done (needs a person)

- Screen-reader passes (NVDA + Firefox, VoiceOver iOS/macOS, TalkBack) on home, services, contact, pricing, the audit
  and proposal tools.
- Keyboard-only walkthrough of every form, including the community composer and dashboard.
- 200%/400% zoom and text-spacing checks; Windows High Contrast mode.
