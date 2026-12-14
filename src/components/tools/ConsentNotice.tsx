import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { loadGoogleTag, needsConsentChoice, setConsent } from "../../lib/google-tag";

/**
 * Small, non-blocking cookie notice. Google Analytics loads only after "Accept".
 * Never shown when Do Not Track / Global Privacy Control is on (the answer is already "no").
 */
export default function ConsentNotice() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    loadGoogleTag(); // returning visitor who already said yes
    // Wait a moment so the notice never competes with the first paint of the page.
    const t = window.setTimeout(() => setOpen(needsConsentChoice()), 1800);
    const reopen = () => setOpen(true);
    window.addEventListener("efy-open-consent", reopen);
    return () => { window.clearTimeout(t); window.removeEventListener("efy-open-consent", reopen); };
  }, []);

  if (!open) return null;
  const choose = (c: "granted" | "denied") => { setConsent(c); setOpen(false); };

  return (
    <div
      role="dialog"
      aria-live="polite"
      /* Phones: sits above the fixed "Quick actions" bar (ConversionLayer, z-65, ~66px) so both buttons can be tapped. */
      aria-label="Cookie choice"
      data-no-reveal
      className="lg fixed bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] left-4 right-4 z-[70] max-w-sm rounded-2xl md:bottom-4 md:right-auto border border-border bg-background/95 p-4 text-sm shadow-[var(--shadow-card)]"
    >
      <p className="text-foreground">
        May we use Google Analytics cookies to see which pages help visitors? No advertising, and you can change this any time.{" "}
        <Link to="/cookies" className="underline">Cookie policy</Link>
      </p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => choose("granted")} className="rounded-full bg-[var(--emma-violet,#6d5bff)] px-4 py-1.5 font-semibold text-white">
          Accept
        </button>
        <button type="button" onClick={() => choose("denied")} className="rounded-full border border-border px-4 py-1.5 font-semibold text-foreground">
          No thanks
        </button>
      </div>
    </div>
  );
}
