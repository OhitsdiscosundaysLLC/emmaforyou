import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarCheck, MapPin, MessageCircle, Phone } from "lucide-react";
import ToolShell from "../components/tools/ToolShell";
import { BUSINESS_EMAIL, BUSINESS_PHONE, BUSINESS_PHONE_DISPLAY, BUSINESS_ADDRESS, WHATSAPP_URL, breadcrumbLd, faqLd, addressLine, pageHead, serviceLd } from "@/lib/seo";

/**
 * Local landing page for the business's real base (Lagos), where EmmaForYou meets clients in person.
 * SEO: "website design in lagos" / "web design company in lagos" / "website designer in lagos" (480/mo each,
 * low competition, Google Ads data for Nigeria, Oct 2026). Every fact here is also on /services/website-design,
 * /pricing or the Google Business Profile. No local client names, results or reviews (none are verified).
 */
const PATH = "/website-design-lagos";

const FAQS = [
  { q: "Do you meet clients in person in Lagos?", a: "Yes. EmmaForYou is based in Lagos and meets clients in person across Lagos for discovery, planning and handover sessions. Everything else can run on WhatsApp and video calls if that suits you better." },
  { q: "How much does a website cost in Lagos?", a: "One-off websites get a fixed quote after a free call, based on the number of pages and features such as booking, payments or a store. A custom website (or rebuild) is also included in the Pro monthly plan. Published plans are on the pricing page." },
  { q: "How long does a website take?", a: "A focused small business website usually takes two to four weeks, depending on how quickly content and photos are ready." },
  { q: "Can I see something before I pay?", a: "Yes. The free prototype builder creates a clickable draft of your site from a short description, and the free website audit scores your current site with its top fixes." },
  { q: "Can you build an online store or add WhatsApp ordering?", a: "Yes. We build Shopify and WooCommerce stores and can add booking, quote requests, WhatsApp ordering and an AI assistant that answers customers on WhatsApp and the website." },
  { q: "Will my website show up on Google?", a: "Every site launches with page titles, service pages, structured data, a sitemap and Google Search Console connected, and we help set up your Google Business Profile. Nobody can guarantee rankings; these are the foundations Google needs." },
];

export const Route = createFileRoute("/website-design-lagos")({
  component: Page,
  head: () =>
    pageHead({
      title: "Website Design in Lagos — Web Designer for Businesses",
      description: "Website design in Lagos for small businesses, online stores and startups: free prototype first, fixed quote before work starts, in-person meetings across Lagos.",
      path: PATH,
      jsonLd: [
        breadcrumbLd([{ name: "Home", path: "/" }, { name: "Services", path: "/services" }, { name: "Website design in Lagos", path: PATH }]),
        { ...serviceLd({ name: "Website design in Lagos", description: "Website design and development for businesses in Lagos, Nigeria, with in-person meetings across Lagos.", path: PATH, serviceType: "Website design" }),
          areaServed: { "@type": "City", name: "Lagos", containedInPlace: { "@type": "Country", name: "Nigeria" } } },
        faqLd(FAQS),
      ],
    }),
});

const INCLUDED = [
  ["Mobile-first design in your brand", "Built and tested on real phones first, because most of your customers will see it there."],
  ["One clear next step per page", "Book, call, WhatsApp or request a quote, not ten competing buttons."],
  ["Booking, enquiries, WhatsApp or a store", "Online booking, quote requests, WhatsApp ordering, or a Shopify or WooCommerce store."],
  ["SEO groundwork from day one", "Page titles, service pages, structured data, sitemap, Search Console and help with your Google Business Profile."],
];

function Page() {
  return (
    <ToolShell
      eyebrow="Website design · Lagos"
      title="Website design in Lagos"
      intro="EmmaForYou designs and builds websites for businesses in Lagos: service businesses, online stores, communities and startups. We meet you in person anywhere in Lagos, show you a free clickable prototype first, and agree a fixed quote before any work starts."
      answers={FAQS}
      width="max-w-5xl"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <section aria-labelledby="inc-h">
          <h2 id="inc-h" className="font-display text-2xl font-semibold">What's included</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {INCLUDED.map(([t, d]) => (
              <li key={t} className="rounded-[20px] border border-border bg-card p-5">
                <h3 className="font-semibold">{t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{d}</p>
              </li>
            ))}
          </ul>
          <h2 className="mt-10 font-display text-2xl font-semibold">How it works</h2>
          <ol className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li><strong className="text-foreground">1. Free prototype and plan.</strong> Describe your business and get a clickable draft from the <Link to="/" hash="prototype" className="font-semibold text-[var(--emma-violet)] underline-offset-2 hover:underline">free prototype builder</Link>, or meet us in Lagos to plan pages, features and content.</li>
            <li><strong className="text-foreground">2. Fixed quote, then design and build.</strong> You get the price before anything is built. Most small business websites take two to four weeks.</li>
            <li><strong className="text-foreground">3. Launch and look after it.</strong> Tested on real phones, connected to Google Search Console, with optional monthly care.</li>
          </ol>
          <p className="mt-6 text-sm text-muted-foreground">
            Already have a site? A <Link to="/expertise/$slug" params={{ slug: "website-redesign" }} className="font-semibold text-[var(--emma-violet)] underline-offset-2 hover:underline">website redesign</Link> keeps what Google already knows about it, and the <Link to="/website-audit" className="font-semibold text-[var(--emma-violet)] underline-offset-2 hover:underline">free website audit</Link> shows its top fixes first. Selling online? See <Link to="/services/$slug" params={{ slug: "ecommerce" }} className="font-semibold text-[var(--emma-violet)] underline-offset-2 hover:underline">ecommerce and Shopify stores</Link>. Full details: <Link to="/services/$slug" params={{ slug: "website-design" }} className="font-semibold text-[var(--emma-violet)] underline-offset-2 hover:underline">website design and development</Link> and <Link to="/pricing" className="font-semibold text-[var(--emma-violet)] underline-offset-2 hover:underline">published plans</Link>.
          </p>
        </section>
        <aside className="space-y-3" aria-label="Contact EmmaForYou in Lagos">
          <div className="rounded-[20px] border border-border bg-card p-5">
            <p className="flex items-center gap-2 font-semibold"><MapPin className="h-5 w-5 text-[var(--emma-violet)]" aria-hidden="true" />Based in Lagos, Nigeria</p>
            <address className="mt-1 text-sm not-italic text-foreground">Business address: {addressLine(BUSINESS_ADDRESS)}</address>
            <p className="mt-1 text-sm text-muted-foreground">In-person meetings across Lagos by appointment. Clients elsewhere work with us on WhatsApp and video calls.</p>
          </div>
          <a href={`tel:${BUSINESS_PHONE}`} className="flex items-start gap-4 rounded-[20px] border border-border bg-card p-5 hover:border-[var(--emma-violet)]" data-track="lagos_call">
            <Phone className="h-6 w-6 shrink-0 text-[var(--emma-violet)]" aria-hidden="true" /><span><span className="block font-semibold">Call {BUSINESS_PHONE_DISPLAY}</span><span className="block text-sm text-muted-foreground">or email {BUSINESS_EMAIL}</span></span>
          </a>
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="flex items-start gap-4 rounded-[20px] border border-border bg-card p-5 hover:border-[var(--emma-violet)]" data-track="lagos_whatsapp">
            <MessageCircle className="h-6 w-6 shrink-0 text-[#25d366]" aria-hidden="true" /><span><span className="block font-semibold">WhatsApp</span><span className="block text-sm text-muted-foreground">Fastest for quick questions and to arrange a meeting.</span></span>
          </a>
          <Link to="/book" className="flex items-start gap-4 rounded-[20px] border border-border bg-card p-5 hover:border-[var(--emma-violet)]" data-track="lagos_book">
            <CalendarCheck className="h-6 w-6 shrink-0 text-[var(--emma-violet)]" aria-hidden="true" /><span><span className="block font-semibold">Book a free 30-minute call</span><span className="block text-sm text-muted-foreground">Then meet in person if it helps.</span></span>
          </Link>
          <Link to="/" hash="prototype" className="btn-primary-gradient inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white">
            Build a free prototype <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </aside>
      </div>
    </ToolShell>
  );
}
