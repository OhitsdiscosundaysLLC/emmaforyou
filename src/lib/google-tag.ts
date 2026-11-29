/**
 * Google Analytics (GA4, through the Google tag) — loaded ONLY after the visitor says yes.
 *
 * - Nothing from Google is loaded until the visitor clicks "Accept" in the cookie notice.
 * - Do Not Track, Global Privacy Control and the site's own opt-out always win: the tag never loads.
 * - The owner's private pages (/dashboard, /portal) never load it.
 * - The choice is remembered in localStorage ("efy_ga_consent") and can be changed on /cookies.
 *
 * The tag ID is public (it appears in every page that uses it), so it is not a secret.
 */

/** GA4 property "emmaforyou.online", web stream "EmmaForYou website" (stream 16441490941). */
export const GOOGLE_TAG_ID = String(
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_GA_MEASUREMENT_ID) || "G-VQRT3F7Q5C",
).trim();

const CONSENT_KEY = "efy_ga_consent";
export type Consent = "granted" | "denied";

type GtagWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

const isBrowser = () => typeof window !== "undefined" && typeof document !== "undefined";

export function privacySignal(): boolean {
  if (!isBrowser()) return true;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  let optedOut = false;
  try { optedOut = window.localStorage.getItem("efy_no_track") === "1"; } catch { /* blocked storage */ }
  return optedOut || navigator.doNotTrack === "1" || nav.globalPrivacyControl === true;
}

function privatePage(): boolean {
  return /^\/(dashboard|portal)(\/|$)/.test(window.location.pathname);
}

export function getConsent(): Consent | null {
  if (!isBrowser()) return null;
  try {
    const v = window.localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

/** True when the cookie notice should be shown: no choice yet and no browser privacy signal. */
export function needsConsentChoice(): boolean {
  return isBrowser() && !!GOOGLE_TAG_ID && !privacySignal() && !privatePage() && getConsent() === null;
}

let loaded = false;

/** Loads the Google tag if, and only if, the visitor has agreed and no privacy signal is set. */
export function loadGoogleTag(): void {
  if (loaded || !isBrowser() || !GOOGLE_TAG_ID) return;
  if (getConsent() !== "granted" || privacySignal() || privatePage()) return;
  loaded = true;
  const w = window as GtagWindow;
  w.dataLayer = w.dataLayer || [];
  // Same shape as Google's snippet: gtag pushes the `arguments` object.
  w.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
  };
  w.gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" });
  w.gtag("js", new Date());
  w.gtag("config", GOOGLE_TAG_ID, { anonymize_ip: true, allow_google_signals: false, allow_ad_personalization_signals: false });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GOOGLE_TAG_ID)}`;
  document.head.appendChild(s);
}

export function setConsent(choice: Consent): void {
  if (!isBrowser()) return;
  try { window.localStorage.setItem(CONSENT_KEY, choice); } catch { /* blocked storage */ }
  if (choice === "granted") loadGoogleTag();
  else if (loaded) {
    // Already loaded this visit: tell Google to stop storing analytics data; the tag is gone on next load.
    (window as GtagWindow).gtag?.("consent", "update", { analytics_storage: "denied" });
  }
  window.dispatchEvent(new CustomEvent("efy-consent", { detail: choice }));
}

/** GA4 recommended names for the site's key actions, so they can be marked as key events. */
const GA_NAMES: Record<string, string> = {
  lead_submitted: "generate_lead",
  intake_submitted: "generate_lead",
  assistant_lead: "generate_lead",
  publishing_enquiry_submitted: "generate_lead",
  newsletter_subscribed: "sign_up",
  affiliate_signup: "sign_up",
};

/** Forwards a first-party event to GA4 when the tag is loaded. Page views are sent by the tag itself. */
export function gaEvent(event: string, props: Record<string, string | number | boolean> = {}): void {
  if (!loaded || event === "page_view") return;
  const w = window as GtagWindow;
  const name = GA_NAMES[event] ?? event;
  w.gtag?.("event", name, name === event ? props : { ...props, source_event: event });
}
