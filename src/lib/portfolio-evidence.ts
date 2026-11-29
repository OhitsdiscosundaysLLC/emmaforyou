/**
 * Evidence status for each portfolio record (portfolio-data.ts stays the owner's verbatim records).
 * Audited 2026-11-29; see docs/seo/portfolio-evidence.md. A project is shown as verified only when the
 * owner records evidence of involvement plus the client's permission (status "verified").
 *
 *   verified    – VERIFIED CLIENT PROJECT
 *   evidence    – CLIENT PROJECT, EVIDENCE OR APPROVAL REQUIRED
 *   demo        – DEMONSTRATION PROJECT
 *   archive     – REMOVE OR ARCHIVE (kept in data, not shown)
 */
export type EvidenceStatus = "verified" | "evidence" | "demo" | "archive";

export interface Evidence {
  status: EvidenceStatus;
  /** What the listed domain actually is (checked 2026-11-29). */
  domainCheck: string;
}

const MISMATCH = "Listed domain does not belong to this client";
export const PROJECT_EVIDENCE: Record<string, Evidence> = {
  "Lagos Couture": { status: "evidence", domainCheck: `${MISMATCH}: lagoscouture.com is "Lagos Couture House", founded 2013 by another designer; no EmmaForYou credit` },
  "Maryland Premier Properties": { status: "evidence", domainCheck: `${MISMATCH}: marylandhomes.us is a real-estate news site` },
  "Spice Restaurant": { status: "evidence", domainCheck: `${MISMATCH}: spicerestaurant.com is a generic restaurant site with no Halle address` },
  "Wellness Clinic Halle": { status: "evidence", domainCheck: `${MISMATCH}: wellnessclinic.de is parked; record also says "Berlin clinic"` },
  "Scale Up Coach": { status: "evidence", domainCheck: `${MISMATCH}: scaleupcoach.com is for sale on GoDaddy` },
  "Autohaus Halle": { status: "evidence", domainCheck: `${MISMATCH}: autohaus-halle.de is a car-buying info page` },
  "Glow Salon": { status: "evidence", domainCheck: "glowsalon.ng does not resolve" },
  "Cape Fitness": { status: "evidence", domainCheck: "capefitness.za cannot exist (South Africa uses .co.za)" },
  "Bright Academy": { status: "evidence", domainCheck: "brightschool.gh: Ghana second-level .gh registrations are unusual; does not resolve" },
  "Boutique Hotel Paris": { status: "evidence", domainCheck: `${MISMATCH}: boutiquehotel.fr is a Paris short-let management company` },
  "Kitchen.ng": { status: "evidence", domainCheck: "kitchen.com.ng does not resolve" },
  "Courses London": { status: "evidence", domainCheck: "courses.london does not resolve" },
};

export function evidenceFor(name: string): Evidence {
  return PROJECT_EVIDENCE[name] ?? { status: "evidence", domainCheck: "Not checked" };
}

export const EVIDENCE_LABEL: Record<EvidenceStatus, string> = {
  verified: "Verified client project",
  evidence: "Client project · details awaiting client approval",
  demo: "Demonstration",
  archive: "Archived",
};
