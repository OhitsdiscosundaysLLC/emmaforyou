import { Outlet, Link, createRootRoute, HeadContent, Scripts, useRouterState, redirect } from "@tanstack/react-router";
import { isKnownRoute, liveConfig } from "../lib/live-config";
import { currentHost, legacyRedirect } from "../lib/host-redirect";
import { useEffect } from "react";
import { I18nProvider } from "../lib/i18n";
import { installClickTracking, track } from "../lib/analytics";
import { ORG_DESCRIPTION, VERIFICATION_META, founderLd, organizationLd, websiteLd } from "../lib/seo";




import appCss from "../styles.css?url";
import LanguageOffer from "../components/tools/LanguageOffer";
import PageTranslator from "../components/tools/PageTranslator";
import VoiceAsk from "../components/tools/VoiceAsk";
import SiteRuntime from "../components/future/SiteRuntime";
import { Flag } from "../components/future/Flag";
import ConversionLayer from "../components/tools/ConversionLayer";
import MotionRuntime from "../components/future/MotionRuntime";
import SearchLauncher from "../components/future/SearchLauncher";
import FounderPresence from "../components/future/FounderPresence";
import ScrollTop from "../components/future/ScrollTop";
import DesignTokens from "../components/future/DesignTokens";
import NotFoundComponent from "../components/future/NotFound";
import ConsentNotice from "../components/tools/ConsentNotice";

const GOOGLE_FONTS_CSS = "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700&display=swap";

export const Route = createRootRoute({
  // Runs on the server for every page request (and on client navigations): loads the owner's
  // published settings (so pageHead() server-renders SEO overrides) and answers live redirects
  // with a real HTTP 301/302. Redirects never apply to an address that has its own route.
  beforeLoad: async ({ location }) => {
    // Old published address (emmaforyou.lovable.app) → same path on the canonical domain, permanently.
    const legacy = legacyRedirect(await currentHost(), location.pathname, location.searchStr ?? "");
    if (legacy) {
      if (typeof window !== "undefined") { window.location.replace(legacy); return; }
      throw redirect({ href: legacy, statusCode: 301 });
    }
    if (location.pathname.startsWith("/api/")) return;
    let cfg; try { cfg = await liveConfig(); } catch { return; }
    const path = location.pathname.replace(/\/$/, "") || "/";
    const hit = cfg.redirects.find((r) => r.from_path === path);
    if (hit && /^\/[^/]/.test(hit.to_path) && !(await isKnownRoute(path))) {
      const search = hit.to_path.includes("?") ? "" : location.searchStr ?? "";
      throw redirect({ href: hit.to_path + search, statusCode: hit.code === 302 ? 302 : 301 });
    }
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "EmmaForYou — AI Automation, Websites & Digital Growth Agency" },
      { name: "description", content: ORG_DESCRIPTION },
      { name: "author", content: "EmmaForYou" },
      { name: "seoclerks-verify", content: "816a3fad0624a3a9832d0a54a4af4299" },
      { name: "theme-color", content: "#0b0d24" },
      { name: "format-detection", content: "telephone=no" },
      ...VERIFICATION_META,
    ],
    scripts: [
      // Core Web Vitals: Google Fonts' stylesheet was render-blocking (~1.75 s of the homepage's measured 3.8 s LCP).
      // Inserted from script it no longer blocks the first paint; text shows in the size-matched fallbacks
      // ("Poppins Fallback"/"Inter Fallback" in styles.css) and swaps without moving layout.
      { children: `(function(){var l=document.createElement("link");l.rel="stylesheet";l.href=${JSON.stringify(GOOGLE_FONTS_CSS)};document.head.appendChild(l)})()` },
      ...[organizationLd(), websiteLd(), founderLd()].map((x) => ({ type: "application/ld+json", children: JSON.stringify(x) })),
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      // Site icon = the founder's photo (plain crops of /images/emmanuel.webp), at sizes Google Search accepts (multiples of 48px).
      { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
      { rel: "icon", type: "image/png", href: "/icons/favicon-96.png", sizes: "96x96" },
      { rel: "icon", type: "image/png", href: "/icons/emmanuel-logo-192.png", sizes: "192x192" },
      { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png", sizes: "180x180" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

/** Same rule as DarkModeToggle: saved choice ("efyTheme") first, then the system preference. */
const THEME_BOOT = `try{var t=localStorage.getItem("efyTheme");if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-theme",t)}catch(e){}`;

function RootShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const docLang = /^\/fr(\/|$)/.test(pathname) ? "fr" : /^\/de(\/|$)/.test(pathname) ? "de" : "en";
  return (
    <html lang={docLang} suppressHydrationWarning>
      <head>
        {/* Apply the visitor's saved theme before first paint on every page, including pages without the navbar toggle (/explore, dashboards). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  return (
    <I18nProvider>
      <AnalyticsTracker />
      <MotionRuntime />
      <DesignTokens />
      <SiteRuntime />
      <Outlet />
      <PageTranslator />
      <LanguageOffer />
      <Flag id="ask-emma"><VoiceAsk /></Flag>
      <ConversionLayer />
      <SearchLauncher />
      <FounderPresence />
      <ScrollTop />
      <ConsentNotice />
    </I18nProvider>
  );
}

/** Records a page view on every route change and counts WhatsApp/phone/email clicks site-wide. */
function AnalyticsTracker() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  useEffect(() => installClickTracking(), []);
  useEffect(() => {
    track("page_view");
  }, [pathname]);
  return null;
}
