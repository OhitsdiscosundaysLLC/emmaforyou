import { Flag } from "@/components/future/Flag";
import EmmaAISection from "../components/home/EmmaAISection";
import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import SocialProofBar from "../components/SocialProofBar";
import ProblemSection from "../components/ProblemSection";
import ServicesSection from "../components/ServicesSection";
import AnalyserTeaser from "../components/AnalyserTeaser";
import TestimonialsPreview from "../components/TestimonialsPreview";
import HowItWorksPricing from "../components/home/HowItWorksPricing";
import AboutTeaser from "../components/AboutTeaser";
import ComparisonTable from "../components/home/ComparisonTable";
import IntakeSection from "../components/home/IntakeSection";
import StrategyCallSection from "../components/home/StrategyCallSection";
import FaqAccordion from "../components/home/FaqAccordion";
import FloatingWhatsApp from "../components/home/FloatingWhatsApp";
import RoiSection from "../components/home/RoiSection";
import PrototypeBuilder from "../components/home/PrototypeBuilder";
import ShowcaseStrip, { ShowcaseCounters } from "../components/showcase/ShowcaseStrip";
import TransformationSlider from "../components/home/TransformationSlider";
import GrowthOS from "../components/home/GrowthOS";
import HeroFounder from "../components/home/HeroFounder";
import GrowthStory from "../components/home/GrowthStory";
import ServiceExplorer from "../components/home/ServiceExplorer";
import SolutionFinder from "../components/future/SolutionFinder";
import FutureOrb from "../components/future/FutureOrb";
import { KineticText } from "../components/future/Kinetic";
import SelectedWork from "../components/home/SelectedWork";
import ToolsHub from "../components/home/ToolsHub";
import PublishingSection from "../components/home/PublishingSection";
import InternsSection from "../components/home/InternsSection";
import ResultsTicker from "../components/home/ResultsTicker";
import AudiencePaths from "../components/home/AudiencePaths";
import QuickEnquiry from "../components/home/QuickEnquiry";
import NicheShowcase from "../components/NicheShowcase";
import MissionSection from "../components/MissionSection";
import WaitlistSection from "../components/WaitlistSection";
import StatsSection from "../components/StatsSection";
import TrustBadges from "../components/home/TrustBadges";
import CountdownUrgency from "../components/home/CountdownUrgency";
import { useI18n } from "../lib/i18n";
import { homeExperienceCopy } from "../lib/home-experience-copy";
import { ArrowRight, CheckCircle2, MessageCircle } from "lucide-react";
import { pageHead, itemListLd, HOME_ALTERNATES } from "@/lib/seo";
import { SERVICES } from "@/lib/services-data";


const WHATSAPP_URL = "https://wa.me/message/HHGMMWMRJFYUC1";


export const Route = createFileRoute("/")({
  component: HomePage,
  head: () =>
    pageHead({
      title: "EmmaForYou — AI Automation, Websites & Digital Growth Agency",
      description: "EmmaForYou builds AI chat and booking automation, websites, online stores, email, social and ads for growing businesses in Nigeria, the USA, Europe and Africa.",
      ogDescription: "Websites, online stores, AI agents and automation for local businesses, ecommerce brands and communities. Get a free growth plan or build a free prototype in a minute.",
      path: "/",
      alternates: HOME_ALTERNATES,
      jsonLd: [
        itemListLd("EmmaForYou services", SERVICES.map((s) => ({ name: s.name, path: `/services/${s.slug}` }))),
      ],
    }),
});

function HomePage() {
  const { t, lang } = useI18n();
  const hx = homeExperienceCopy[lang];

  return (
    <>
      <Navbar />
      <main id="main-content">
        {/* Hero: midnight band with a working demo of the product */}
        <section className="hero-ink hero-x relative overflow-hidden" data-scroll>
          <div className="hero-ink-grid" aria-hidden="true" />
          <div className="hero-x-horizon" aria-hidden="true" />
          <div className="hero-ink-glow" aria-hidden="true" />
          {/* Signature liquid-glass orb (live WebGL, CSS fallback) floating behind the product demo */}
          <FutureOrb className="-right-40 -top-6 z-0 w-[300px] opacity-40 sm:-right-36 sm:top-16 sm:w-[460px] sm:opacity-60 lg:-right-10 lg:top-16 lg:w-[600px] lg:opacity-100" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-32 md:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-14 lg:pb-28 lg:pt-40">
            <div className="hero-ink-copy hero-par-copy relative z-10">
              <motion.p
                className="hero-kicker"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              >
                <span className="hero-kicker-dot" aria-hidden="true" />
                {hx.kicker}
              </motion.p>
              <h1 className="hero-ink-title">
                <KineticText text={`${t("hero_title_1")} ${t("hero_title_2")} ${t("hero_title_3")}${t("hero_title_4")}.`} shine={t("hero_title_4").split(" ")} />
              </h1>
              <p className="mt-4 text-sm font-medium tracking-wide text-[var(--emma-cyan)]/90">Helping businesses grow — from Lagos to the world.</p>
              {/* Plain text on purpose: this paragraph is the mobile LCP element, and a JS fade-in from opacity 0
                  held LCP back until hydration (Lighthouse mobile 11.9 s). */}
              <p className="hero-ink-sub">{t("hero_sub")}</p>
              <motion.div
                className="mt-9 flex flex-wrap items-center gap-3"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.28 }}
              >
                <a href="#enquire" data-track="hero_get_plan" className="btn-gold inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-[15px]">
                  {hx.heroPlan}<ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a href="#prototype" data-track="hero_try_prototype" className="hero-ghost-btn">
                  {hx.heroTry}
                </a>
                <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" data-track="hero_whatsapp" className="inline-flex w-full items-center gap-1.5 text-sm font-medium text-white/75 underline-offset-4 hover:text-white hover:underline sm:w-auto">
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />{hx.heroWa}
                </a>
              </motion.div>
              <motion.ul
                className="hero-ink-proof"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.4 }}
              >
                {hx.proof.map((item) => (
                  <li key={item}><CheckCircle2 aria-hidden="true" />{item}</li>
                ))}
                <li><a href="#tools" className="underline-offset-4 hover:text-white hover:underline">Explore all free tools ↓</a></li>
              </motion.ul>
            </div>
            <motion.div
              className="hero-par-demo relative z-10"
              initial={{ opacity: 0, y: 30, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.9, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              <GrowthOS />
              <HeroFounder />
            </motion.div>
          </div>
          <a href="#work" className="hero-x-cue" aria-label="Scroll to selected work"><span aria-hidden="true" /></a>
        </section>

        {/* Conversion journey: offer → "this is for me" (audiences, problems) → core services → real work and live AI output →
            free tools → how it works + prices → proof and trust (testimonials unchanged) → FAQ → enquiry/call/brief.
            Owner switches: control room → Content → Homepage. */}
        <Flag id="home-emma-ai"><EmmaAISection /></Flag>
        <ResultsTicker />
        <Flag id="home-audiences"><AudiencePaths /></Flag>
        <ProblemSection />
        <ServicesSection />
        <Flag id="home-finder"><SolutionFinder /></Flag>
        <SelectedWork />
        <Flag id="home-showcase"><HomeShowcase title={hx.showcaseTitle} /></Flag>
        <Flag id="home-prototype"><PrototypeBuilder /></Flag>
        <Flag id="home-tools"><ToolsHub /></Flag>
        <GrowthStory />
        <Flag id="home-how-it-works"><HowItWorksPricing /></Flag>
        <SocialProofBar />
        <TransformationSlider />
        <Flag id="home-explorer"><ServiceExplorer /></Flag>
        <NicheShowcase />
        <AnalyserTeaser />
        <RoiSection />
        <ComparisonTable />
        <Flag id="home-publishing"><PublishingSection /></Flag>
        <AboutTeaser />
        <Flag id="home-stats"><StatsSection /></Flag>
        <Flag id="home-testimonials"><TestimonialsPreview /></Flag>
        <Flag id="home-trust"><TrustBadges /></Flag>
        <Flag id="home-interns"><InternsSection /></Flag>
        <FaqAccordion />
        <MissionSection />
        {/* The page ends on conversion: quick enquiry → book a call → full brief. */}
        <Flag id="home-quick-enquiry"><QuickEnquiry /></Flag>
        <StrategyCallSection />
        <IntakeSection />
        <Flag id="home-countdown"><CountdownUrgency /></Flag>
        <Flag id="home-waitlist"><WaitlistSection /></Flag>
      </main>
      <Footer />
      <FloatingWhatsApp />
    </>
  );
}

/** "Made on EmmaForYou": live counters from the tools + the newest showcase items (hides when there are too few). */
function HomeShowcase({ title }: { title: string }) {
  return (
    <div className="pb-6 pt-10" id="made-with-ai">
      <ShowcaseCounters className="mx-auto max-w-5xl px-5" />
      <ShowcaseStrip min={1} limit={12} title={title} />
    </div>
  );
}
