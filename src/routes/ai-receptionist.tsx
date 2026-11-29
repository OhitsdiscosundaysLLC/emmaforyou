import { createFileRoute, Link } from "@tanstack/react-router";
import ToolShell from "../components/tools/ToolShell";
import ReceptionistDemo from "../components/tools/ReceptionistDemo";
import { pageHead, breadcrumbLd, faqLd } from "@/lib/seo";

const ANSWERS = [
  { q: "What is an AI receptionist?", a: "An AI receptionist is an assistant that answers customer messages for your business around the clock: it replies to questions about prices, hours and services, and books appointments or reservations into your calendar. It works on WhatsApp, Instagram, Facebook Messenger and your website chat." },
  { q: "Will it give customers wrong information?", a: "It only answers from the information you approve: your services, prices, hours and policies. When a question isn't covered, it says it will check with your team and passes the conversation to a person." },
  { q: "Can it answer phone calls?", a: "This demo covers chat and voice in the browser. Phone answering is possible with a separate telephony setup; we scope it on a strategy call because it depends on your phone provider and country." },
  { q: "How much does an AI receptionist cost?", a: "With EmmaForYou, messaging automation starts at $99/month (Starter, basic WhatsApp automation). Full WhatsApp and email automation is in the Growth plan at $299/month, and AI chatbot deployment with CRM setup is in Pro at $799/month. Answering phone calls is quoted separately because it depends on your phone provider and country." },
  { q: "Is an AI receptionist worth it for a small business?", a: "Usually yes if you get the same questions many times a week, enquiries arrive after hours, or a missed booking costs real money (salons, clinics, restaurants, trades, real estate). If you only get a few messages a week, or nearly every enquiry needs a custom quote, start with a faster reply process and a booking link instead." },
  { q: "How long does setup take?", a: "Most setups go live in two to three weeks: discovery, training on your prices and policies, connecting WhatsApp, Instagram, your website and calendar, then testing on real past conversations before it talks to a customer." },
  { q: "What happens to what I type here?", a: "Your messages are sent to our AI provider only to generate the reply. We don't store the conversation, and voice input is converted to text by your own browser." },
];

export const Route = createFileRoute("/ai-receptionist")({
  component: Page,
  head: () =>
    pageHead({
      title: "AI Receptionist for Small Business: Free Live Demo (Chat & Voice)",
      description: "Try an AI receptionist live: ask a sample salon, clinic or restaurant about prices and hours and book by text or voice. See what it costs and how setup works.",
      path: "/ai-receptionist",
      jsonLd: [
        breadcrumbLd([{ name: "Home", path: "/" }, { name: "AI receptionist demo", path: "/ai-receptionist" }]),
        faqLd(ANSWERS),
      ],
    }),
});

function Page() {
  return (
    <ToolShell
      eyebrow="Live demo · AI automation"
      title="AI receptionist for small business: try it live"
      intro="Pick a sample business and message it like a customer would, or tap the mic and speak. It answers questions and books appointments in seconds, day or night. This is the assistant we set up for clients."
      answers={ANSWERS}
    >
      <ReceptionistDemo />
      <nav aria-label="AI receptionist resources" className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { to: "/blog/ai-receptionist-small-business", t: "AI receptionist guide", d: "What it does, what it costs, how to set one up" },
          { to: "/compare/ai-receptionist-vs-human-receptionist", t: "AI vs human receptionist", d: "Cost, speed and quality compared" },
          { to: "/services/ai-automation", t: "AI automation service", d: "What's included when we build yours" },
          { to: "/pricing", t: "Plans and prices", d: "Published monthly plans from $99" },
        ].map((x) => (
          <Link key={x.to} to={x.to} className="rounded-2xl border border-border bg-card p-4 transition hover:border-[color:var(--emma-violet)]">
            <span className="block font-semibold text-foreground">{x.t}</span>
            <span className="mt-1 block text-sm text-muted-foreground">{x.d}</span>
          </Link>
        ))}
      </nav>
    </ToolShell>
  );
}
