/**
 * Every factual claim the site makes about the business that isn't backed by data in this
 * codebase. Nothing here is removed by default: each claim shows as built until the owner records
 * its status in the control room (verified with evidence, a sample, or unverified) and chooses
 * whether visitors see it plainly, with a label, or not at all.
 */
import { useSetting } from "./site-settings";

export type ClaimStatus = "unverified" | "verified" | "sample";
export type ClaimDisplay = "show" | "label" | "hide";
export interface Claim { id: string; text: string; where: string; file: string; kind: "statistic" | "partner" | "credential" | "testimonial" | "urgency" | "result"; note: string }

export const CLAIMS: Claim[] = [
  { id: "stat-testimonials", text: "500+ Testimonials", where: "Homepage numbers band", file: "components/StatsSection.tsx", kind: "statistic", note: "The /testimonials page generates its reviews in code (now labelled Sample)." },
  { id: "stat-cases", text: "100+ Case Studies", where: "Homepage numbers band", file: "components/StatsSection.tsx", kind: "statistic", note: "The case_studies table has 0 rows; /cases is built from code." },
  { id: "stat-niches", text: "50+ Niches Served", where: "Homepage numbers band, social proof bar, hero", file: "components/StatsSection.tsx", kind: "statistic", note: "The site has pages for 50+ business types; whether clients were served in each isn't recorded." },
  { id: "stat-continents", text: "3 Continents", where: "Homepage numbers band, credentials", file: "components/StatsSection.tsx", kind: "statistic", note: "Portfolio lists clients in Nigeria, the USA and Germany." },
  { id: "partners", text: "Meta Business Partner, Google Partner, Shopify Expert, Stripe Verified, Microsoft Partner, WhatsApp Business", where: "Homepage partners & credentials", file: "components/home/TrustBadges.tsx", kind: "partner", note: "No partner IDs or directory listings are recorded in the code." },
  { id: "cred-reviews", text: "500+ Verified Client Reviews", where: "Homepage credentials", file: "components/home/TrustBadges.tsx", kind: "credential", note: "No verified-review source is connected (client_testimonials has 0 rows)." },
  { id: "cred-since", text: "Operating Since 2019", where: "Homepage credentials", file: "components/home/TrustBadges.tsx", kind: "credential", note: "No registration date or founding record in the code." },
  { id: "cred-featured", text: "Featured Digital Agency", where: "Homepage credentials", file: "components/home/TrustBadges.tsx", kind: "credential", note: "No publication or award named." },
  { id: "home-testimonials", text: "12 named testimonials and \"500+ Businesses. Real Results.\"", where: "Homepage testimonials preview", file: "components/TestimonialsPreview.tsx", kind: "testimonial", note: "Names and quotes are hard-coded; no consent or source records in the database." },
  { id: "expertise-line", text: "500+ Businesses Helped · 3 Continents · 6+ Years Experience", where: "Every service/expertise page, about block", file: "components/ExpertiseTemplate.tsx", kind: "statistic", note: "Same figures as the homepage." },
  { id: "countdown", text: "Monthly onboarding spots (e.g. 12 of 20 taken)", where: "Homepage countdown", file: "components/home/CountdownUrgency.tsx", kind: "urgency", note: "Hard-coded numbers; set real figures under Content → Claims." },
  { id: "niche-results", text: "Industry page outcome lines (e.g. \"5.1x more qualified leads\", \"3.9x revenue in 6 months\") and \"Based on real data from our client roster\"", where: "Industry pages (/niche/*), outcome card", file: "lib/niches.ts", kind: "result", note: "Some lines match a portfolio-data outcome for one client (e.g. +312% traffic, 3x test drives); others (5.1x leads, 3.9x revenue, 7.2x lead volume, 2x memberships, 65% foot traffic) have no record in the codebase. The real client results on these pages come from portfolio-data and aren't affected." },
  { id: "results-ticker", text: "Client results strip (outcomes from the portfolio records)", where: "Homepage results strip", file: "components/home/ResultsTicker.tsx", kind: "result", note: "Since Nov 2026 the strip lists only the outcome recorded for each portfolio project (portfolio-data), each linking to its project page. The earlier unmatched lines (Abuja clinic, London, Cape Town, Accra, Port Harcourt) were removed." },
  { id: "portfolio-urls", text: "Client website addresses shown on portfolio cards and project pages", where: "/portfolio, /portfolio/*, homepage work section", file: "lib/portfolio-data.ts (url)", kind: "result", note: "Checked 2026-11-29: none of the 12 listed domains is the named client's site. marylandhomes.us is a real-estate news site, boutiquehotel.fr a Paris short-let manager, autohaus-halle.de a car-info site, lagoscouture.com a couture house founded 2013 by another designer, spicerestaurant.com a generic restaurant; wellnessclinic.de and scaleupcoach.com are parked/for sale; glowsalon.ng, kitchen.com.ng and courses.london don't resolve; capefitness.za and brightschool.gh can't exist as written. Add the real client URL before showing." },
  { id: "portfolio-outcomes", text: "Portfolio outcome figures (+312% traffic, 47 leads/mo, 65% more bookings, 60% less no-shows, 3.5x audience, 3x test drives, 2x bookings, +38% retention, +40% enrolments, +45% direct, +212% orders, 5x launch revenue)", where: "Portfolio cards and pages, results strip, niche/locale pages, Why EmmaForYou", file: "lib/portfolio-data.ts", kind: "result", note: "Owner's records; no analytics export, client approval or case-study evidence in the codebase. Record evidence per client to mark verified." },
  { id: "service-results", text: "Service page 'What happens after we set this up — Results from businesses we've built this for' cards (e.g. Clinic, London: no-shows cut by 70%)", where: "Every service/expertise page", file: "lib/services-data.ts (results)", kind: "result", note: "Not linked to portfolio records and some contradict them (London clinic 70% vs Halle clinic 60%). Illustrative unless evidence is added." },
  { id: "comparison-guarantees", text: "'Results in 30 days' and 'Money-back guarantee' ticks in the homepage comparison table", where: "Homepage comparison table", file: "components/home/ComparisonTable.tsx", kind: "credential", note: "Pricing says 'Pro plan includes a 30-day money-back guarantee' but the Pro plan feature list says '30-day results guarantee'; there is no written refund policy in /terms. Confirm the real policy, then show." },
  { id: "portfolio-social", text: "Social media before/after figures (e.g. Lagos Couture 800 → 12,000 followers, Spice Restaurant 4.8★, Scale Up Coach 8k followers)", where: "/portfolio, /portfolio/*", file: "lib/portfolio-data.ts (SOCIAL_BEFORE_AFTER)", kind: "result", note: "No account links or screenshots in the codebase." },
  { id: "portfolio-ad-stats", text: "Ad performance figures on example ads (CTR 4.2% · ROAS 6.8x etc.)", where: "/portfolio ad examples", file: "lib/portfolio-data.ts (ADS)", kind: "result", note: "No ad-account exports; ads are shown as examples." },
  { id: "portfolio-automation-metrics", text: "Automation metrics (47% more conversions, 32% open rate, 100% lead retention, #1 local rank, +38% AOV)", where: "/portfolio automation list", file: "lib/portfolio-data.ts (AUTOMATIONS)", kind: "result", note: "No source data." },
];

/** The owner's decision for a claim; unknown claims show as built. */
export function useClaim(id: string): { status: ClaimStatus; display: ClaimDisplay; evidence?: string } {
  const v = useSetting(`claim:${id}`);
  return { status: (v?.status as ClaimStatus) ?? "unverified", display: (v?.display as ClaimDisplay) ?? "show", evidence: v?.evidence };
}

export const CLAIM_LABEL: Record<ClaimStatus, string> = { unverified: "Unverified", verified: "Verified", sample: "Sample" };
