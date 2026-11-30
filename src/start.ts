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

export const startInstance = createStart(() => ({ requestMiddleware: [trailingSlash] }));
