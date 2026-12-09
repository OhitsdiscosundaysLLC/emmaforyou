/** Owner-provided office addresses (2026-12-09). Plain data, no env access: safe for browser chunks and node tests. */
/**
 * Office addresses given by the owner on 2026-12-09 (Lagos = head office; US = mailing/office address).
 * Lagos Island postcode: sources differ (101001 per Wikipedia/NIPOST area code; 101223 on some lists) — owner to confirm.
 */
export const OFFICES = [
  { id: "lagos", label: "Head office, Lagos", street: "15 Martins Street", locality: "Lagos Island", city: "Lagos", region: "Lagos State", postalCode: "101001", country: "NG", countryName: "Nigeria" },
  { id: "us", label: "United States", street: "7661 Arundel Mills Blvd #1033", locality: "Hanover", city: "Hanover", region: "MD", postalCode: "21076", country: "US", countryName: "United States" },
] as const;

export const officeLine = (o: (typeof OFFICES)[number]) =>
  o.country === "NG" ? `${o.street}, ${o.locality}, ${o.city}, ${o.countryName}` : `${o.street}, ${o.city}, ${o.region} ${o.postalCode}, USA`;


/** Public contact line used by Ask Emma and the agents. */
export const CONTACT_LINE = "Phone +234 915 300 5047, email help@emmaforyou.online.";
