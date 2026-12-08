import { createMiddleware, createStart } from "@tanstack/react-start";

/**
 * SEO: one URL per page. "/services/website-design/" used to answer with a temporary 307; search engines should get
 * a permanent 308 to the address without the trailing slash (the canonical tags already point there).
 */
const trailingSlash = createMiddleware({ type: "request" }).server(async ({ request, next }) => {
  const url = new URL(request.url);
  if (url.pathname.length > 1 && url.pathname.endsWith("/") && !url.pathname.startsWith("/api/") && (request.method === "GET" || request.method === "HEAD")) {
    const path = url.pathname.replace(/\/+$/, "") || "/";
    return new Response(null, { status: 308, headers: { Location: `${path}${url.search}`, "Cache-Control": "public, max-age=3600" } });
  }
  return next();
});

/**
 * SEO: the production alias emmaforyou.vercel.app served every page with a 200 (canonicals pointed at www, but Search
 * Console still showed vercel.app URLs). Page requests on that one host now get a permanent 308 to the same path on
 * www.emmaforyou.online. API and server-function paths are NOT redirected: pg_cron jobs call
 * https://emmaforyou.vercel.app/api/* and must keep working. Preview deployments (other *.vercel.app hosts) are untouched
 * and already send X-Robots-Tag: noindex.
 */
const PRIMARY_ORIGIN = "https://www.emmaforyou.online";
const LEGACY_HOSTS = new Set(["emmaforyou.vercel.app"]);
const legacyHost = createMiddleware({ type: "request" }).server(async ({ request, next }) => {
  const url = new URL(request.url);
  const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host).split(",")[0].trim().toLowerCase();
  if (
    LEGACY_HOSTS.has(host) &&
    (request.method === "GET" || request.method === "HEAD") &&
    !url.pathname.startsWith("/api/") &&
    !url.pathname.startsWith("/_")
  ) {
    return new Response(null, { status: 308, headers: { Location: `${PRIMARY_ORIGIN}${url.pathname}${url.search}`, "Cache-Control": "public, max-age=3600" } });
  }
  return next();
});

export const startInstance = createStart(() => ({ requestMiddleware: [legacyHost, trailingSlash] }));
