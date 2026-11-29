# Portfolio evidence registry

Audited 2026-11-29. Records in `src/lib/portfolio-data.ts` are unchanged (verbatim backup: `portfolio-records-backup-2026-11-29.json`). Status per project lives in `src/lib/portfolio-evidence.ts`; what visitors see is controlled by `claim:*` owner settings (control room → Content → Claims).

An inaccessible or mismatched domain does **not** prove a client relationship is false: the client may use another domain, or the project may have changed hands. It means the evidence isn't there yet. So every project is class 2 until the owner supplies evidence.

## Client projects
| Project | Claimed relationship | Listed URL | Accessible | Belongs to named client | Evidence of EmmaForYou's involvement | Permission: name | Permission: publish | Evidence for results | Classification |
|---|---|---|---|---|---|---|---|---|---|
| Lagos Couture | Shopify rebuild, WhatsApp checkout, brand + Instagram | lagoscouture.com | Yes | No: site is Lagos Couture House (est. 2013, designer Adaeze Nwankwo); no EmmaForYou credit | None in repo | Not recorded | Not recorded | +312% traffic, 800→12,000 IG followers: none | 2. CLIENT PROJECT — EVIDENCE OR APPROVAL REQUIRED |
| Maryland Premier Properties | Lead-gen site, ads, WhatsApp follow-up | marylandhomes.us | Yes | No: real-estate news site | None | Not recorded | Not recorded | 47 leads/mo: none | 2. CLIENT PROJECT — EVIDENCE OR APPROVAL REQUIRED |
| Spice Restaurant | Reservations, menu, local SEO (Halle) | spicerestaurant.com | Yes | No: generic restaurant site, no Halle address | None | Not recorded | Not recorded | 65% more bookings, 4.8★: none | 2. CLIENT PROJECT — EVIDENCE OR APPROVAL REQUIRED |
| Wellness Clinic Halle | Booking, reminders, review automation | wellnessclinic.de | Parked | No: parked domain; record also says 'Berlin clinic' | None | Not recorded | Not recorded | 60% fewer no-shows, 86 reviews, #1 local: none | 2. CLIENT PROJECT — EVIDENCE OR APPROVAL REQUIRED |
| Scale Up Coach | Coaching funnel, VSL, email | scaleupcoach.com | For sale | No: for sale on GoDaddy | None | Not recorded | Not recorded | 3.5x audience, 8k LinkedIn: none | 2. CLIENT PROJECT — EVIDENCE OR APPROVAL REQUIRED |
| Autohaus Halle | Inventory site + lead campaign | autohaus-halle.de | Yes | No: car-buying info page | None | Not recorded | Not recorded | 3x test drives: none | 2. CLIENT PROJECT — EVIDENCE OR APPROVAL REQUIRED |
| Glow Salon | Brand refresh, booking, Instagram | glowsalon.ng | No (DNS) | Unknown | None | Not recorded | Not recorded | 2x bookings: none | 2. CLIENT PROJECT — EVIDENCE OR APPROVAL REQUIRED |
| Cape Fitness | Onboarding + retention sequences | capefitness.za | No | Invalid domain (SA uses .co.za) | None | Not recorded | Not recorded | +38% retention: none | 2. CLIENT PROJECT — EVIDENCE OR APPROVAL REQUIRED |
| Bright Academy | Enrolment funnel, parent comms | brightschool.gh | No (DNS) | Unknown | None | Not recorded | Not recorded | +40% enrolments: none | 2. CLIENT PROJECT — EVIDENCE OR APPROVAL REQUIRED |
| Boutique Hotel Paris | Direct booking site | boutiquehotel.fr | Yes | No: Paris short-let management company | None | Not recorded | Not recorded | +45% direct: none | 2. CLIENT PROJECT — EVIDENCE OR APPROVAL REQUIRED |
| Kitchen.ng | (owner record) | kitchen.com.ng | No (DNS) | Unknown | None | Not recorded | Not recorded | +212% orders: none | 2. CLIENT PROJECT — EVIDENCE OR APPROVAL REQUIRED |
| Courses London | Course launch site for a coach | courses.london | No (DNS) | Unknown | None | Not recorded | Not recorded | 5x launch revenue: none | 2. CLIENT PROJECT — EVIDENCE OR APPROVAL REQUIRED |

**Shown now:** client name, description, category and tech stack, labelled "Client project · details awaiting client approval". **Hidden:** URL, outcome figures, social before/afters, project result panels.

**To verify a project, send per client:** the real website URL; one of (client email/WhatsApp confirming the work, a contract or invoice with amounts redacted, a screenshot of the site's admin showing your account, or a public credit); written OK to show the name; and for each figure, the source (analytics export or screenshot with dates). Then set it to `verified` in `portfolio-evidence.ts` and Verified + Show in the claims settings.

## Other portfolio sections
| Section | Records | Evidence | Classification | Shown |
|---|---|---|---|---|
| Ad creative examples (`ADS`) | 6 ad mock-ups with CTR/ROAS | No ad-account exports | 3. DEMONSTRATION (examples of format) | Ads shown as "examples"; CTR/ROAS hidden |
| Automation systems (`AUTOMATIONS`) | 5 system types with metrics | Working versions exist as live demos (/solutions/automation, /ai-receptionist) | 3. DEMONSTRATION | Titles + descriptions shown; metrics hidden |
| Videos (`VIDEOS`) | 6 titles, no URLs | None | 4. ARCHIVE until recordings exist | Already not shown (no URL) |
| Case studies (`case_studies` table) | 0 published rows (2026-11-29) | — | — | Nothing to show |

## Testimonials
| Source | What it is | Evidence | Classification | Shown |
|---|---|---|---|---|
| Homepage `TestimonialsPreview` (12 named quotes, e.g. Chioma Okafor, Lagos; Klaus Weber, Halle) | Owner-provided quotes with figures ("200 to 3,000 followers", "180%", "₦200k to ₦1.8M") | None in repo (`client_testimonials` table has 0 rows) | 2. EVIDENCE OR APPROVAL REQUIRED | **Kept visible on owner instruction** |
| `/testimonials` page | Reviews **generated in code** from lists of first names, last names, cities and template sentences | Not real people | 4. REMOVE OR ARCHIVE recommended (labelled "Sample" today) | Owner decision required |

**Risk note:** generated reviews presented as customer reviews are treated as fake reviews by consumer regulators (for example the US FTC rule on fake reviews, in force since October 2024) and by Google's review policies. The page is labelled "Sample", which reduces but does not remove the risk. Recommendation: unpublish `/testimonials` (noindex + remove from navigation) and replace it with verified quotes as clients approve them.

## Demonstrations that are already honest
Solutions demos (`/solutions/*`, sample data, labelled), the AI receptionist demo (fictional businesses, labelled), the free tools, the public showcase (visitor-made, signed output), the publishing concept work (labelled concepts).
