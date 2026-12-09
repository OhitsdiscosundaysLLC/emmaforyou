/**
 * EmmaForYou's addresses, confirmed by the owner on 2026-12-09 (plain data, no env access: safe for browser chunks
 * and node tests). Neither is a walk-in office:
 * - Lagos: business address (owner: "Business address, not an office"); postcode 101001 confirmed by the owner.
 * - US: mailing address only (post, no visits). The owner gave the street; Hanover, MD 21076 is the city/ZIP for that
 *   street, shown to the owner when they confirmed it.
 * Never label either as an office, never invite walk-in visits, and never use the US address as a physical location
 * (Google Business Profile, Place markup). Only the Lagos business address goes into Organization `address`.
 */
export type AddressKind = "business" | "mailing";
export const ADDRESSES = [
  { id: "lagos", kind: "business" as AddressKind, label: "Business address (Lagos)", street: "15 Martins Street", locality: "Lagos Island", city: "Lagos", region: "Lagos State", postalCode: "101001", country: "NG", countryName: "Nigeria" },
  { id: "us", kind: "mailing" as AddressKind, label: "US mailing address (post only)", street: "7661 Arundel Mills Blvd #1033", locality: "Hanover", city: "Hanover", region: "MD", postalCode: "21076", country: "US", countryName: "United States" },
] as const;
export type Address = (typeof ADDRESSES)[number];
export const BUSINESS_ADDRESS = ADDRESSES[0];
export const MAILING_ADDRESS = ADDRESSES[1];

export const addressLine = (o: Address) =>
  o.country === "NG" ? `${o.street}, ${o.locality}, ${o.city} ${o.postalCode}, ${o.countryName}` : `${o.street}, ${o.city}, ${o.region} ${o.postalCode}, USA`;

/** One sentence every assistant uses, so the wording never drifts into "office". */
export const ADDRESS_FACT = `EmmaForYou is based in Lagos, Nigeria. Business address: ${addressLine(BUSINESS_ADDRESS)} (not a walk-in office; meetings are arranged by message or a booked call). US mailing address, for post only: ${addressLine(MAILING_ADDRESS)}. Clients worldwide work with us by video call and WhatsApp.`;

/** Public contact line used by Ask Emma and the agents. */
export const CONTACT_LINE = "Phone +234 915 300 5047, email help@emmaforyou.online.";
