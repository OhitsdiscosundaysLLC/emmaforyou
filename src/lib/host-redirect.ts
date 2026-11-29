import { SITE_URL } from "./seo";

/**
 * Old published hosts that must permanently redirect to the same path on the canonical domain.
 * Only exact hostnames are listed, so Lovable's editor previews (id-preview--….lovable.app),
 * Vercel previews and local dev are never redirected.
 */
export const LEGACY_HOSTS = new Set(["emmaforyou.lovable.app"]);

/** The canonical URL for a request on a legacy host, or null when no redirect applies. */
export function legacyRedirect(host: string | null | undefined, pathname: string, search = ""): string | null {
  const h = (host ?? "").toLowerCase().split(":")[0];
  if (!LEGACY_HOSTS.has(h)) return null;
  const target = new URL(SITE_URL);
  if (target.hostname === h) return null; // never redirect to itself
  return `${SITE_URL}${pathname.startsWith("/") ? pathname : `/${pathname}`}${search}`;
}

/** Host of the current request: the browser's location, or the incoming request during SSR. */
export async function currentHost(): Promise<string | null> {
  if (typeof window !== "undefined") return window.location.host;
  if (import.meta.env.SSR) {
    try {
      const { getRequest } = await import("@tanstack/react-start/server");
      const req = getRequest();
      return req.headers.get("x-forwarded-host") ?? new URL(req.url).host;
    } catch {
      return null;
    }
  }
  return null;
}
