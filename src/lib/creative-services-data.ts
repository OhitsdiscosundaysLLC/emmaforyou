/**
 * Creative service lines added by the owner: game design & development; physical architecture, interior design
 * & 3D visualisation; writing, editing & translation (2026-12-08); video & animation (2D, 3D, motion graphics,
 * explainers; 2026-12-09). Merged into EXPERTISE / SERVICES /
 * service extras / service Q&A the same way as publishing-data.ts, so the service pages, catalogue,
 * navigation, footer, sitemap, search, llms.txt and Ask Emma all describe these offers the same way.
 *
 * Honesty rules for this copy (keep them when editing):
 * - No prices beyond "quoted per project", no turnaround times, no client results, no guarantees.
 * - No portfolio items: none are recorded yet for these lines, so pages show no "client work".
 * - Games: no claim of console certification, publisher deals or specific engines; console releases
 *   depend on the platform holder's developer programme.
 * - Architecture: concept design, layouts and visualisation. EmmaForYou does not claim to be a
 *   registered/licensed architect; drawings for building approval are prepared or sealed by a
 *   registered architect or engineer where the law requires it (ARCON in Nigeria, the ARB in the UK,
 *   state licensing in the US).
 * - Translation: languages listed are those the site already states (English, French, Spanish,
 *   German). Not certified or sworn translation. Machine assistance is disclosed; human review is the
 *   default for anything published.
 * - Tool chips list platforms and deliverable formats, not software brands, until the owner confirms
 *   which engines and design software are used.
 * Keyword research and page map: docs/seo/new-categories-2026-12-08.md.
 */
import type { ServiceItem } from "./services-data";
import type { InquiryQuestion, ServiceExtra, ServiceQA } from "./service-extras";

export type CreativeFamily = "games" | "spaces" | "words" | "motion";

/** Hub service pages (/services/<slug>); each renders the expertise record of the same slug. */
export const CREATIVE_SERVICES = [
  { slug: "game-design-development", name: "Game Design & Development", icon: "🎮", short: "2D, 3D, mobile and multiplayer games" },
  { slug: "architecture-interior-3d-design", name: "Architecture, Interior & 3D Design", icon: "🏛️", short: "Spaces designed and visualised in 3D" },
  { slug: "writing-translation", name: "Writing, Editing & Translation", icon: "✍️", short: "Clear words in the languages you need" },
  { slug: "video-animation", name: "Video & Animation", icon: "🎬", short: "2D, 3D, motion graphics and explainers" },
];

export const CREATIVE_FAMILY_OF: Record<string, CreativeFamily> = {
  "game-design-development": "games", "mobile-game-development": "games",
  "architecture-interior-3d-design": "spaces", "interior-design": "spaces", "3d-rendering-visualization": "spaces",
  "writing-translation": "words", "content-writing": "words", "proofreading-editing": "words", "translation-localization": "words",
  "video-animation": "motion", "2d-animation": "motion", "3d-animation": "motion", "motion-graphics": "motion", "explainer-videos": "motion",
};

export const isCreativeSlug = (s: string) => s in CREATIVE_FAMILY_OF;

/** Pages in each family, hub first (used for "related services" and the hub's "go deeper" links). */
export const CREATIVE_LINKS: Record<CreativeFamily, { slug: string; label: string; to: string; short: string }[]> = {
  games: [
    { slug: "game-design-development", label: "Game Design & Development", to: "/services/game-design-development", short: "Concept to playable game" },
    { slug: "mobile-game-development", label: "Mobile Game Development", to: "/expertise/mobile-game-development", short: "Android and iOS games" },
  ],
  spaces: [
    { slug: "architecture-interior-3d-design", label: "Architecture, Interior & 3D Design", to: "/services/architecture-interior-3d-design", short: "Concepts, layouts and visualisation" },
    { slug: "interior-design", label: "Interior Design", to: "/expertise/interior-design", short: "Homes, offices, shops and hospitality" },
    { slug: "3d-rendering-visualization", label: "3D Rendering & Visualisation", to: "/expertise/3d-rendering-visualization", short: "Renders, models and walkthroughs" },
  ],
  words: [
    { slug: "writing-translation", label: "Writing, Editing & Translation", to: "/services/writing-translation", short: "Business, technical and web writing" },
    { slug: "content-writing", label: "Website & SEO Content Writing", to: "/expertise/content-writing", short: "Pages, blogs and articles" },
    { slug: "proofreading-editing", label: "Proofreading & Editing", to: "/expertise/proofreading-editing", short: "Correct, clear and consistent" },
    { slug: "translation-localization", label: "Translation & Localisation", to: "/expertise/translation-localization", short: "Documents, websites and marketing" },
  ],
  motion: [
    { slug: "video-animation", label: "Video & Animation", to: "/services/video-animation", short: "2D, 3D and motion design" },
    { slug: "2d-animation", label: "2D Animation", to: "/expertise/2d-animation", short: "Characters, cartoons and whiteboard" },
    { slug: "3d-animation", label: "3D Animation", to: "/expertise/3d-animation", short: "Products, characters and spaces" },
    { slug: "motion-graphics", label: "Motion Graphics & Logo Animation", to: "/expertise/motion-graphics", short: "Brand, social and UI motion" },
    { slug: "explainer-videos", label: "Explainer Videos", to: "/expertise/explainer-videos", short: "Your offer explained in a short video" },
  ],
};

/** Existing pages that belong next to each family (linked, not duplicated). */
const NEIGHBOURS: Record<CreativeFamily, { label: string; to: string; short: string }[]> = {
  games: [
    { label: "UI/UX Design", to: "/expertise/ui-ux-design", short: "Interfaces people understand" },
    { label: "App Development", to: "/services/app-development", short: "Mobile and web apps" },
    { label: "3D Rendering & Visualisation", to: "/expertise/3d-rendering-visualization", short: "Models and renders" },
  ],
  spaces: [
    { label: "Website Design & Dev", to: "/services/website-design", short: "Show your projects online" },
    { label: "Game Design & Development", to: "/services/game-design-development", short: "Interactive 3D worlds" },
  ],
  words: [
    { label: "Copywriting", to: "/expertise/copywriting", short: "Sales and ad copy" },
    { label: "eBook Publishing", to: "/services/ebook-publishing", short: "Formatting, covers and launch" },
    { label: "SEO", to: "/expertise/seo", short: "Get the writing found" },
  ],
  motion: [
    { label: "3D Rendering & Visualisation", to: "/expertise/3d-rendering-visualization", short: "Still renders and walkthroughs" },
    { label: "Social Media", to: "/services/social-media", short: "Put the videos to work" },
    { label: "Paid Advertising", to: "/services/ad-marketing", short: "Video ads that run" },
  ],
};

export function creativeRelated(slug: string) {
  const fam = CREATIVE_FAMILY_OF[slug];
  if (!fam) return [];
  return [...CREATIVE_LINKS[fam].filter((l) => l.slug !== slug), ...NEIGHBOURS[fam]].slice(0, 4);
}

/** Small heading shown on hub pages above links to the family's specialist pages. */
export function creativeChildren(slug: string) {
  const fam = CREATIVE_FAMILY_OF[slug];
  if (!fam) return []; // every other service and expertise page
  return CREATIVE_LINKS[fam][0].slug === slug ? CREATIVE_LINKS[fam].slice(1) : [];
}

const QUOTE_FAQ = (what: string) => ({
  q: "How much does it cost?",
  a: `Every ${what} project is quoted individually after a free call, because scope varies so much. You get a written scope and a fixed quote before any work starts; nothing is billed without your approval.`,
});

export const CREATIVE_EXPERTISE: ServiceItem[] = [
  /* ------------------------------ Games ------------------------------ */
  {
    slug: "game-design-development",
    name: "Game Design & Development",
    short: "Game design and development for mobile, PC and the web: 2D and 3D games, multiplayer features, game UI and assets, educational games and gamification.",
    icon: "🎮", gradient: "from-violet-500 to-fuchsia-600",
    hero: {
      headline: "Game Design & Development, from First Idea to a Game People Can Play.",
      sub: "Game concepts, mechanics, levels, characters, UI and 2D/3D assets, built into playable games for Android, iOS, PC and web browsers, with online multiplayer, accounts, leaderboards and progression when your game needs them.",
    },
    pains: [
      { icon: "❌", title: "A game idea that never leaves the notebook", body: "Without a clear core loop and a prototype, it's hard to know whether the idea is fun, or to show anyone." },
      { icon: "❌", title: "Scope that grows until nothing ships", body: "Features pile up, the budget runs out, and the game is never finished." },
      { icon: "❌", title: "Multiplayer that feels broken", body: "Lag, failed matchmaking and lost progress drive players away faster than any other bug." },
      { icon: "❌", title: "Art, code and design that don't fit together", body: "Separate freelancers for art, UI and code means mismatched style and constant hand-offs." },
    ],
    criteria: [
      { title: "Fun proven early", body: "A playable prototype of the core loop before full production." },
      { title: "Scope you can finish", body: "A design document that separates launch features from later updates." },
      { title: "One consistent look", body: "UI, characters, environments and assets designed as one style." },
      { title: "Built for the right platform", body: "Controls, performance and store requirements planned for where players actually are." },
    ],
    process: [
      { phase: "Phase 1", title: "Concept & design", bullets: ["Game concept, audience and platform", "Core mechanics and gameplay loop", "Game design document and scope", "Art direction and UI style"] },
      { phase: "Phase 2", title: "Prototype & production", bullets: ["Playable prototype to test the fun", "Levels, characters, environments and assets", "Accounts, progression, leaderboards or multiplayer if needed", "Regular playable builds for your feedback"] },
      { phase: "Phase 3", title: "Test & launch", bullets: ["Play-testing and balancing", "Performance and device testing", "Store listings and release builds", "Updates and support after launch"] },
    ],
    results: [],
    forYou: [
      "You have a game idea and want a playable prototype to test or pitch",
      "You need a mobile, PC or browser game built end to end",
      "You want multiplayer, leaderboards or player accounts added to a game",
      "You're a school, brand or business that wants an educational game or gamification",
    ],
    tools: ["Android", "iOS", "Windows & macOS", "Web browsers (HTML5)", "Game design document", "Playable prototypes", "2D & 3D assets", "Multiplayer backend"],
    faqs: [
      { q: "Which kinds of games do you make?", a: "2D and 3D games across genres: casual and hyper-casual, puzzle, action, adventure, role-playing, strategy, simulation, sports, racing and educational games, for single players or online multiplayer, on mobile, PC and the web." },
      { q: "Can you build multiplayer games?", a: "Yes. Multiplayer work covers game design for multiple players, real-time online play, matchmaking, lobbies, player accounts and profiles, progression, leaderboards and the server or backend that runs them. We agree the number of players, regions and how the game is hosted before we quote, because those decide the architecture and running costs." },
      { q: "Do you release games on consoles?", a: "Console releases need a developer account with the platform holder (Sony, Microsoft or Nintendo), their approval and their certification process. We'll tell you what that involves for your game; we don't promise console certification, which only the platform holder can grant." },
      { q: "Which game engine do you use?", a: "We choose the engine and tools per project, based on the platforms, art style, multiplayer needs and who will maintain the game afterwards, and explain the choice in the proposal." },
      { q: "Who owns the game?", a: "Ownership of the code, art and accounts is written into the quote before work starts. Our recommendation is that store accounts and source code sit in your name." },
      QUOTE_FAQ("game"),
    ],
  },
  {
    slug: "mobile-game-development",
    name: "Mobile Game Development",
    short: "Android and iOS games: casual, hyper-casual, puzzle, educational and multiplayer mobile games, from prototype to store release.",
    icon: "📱", gradient: "from-violet-500 to-indigo-600",
    hero: {
      headline: "Mobile Game Development for Android and iOS.",
      sub: "Casual, hyper-casual, puzzle, educational and multiplayer mobile games designed for touch controls and short sessions, tested on real phones and prepared for Google Play and the App Store.",
    },
    pains: [
      { icon: "❌", title: "Controls designed for a mouse", body: "Games ported from PC often feel clumsy with thumbs on a small screen." },
      { icon: "❌", title: "Slow, hot, battery-hungry builds", body: "Players delete games that lag or drain their phone, especially on mid-range Android devices." },
      { icon: "❌", title: "Store rejections", body: "Missing privacy details, wrong screenshots or crashes on review delay the launch." },
      { icon: "❌", title: "Players who leave after day one", body: "Without onboarding, progression and reasons to return, installs don't turn into players." },
    ],
    criteria: [
      { title: "Touch-first design", body: "Controls, UI and session length built for phones." },
      { title: "Runs on real devices", body: "Tested on the kinds of phones your players own, not only flagships." },
      { title: "Store-ready", body: "Listings, privacy details and builds prepared for Google Play and the App Store." },
      { title: "Reasons to come back", body: "Progression, rewards and, where it fits, leaderboards or multiplayer." },
    ],
    process: [
      { phase: "Phase 1", title: "Design", bullets: ["Concept, audience and monetisation model", "Core loop and controls", "Screens, UI and art style"] },
      { phase: "Phase 2", title: "Build", bullets: ["Playable prototype on your phone", "Levels, progression and assets", "Accounts, leaderboards or multiplayer if needed"] },
      { phase: "Phase 3", title: "Release", bullets: ["Device testing and performance tuning", "Store listing, screenshots and privacy details", "Submission support and post-launch updates"] },
    ],
    results: [],
    forYou: [
      "You want a casual or puzzle game for Android and iOS",
      "You need an educational or branded mobile game",
      "You have a mobile game that needs multiplayer, leaderboards or better performance",
      "You want a prototype on your phone before committing to full production",
    ],
    tools: ["Android", "iOS", "Google Play", "App Store", "Touch controls", "Leaderboards", "In-app purchases (where used)", "Playable prototypes"],
    faqs: [
      { q: "Android, iOS or both?", a: "Usually both from one codebase, so the game launches on Google Play and the App Store together. If most of your players are on one platform (in Nigeria, for example, Android has the larger share), we can start there." },
      { q: "Can my game make money?", a: "Common models are paid games, in-app purchases and ads. We'll design the model into the game from the start, but we can't promise revenue: that depends on the game and how it's marketed." },
      { q: "Do you publish the game for me?", a: "The game is published under your developer accounts with Google and Apple. We prepare the builds, listings and screenshots and help you through submission." },
      QUOTE_FAQ("mobile game"),
    ],
  },

  /* ------------------------------ Spaces ------------------------------ */
  {
    slug: "architecture-interior-3d-design",
    name: "Architecture, Interior & 3D Design",
    short: "Physical spaces designed and visualised: architectural concepts, interior design for homes and businesses, space planning and photorealistic 3D renders.",
    icon: "🏛️", gradient: "from-amber-500 to-rose-500",
    hero: {
      headline: "Architectural Design, Interior Design and 3D Visualisation for Real Spaces.",
      sub: "Concept designs for homes and commercial buildings, interior design and space planning for homes, offices, shops, restaurants and hotels, and 3D models, renders and walkthroughs that show the space before anything is built.",
    },
    pains: [
      { icon: "❌", title: "Hard to picture the finished space", body: "2D plans and mood boards leave clients, partners and buyers guessing what they're paying for." },
      { icon: "❌", title: "Expensive changes on site", body: "Layouts that don't work are usually discovered after walls, wiring and furniture are in." },
      { icon: "❌", title: "Rooms that look good but don't work", body: "Poor circulation, storage and lighting make a space uncomfortable to use every day." },
      { icon: "❌", title: "Weak presentation for investors and buyers", body: "Off-plan projects and pitches lose people without clear, realistic visuals." },
    ],
    criteria: [
      { title: "Function first", body: "Layouts planned around how people actually move, work and live in the space." },
      { title: "See it before you build it", body: "3D models and renders for decisions on layout, materials and lighting." },
      { title: "Clear documentation", body: "Plans, material and finish schedules your builder or fit-out team can follow." },
      { title: "Honest about approvals", body: "We tell you up front which drawings need a registered architect or engineer." },
    ],
    process: [
      { phase: "Phase 1", title: "Brief & concept", bullets: ["Site, rooms, budget and how the space will be used", "Measurements, photos or existing plans", "Concept options and mood boards"] },
      { phase: "Phase 2", title: "Design & visualise", bullets: ["Layouts and space planning", "Materials, finishes, furniture and lighting", "3D model, renders or walkthrough"] },
      { phase: "Phase 3", title: "Document & hand over", bullets: ["Revised design after your feedback", "Plans and schedules for your builder or fit-out team", "Presentation files for clients, buyers or investors"] },
    ],
    results: [],
    forYou: [
      "You're planning a house, extension or commercial building and need concept designs",
      "You're fitting out a home, office, shop, restaurant or hotel",
      "You're a developer or agent who needs renders to sell off-plan",
      "You're an architect or designer who needs 3D visualisation support",
    ],
    tools: ["Concept designs", "Floor plans & layouts", "Space planning", "Mood boards", "Material & finish schedules", "3D models", "Photorealistic renders", "Walkthrough videos"],
    faqs: [
      { q: "Are you registered architects?", a: "We provide architectural concept design, planning layouts, interior design and visualisation. Drawings submitted for building approval must be prepared or sealed by a registered architect or engineer where the law requires it (for example ARCON registration in Nigeria, the Architects Registration Board in the UK, or a state licence in the US). We tell you which parts of your project need that and work alongside your registered professional." },
      { q: "Do you work on residential and commercial projects?", a: "Yes: houses and apartments, and commercial spaces such as offices, shops, restaurants, hotels and showrooms." },
      { q: "Can you work from my existing plans or photos?", a: "Yes. Existing drawings, measurements, photos or a sketch are enough to start; we'll tell you if anything else is needed for accurate visuals." },
      { q: "Do I need to be in Lagos?", a: "No. We meet clients in person across Lagos, and work remotely from plans, photos and video calls for projects elsewhere." },
      QUOTE_FAQ("design"),
    ],
  },
  {
    slug: "interior-design",
    name: "Interior Design",
    short: "Interior design for homes, offices, shops, restaurants and hotels: space planning, furniture layouts, materials, lighting, styling and 3D visuals.",
    icon: "🛋️", gradient: "from-rose-500 to-amber-500",
    hero: {
      headline: "Interior Design for Homes and Businesses, Planned and Shown in 3D.",
      sub: "Residential and commercial interior design: space planning, furniture layouts, material and finish selection, lighting concepts and styling, with 3D renders so you can see and change the room before you buy or build anything.",
    },
    pains: [
      { icon: "❌", title: "Furniture that doesn't fit", body: "Pieces bought before planning block walkways or leave the room feeling empty." },
      { icon: "❌", title: "A style that never comes together", body: "Colours, materials and finishes chosen one at a time rarely feel like one space." },
      { icon: "❌", title: "Lighting as an afterthought", body: "Dark corners and harsh light make good rooms feel uncomfortable." },
      { icon: "❌", title: "Business spaces that don't serve customers", body: "Shops, restaurants and offices that look nice but slow people down or hide what you sell." },
    ],
    criteria: [
      { title: "Planned around use", body: "Circulation, storage, seating and work areas worked out first." },
      { title: "One coherent concept", body: "Colours, materials and furniture chosen as a set." },
      { title: "Layered lighting", body: "Ambient, task and accent light planned with the layout." },
      { title: "Visualised before you spend", body: "3D renders to approve the look and change it cheaply." },
    ],
    process: [
      { phase: "Phase 1", title: "Brief", bullets: ["How you use the space and who uses it", "Measurements, photos and existing plans", "Style references and budget range"] },
      { phase: "Phase 2", title: "Design", bullets: ["Space plan and furniture layout", "Materials, finishes, colours and lighting", "3D renders of key views"] },
      { phase: "Phase 3", title: "Deliver", bullets: ["Revisions after your feedback", "Layout drawings and a shopping or specification list", "Styling guidance for the finished room"] },
    ],
    results: [],
    forYou: [
      "You're furnishing or renovating a home or apartment",
      "You're fitting out an office, shop, salon, restaurant or hotel",
      "You want to see the design in 3D before you buy furniture or start work",
      "You're in Lagos and want someone who can visit, or elsewhere and happy to work remotely",
    ],
    tools: ["Space plans", "Furniture layouts", "Mood boards", "Material & finish selection", "Lighting concepts", "3D interior renders", "Specification lists"],
    faqs: [
      { q: "Residential or commercial?", a: "Both: living rooms, bedrooms, kitchens and full homes, and offices, retail shops, salons, restaurants, cafés and hotel spaces." },
      { q: "Can you design my room remotely?", a: "Yes. With measurements, photos and a short video call we can plan the layout and produce 3D renders. In Lagos we can also visit." },
      { q: "Do you supply furniture or do the building work?", a: "Our work is the design, the visuals and the documentation your contractor or suppliers need. We can recommend what to buy and review the result, but we don't sell furniture." },
      QUOTE_FAQ("interior design"),
    ],
  },
  {
    slug: "3d-rendering-visualization",
    name: "3D Rendering & Visualisation",
    short: "3D modelling and rendering: architectural exteriors, interiors, products and environments, as still renders, presentations and walkthroughs.",
    icon: "🧊", gradient: "from-sky-500 to-violet-600",
    hero: {
      headline: "3D Rendering and Visualisation That Shows It Before It Exists.",
      sub: "3D models, photorealistic renders and walkthroughs of buildings, interiors, products and environments, for design decisions, planning presentations, property marketing and product launches.",
    },
    pains: [
      { icon: "❌", title: "Buyers can't picture off-plan projects", body: "Plans and sketches don't sell homes or win investors the way realistic images do." },
      { icon: "❌", title: "Product launches without product photos", body: "Prototypes aren't ready, but the website and adverts need images now." },
      { icon: "❌", title: "Design decisions made blind", body: "Choosing materials and layouts from flat drawings leads to expensive changes later." },
      { icon: "❌", title: "Renders that look fake", body: "Bad lighting, scale and materials undermine trust in the whole project." },
    ],
    criteria: [
      { title: "Accurate model", body: "Built from your drawings, dimensions or product files." },
      { title: "Believable light and materials", body: "Realistic lighting, textures and scale, as far as the inputs allow." },
      { title: "Made for its use", body: "Resolutions and formats for print, web, social and presentations." },
      { title: "Easy to change", body: "The model is kept, so new views and options are quick to add." },
    ],
    process: [
      { phase: "Phase 1", title: "Inputs", bullets: ["Plans, CAD files, sketches or product details", "Views, style and references", "Formats and where the images will be used"] },
      { phase: "Phase 2", title: "Model & draft", bullets: ["3D model", "Draft views for camera and composition approval", "Materials and lighting"] },
      { phase: "Phase 3", title: "Final", bullets: ["Final renders or walkthrough", "Revisions within the agreed scope", "Files sized for each use"] },
    ],
    results: [],
    forYou: [
      "You're a developer, estate agent or builder selling or presenting a project",
      "You're an architect or interior designer who needs visualisation support",
      "You need product images or 3D views before the product exists",
      "You need 3D environments or assets for games, presentations or marketing",
    ],
    tools: ["3D modelling", "Exterior renders", "Interior renders", "Product visualisation", "Walkthrough videos", "Print & web formats", "Presentation boards"],
    faqs: [
      { q: "What do you need to start?", a: "Floor plans or CAD files, elevations or sketches with dimensions, and references for the style and materials. For products: dimensions, photos or CAD and the finishes." },
      { q: "How realistic will it be?", a: "We aim for photorealistic renders where the inputs allow; accuracy depends on how complete the drawings, dimensions and material choices are. You approve draft views before final rendering." },
      { q: "Can I get a 3D rendering of my house?", a: "Yes. From your house plans, or measurements and photos of an existing house, we can model it and render the exterior, interiors or proposed changes." },
      QUOTE_FAQ("3D rendering"),
    ],
  },

  /* ------------------------------ Words ------------------------------ */
  {
    slug: "writing-translation",
    name: "Writing, Editing & Translation",
    short: "Professional writing, editing, proofreading and translation: website and SEO content, business documents, proposals, company profiles, technical writing, eBooks and multilingual content.",
    icon: "✍️", gradient: "from-emerald-500 to-sky-600",
    hero: {
      headline: "Professional Writing, Editing and Translation for Businesses.",
      sub: "Website and SEO content, blogs and articles, business proposals and company profiles, product descriptions, emails and social posts, technical documentation, eBooks and course content, plus proofreading, editing and translation in English, French, Spanish and German.",
    },
    pains: [
      { icon: "❌", title: "Writing that keeps getting pushed back", body: "The website copy, proposal or profile sits half-finished because nobody has time." },
      { icon: "❌", title: "Mistakes that cost trust", body: "Typos and unclear sentences in a proposal or on a website make a business look careless." },
      { icon: "❌", title: "Content nobody finds", body: "Articles written without search intent don't bring visitors from Google." },
      { icon: "❌", title: "Translations that read like machines", body: "Literal translations confuse customers and can change what you meant." },
    ],
    criteria: [
      { title: "Written for the reader", body: "Clear, specific and in a tone that fits your audience." },
      { title: "Accurate", body: "Facts, names and figures checked against what you give us; nothing invented." },
      { title: "Findable", body: "Web content planned around what people actually search for." },
      { title: "Human-reviewed", body: "Machine tools may help with drafts; a person checks everything you publish." },
    ],
    process: [
      { phase: "Phase 1", title: "Brief", bullets: ["Audience, purpose, tone and length", "Source material, facts and examples", "Keywords for web content"] },
      { phase: "Phase 2", title: "Write or translate", bullets: ["Outline for longer pieces", "Draft for your review", "Proofreading and consistency checks"] },
      { phase: "Phase 3", title: "Revise & deliver", bullets: ["Revisions within the agreed scope", "Final files in the format you need", "Publishing on your website if wanted"] },
    ],
    results: [],
    forYou: [
      "You need website pages, blog posts or SEO articles written",
      "You need a business proposal, company profile or business description",
      "You have documents to proofread, edit or translate",
      "You need technical documentation, course content or an eBook written or edited",
    ],
    tools: ["English", "French", "Spanish", "German", "Microsoft Word", "Google Docs", "WordPress", "SEO briefs"],
    faqs: [
      { q: "What kinds of writing do you do?", a: "Website content, blogs and articles, SEO content, business writing (proposals, company profiles, business descriptions), product descriptions and ecommerce copy, marketing and advertising copy, emails and email campaigns, social media captions, technical and documentation writing, research-based writing, eBooks, educational and course content, and scripts." },
      { q: "Do you use AI to write?", a: "We may use AI tools to research or draft, but every piece is written to your brief and checked, edited and fact-checked by a person before delivery. Tell us if you prefer no AI assistance at all." },
      { q: "Which languages do you translate?", a: "English, French, Spanish and German. Ask about other languages: we'll tell you honestly whether we can deliver professional quality." },
      { q: "Do you provide certified translations?", a: "No. We provide professional translation for business, marketing, web and technical content. Documents for courts, embassies or immigration often need a certified or sworn translator, and we'll tell you when that applies." },
      QUOTE_FAQ("writing or translation"),
    ],
  },
  {
    slug: "content-writing",
    name: "Website & SEO Content Writing",
    short: "Website content, SEO articles, blog posts and product descriptions written around what your customers search for.",
    icon: "📝", gradient: "from-emerald-500 to-teal-600",
    hero: {
      headline: "Website Content Writing and SEO Content That Gets Read and Found.",
      sub: "Home, service and about pages, blog posts and articles, SEO content and product descriptions, researched around real searches and written in your voice, with headings, links and meta descriptions ready to publish.",
    },
    pains: [
      { icon: "❌", title: "Pages that say little", body: "Generic copy that could belong to any business gives visitors no reason to choose you." },
      { icon: "❌", title: "Blogs that bring no traffic", body: "Posts written without search research rarely appear on Google." },
      { icon: "❌", title: "Inconsistent voice", body: "Different writers and tools leave the site sounding like several companies." },
      { icon: "❌", title: "Thin product pages", body: "Short or copied descriptions don't answer buyers' questions or rank." },
    ],
    criteria: [
      { title: "Search intent first", body: "Each page or article targets a real search and answers it." },
      { title: "Specific to you", body: "Your services, prices, places and proof, not filler." },
      { title: "Ready to publish", body: "Headings, internal links, meta title and description included." },
      { title: "Original", body: "Written for you; never copied from competitors." },
    ],
    process: [
      { phase: "Phase 1", title: "Research", bullets: ["Your offer, customers and competitors", "Keyword and question research", "Content plan and outlines"] },
      { phase: "Phase 2", title: "Write", bullets: ["Drafts in your tone", "Headings, links and meta descriptions", "Proofread and fact-checked"] },
      { phase: "Phase 3", title: "Publish & review", bullets: ["Revisions after your feedback", "Publishing on your CMS if wanted", "Check what ranks and update"] },
    ],
    results: [],
    forYou: [
      "You're launching or redesigning a website and need the words",
      "You want a blog or articles that bring visitors from Google",
      "You run an online store with weak or copied product descriptions",
      "You need regular content but have no time to write it",
    ],
    tools: ["Keyword research", "Content briefs", "WordPress", "Shopify", "Google Docs", "Meta titles & descriptions"],
    faqs: [
      { q: "Content writing or copywriting?", a: "Content writing explains and informs (service pages, guides, articles) and is usually built around search. Copywriting persuades (headlines, adverts, sales pages, emails). We do both; see our copywriting page for sales copy." },
      { q: "Will the content rank on Google?", a: "Nobody can guarantee rankings. We research what people search for and write pages that answer it well, which gives them the best chance; we can also check what ranks afterwards and update." },
      QUOTE_FAQ("content writing"),
    ],
  },
  {
    slug: "proofreading-editing",
    name: "Proofreading & Editing",
    short: "Proofreading, copy editing, rewriting and document editing for clarity, correctness, tone and structure.",
    icon: "🔎", gradient: "from-teal-500 to-emerald-600",
    hero: {
      headline: "Proofreading and Editing Services for Clear, Correct Writing.",
      sub: "Grammar and spelling correction, proofreading, copy editing, rewriting, tone and style editing and structural editing for business documents, proposals, websites, reports, eBooks and translated content, with every change tracked.",
    },
    pains: [
      { icon: "❌", title: "Errors in important documents", body: "A typo in a proposal, CV or contract undermines the work behind it." },
      { icon: "❌", title: "Writing that's hard to follow", body: "Long sentences and unclear structure lose readers halfway." },
      { icon: "❌", title: "Inconsistent style", body: "Mixed spelling, terms and formatting across a document or website." },
      { icon: "❌", title: "Grammar tools that miss the point", body: "Automatic checkers catch typos but not unclear meaning or the wrong tone." },
    ],
    criteria: [
      { title: "Tracked changes", body: "Every correction visible, so you accept or reject it." },
      { title: "Your voice kept", body: "We fix and clarify; we don't rewrite unless you ask." },
      { title: "Consistent", body: "Spelling (UK or US), terms and formatting applied throughout." },
      { title: "Questions, not guesses", body: "Anything ambiguous is queried in a comment." },
    ],
    process: [
      { phase: "Phase 1", title: "Agree the level", bullets: ["Proofread, copy edit or structural edit", "Spelling standard and style guide", "Audience and purpose"] },
      { phase: "Phase 2", title: "Edit", bullets: ["Corrections with tracked changes", "Comments on unclear passages", "Consistency checks"] },
      { phase: "Phase 3", title: "Return", bullets: ["Clean and tracked versions", "Answers to your questions", "Final check after your changes if agreed"] },
    ],
    results: [],
    forYou: [
      "You have a proposal, report, profile or website that must be error-free",
      "You've written an eBook or course and need it edited",
      "English is your second language and you want a native-level check",
      "You have translated content that needs proofreading",
    ],
    tools: ["Tracked changes", "Microsoft Word", "Google Docs", "UK & US English", "Style guides", "French, Spanish & German proofreading"],
    faqs: [
      { q: "What's the difference between proofreading and editing?", a: "Proofreading fixes surface errors: spelling, grammar, punctuation and consistency. Copy editing also improves clarity, flow and word choice. Structural editing looks at organisation and argument. We'll recommend the level your document needs." },
      { q: "Can't ChatGPT proofread for free?", a: "AI tools catch many typos, but they can change meaning, miss context and introduce errors with confidence. We check meaning, facts and tone as a person would, and show every change." },
      QUOTE_FAQ("proofreading or editing"),
    ],
  },
  {
    slug: "translation-localization",
    name: "Translation & Localisation",
    short: "Document, website, marketing and technical translation and localisation between English, French, Spanish and German, reviewed by a fluent person.",
    icon: "🌍", gradient: "from-sky-500 to-emerald-500",
    hero: {
      headline: "Translation Services That Read Like They Were Written in Your Customer's Language.",
      sub: "Document, business, website, marketing, technical, article and product description translation, localisation and multilingual content adaptation between English, French, Spanish and German, with proofreading of translated content.",
    },
    pains: [
      { icon: "❌", title: "Machine translations customers notice", body: "Literal phrasing and wrong terms make a business look careless abroad." },
      { icon: "❌", title: "Meaning lost in technical content", body: "Specifications and instructions translated word for word can become wrong or unsafe." },
      { icon: "❌", title: "Marketing that doesn't travel", body: "Jokes, idioms, currencies and examples that don't make sense in another country." },
      { icon: "❌", title: "Multilingual websites half done", body: "Menus translated, but forms, emails and product pages left in one language." },
    ],
    criteria: [
      { title: "Meaning over words", body: "Translated for what you mean, in natural language." },
      { title: "Localised", body: "Currencies, dates, units, examples and tone adapted to the market." },
      { title: "Consistent terms", body: "A glossary for your product and brand names." },
      { title: "Clearly labelled method", body: "Human translation, or machine-assisted translation with human review: you choose and we say which." },
    ],
    process: [
      { phase: "Phase 1", title: "Scope", bullets: ["Language pair, word count and file types", "Audience and market", "Glossary and reference material"] },
      { phase: "Phase 2", title: "Translate", bullets: ["Translation by a fluent translator", "Localisation of examples, formats and tone", "Proofread against the source"] },
      { phase: "Phase 3", title: "Deliver", bullets: ["Files in the original format where possible", "Website translation set up on your site if wanted", "Answers to any queries"] },
    ],
    results: [],
    forYou: [
      "You're selling to customers in France, Germany, Spain, Latin America or French-speaking Africa",
      "You need business documents, contracts or reports translated (not certified)",
      "You want your website or online store in more than one language",
      "You have machine-translated content that needs a professional review",
    ],
    tools: ["English", "French", "Spanish", "German", "Website localisation", "Glossaries", "Word, PDF & web files"],
    faqs: [
      { q: "Human or machine translation?", a: "Both are available and we always say which you're getting. Professional human translation is done by a fluent translator and proofread. Machine-assisted translation is a faster, lower-cost option where software drafts and a fluent person reviews and corrects it. For legal, medical, safety or high-visibility marketing text we recommend human translation." },
      { q: "Which languages?", a: "English, French, Spanish and German, in any direction between them. For other languages, ask and we'll tell you honestly whether we can deliver professional quality." },
      { q: "Do you provide certified or sworn translations?", a: "No. Courts, embassies and immigration offices often require a certified or sworn translator; we'll tell you if your document needs one." },
      { q: "Can you translate my website?", a: "Yes: pages, menus, forms, emails and product content, with language switching and search-friendly multilingual pages set up on your site if you want us to." },
      QUOTE_FAQ("translation"),
    ],
  },

  /* ------------------------------ Motion ------------------------------ */
  {
    slug: "video-animation",
    name: "Video & Animation",
    short: "2D and 3D animation, motion graphics, logo animation, explainer videos, product and architectural animation, and animated ads for social media and websites.",
    icon: "🎬", gradient: "from-fuchsia-500 to-orange-500",
    hero: {
      headline: "Video and Animation Services: 2D, 3D and Motion Graphics That Explain and Sell.",
      sub: "2D and 3D animation, character animation, motion graphics and logo animation, animated explainer videos, product and architectural animation, whiteboard animation and short animated ads, scripted, designed and animated for websites, social media, presentations and ads.",
    },
    pains: [
      { icon: "❌", title: "An offer that's hard to explain", body: "Services, apps and products that need a long conversation lose people who only have a minute." },
      { icon: "❌", title: "Static posts that get scrolled past", body: "Feeds and ads reward motion; flat images get less attention." },
      { icon: "❌", title: "A product that doesn't exist yet", body: "No footage to show investors, buyers or a crowdfunding page." },
      { icon: "❌", title: "Videos that look off-brand", body: "Templates and mixed freelancers give a look that doesn't match the rest of your brand." },
    ],
    criteria: [
      { title: "Story first", body: "A script and storyboard you approve before any animation starts." },
      { title: "On-brand", body: "Your colours, type, logo and tone in every frame." },
      { title: "Made for where it plays", body: "Lengths, aspect ratios and captions for websites, reels, stories, ads and presentations." },
      { title: "Clear sign-off points", body: "Script, storyboard, style frames and animation approved in stages, so changes stay cheap." },
    ],
    process: [
      { phase: "Phase 1", title: "Script & storyboard", bullets: ["Goal, audience and where the video will play", "Script and voice-over direction", "Storyboard and style frames"] },
      { phase: "Phase 2", title: "Design & animate", bullets: ["Characters, scenes, models or graphics", "2D or 3D animation", "Voice-over, music and sound effects as agreed"] },
      { phase: "Phase 3", title: "Deliver", bullets: ["Revisions within the agreed rounds", "Exports for each platform and aspect ratio", "Captions and thumbnails if wanted"] },
    ],
    results: [],
    forYou: [
      "You need an explainer video for your website, app or pitch",
      "You want animated ads, reels or logo animations for social media",
      "You need 3D product or architectural animation before anything is built",
      "You're a school, NGO or brand that wants educational or character animation",
    ],
    tools: ["2D animation", "3D animation", "Motion graphics", "Character animation", "Storyboards", "Voice-over & sound (as agreed)", "MP4 & social formats", "Lottie for web & apps"],
    faqs: [
      { q: "What kinds of animation do you make?", a: "2D animation (character, cartoon and whiteboard), 3D animation (product, character, architectural and environments), motion graphics and logo animation, animated explainer videos, animated ads and social clips, and web/app animation such as Lottie files." },
      { q: "Do you write the script?", a: "Yes, if you want us to. Most projects start with a script and storyboard that you approve before any animation begins; you can also supply your own script." },
      { q: "Can you add voice-over and music?", a: "Yes. Voice-over, music and sound effects are agreed per project, including the language and whether licensed music or a recorded voice is needed." },
      { q: "Do you also shoot live-action video?", a: "Our focus is animation and motion design. Tell us what you need and we'll say honestly whether it's something we deliver." },
      QUOTE_FAQ("animation"),
    ],
  },
  {
    slug: "2d-animation",
    name: "2D Animation",
    short: "2D animation services: character and cartoon animation, whiteboard animation, animated explainers and educational animation.",
    icon: "✏️", gradient: "from-orange-500 to-fuchsia-500",
    hero: {
      headline: "2D Animation Services: Characters, Cartoons and Whiteboard Videos.",
      sub: "Character and cartoon animation, 2D explainer and educational animation, whiteboard animation and animated social clips, designed in your brand style from script and storyboard to final export.",
    },
    pains: [
      { icon: "❌", title: "Ideas that need a story", body: "Some messages land better with characters and scenes than with text or slides." },
      { icon: "❌", title: "Generic template characters", body: "Off-the-shelf characters look like everyone else's videos." },
      { icon: "❌", title: "Lessons that don't stick", body: "Learners switch off when educational content is just talking and text." },
      { icon: "❌", title: "Inconsistent style across videos", body: "Each video looks different, so the series never feels like one brand." },
    ],
    criteria: [
      { title: "Characters designed for you", body: "Original characters and scenes in a style that fits your audience." },
      { title: "Clear storytelling", body: "Script and storyboard shaped around one message per video." },
      { title: "Reusable assets", body: "Characters and backgrounds kept for future episodes and posts." },
      { title: "Right length and format", body: "Exports for website, social and presentation use." },
    ],
    process: [
      { phase: "Phase 1", title: "Story", bullets: ["Script and voice-over direction", "Character and style design", "Storyboard"] },
      { phase: "Phase 2", title: "Animate", bullets: ["Backgrounds and scenes", "Character animation", "Sound and voice as agreed"] },
      { phase: "Phase 3", title: "Deliver", bullets: ["Revisions", "Exports per platform", "Source characters kept for later videos"] },
    ],
    results: [],
    forYou: [
      "You want a character-led explainer or brand story",
      "You need educational or training animation",
      "You want a whiteboard-style video",
      "You want a recurring animated series for social media",
    ],
    tools: ["Character design", "Cartoon animation", "Whiteboard animation", "Storyboards", "Social formats", "Lottie for web & apps"],
    faqs: [
      { q: "2D or 3D animation?", a: "2D is usually quicker to produce and suits characters, explainers and illustrated styles. 3D suits products, spaces and realistic objects. We'll recommend the one that fits your message and budget." },
      { q: "Can the characters be reused?", a: "Yes. Characters and backgrounds are kept so later videos and posts stay consistent; ownership is written into the quote." },
      QUOTE_FAQ("2D animation"),
    ],
  },
  {
    slug: "3d-animation",
    name: "3D Animation",
    short: "3D animation services: product animation, 3D character animation, architectural and interior animation, and 3D environments.",
    icon: "🧊", gradient: "from-sky-500 to-fuchsia-500",
    hero: {
      headline: "3D Animation Services for Products, Characters and Spaces.",
      sub: "3D product animation, 3D character animation, architectural and interior walkthrough animation, and animated 3D environments, for launches, presentations, websites, ads and games.",
    },
    pains: [
      { icon: "❌", title: "Products that can't be filmed yet", body: "Prototypes aren't ready, or the inside of the product is what matters." },
      { icon: "❌", title: "Off-plan projects that need to sell", body: "Buyers and investors want to move through the space, not read a plan." },
      { icon: "❌", title: "Features hidden inside the product", body: "Exploded views and cut-aways explain what photos can't." },
      { icon: "❌", title: "3D that looks cheap", body: "Poor lighting, materials and motion undermine a premium product." },
    ],
    criteria: [
      { title: "Accurate models", body: "Built from your CAD files, drawings, dimensions or product photos." },
      { title: "Believable light and motion", body: "Realistic materials, lighting and camera movement as far as inputs allow." },
      { title: "Explains, not just shows", body: "Exploded views, cut-aways and callouts where they help." },
      { title: "Reusable model", body: "The 3D model is kept for stills, new angles and future videos." },
    ],
    process: [
      { phase: "Phase 1", title: "Inputs & storyboard", bullets: ["CAD, drawings or product details", "Shot list and storyboard", "Style and lighting references"] },
      { phase: "Phase 2", title: "Model & animate", bullets: ["3D model and materials", "Animation and camera moves", "Draft renders for approval"] },
      { phase: "Phase 3", title: "Render & deliver", bullets: ["Final render", "Sound and captions as agreed", "Exports and stills"] },
    ],
    results: [],
    forYou: [
      "You're launching a product and need a 3D animation for the site or ads",
      "You're selling a building or interior before it's finished",
      "You need 3D characters for a brand, game or series",
      "You need 3D environments for a game, presentation or event screen",
    ],
    tools: ["3D modelling", "Product animation", "Character animation", "Architectural walkthroughs", "Exploded views", "4K & social exports"],
    faqs: [
      { q: "What do you need to start a 3D product animation?", a: "CAD files if you have them; otherwise dimensions, photos from several angles and the materials and finishes, plus what the video needs to show." },
      { q: "Can you animate my building or interior?", a: "Yes: from plans or drawings we build the model and animate a walkthrough or fly-through, and can deliver stills from the same model." },
      QUOTE_FAQ("3D animation"),
    ],
  },
  {
    slug: "motion-graphics",
    name: "Motion Graphics & Logo Animation",
    short: "Motion graphics design: logo animation, animated social posts and ads, title and lower-third animation, data animation and UI/Lottie animation.",
    icon: "✨", gradient: "from-fuchsia-500 to-violet-600",
    hero: {
      headline: "Motion Graphics Design and Logo Animation for Brands.",
      sub: "Logo animation and intros, animated social posts, reels and ads, kinetic typography, animated charts and data, titles and lower thirds, and lightweight UI and Lottie animation for websites and apps, all in your brand style.",
    },
    pains: [
      { icon: "❌", title: "A logo that just sits there", body: "Video intros, reels and presentations open with a static image." },
      { icon: "❌", title: "Social posts that don't stop the scroll", body: "Flat graphics get less attention than motion." },
      { icon: "❌", title: "Numbers that don't land", body: "Charts and statistics are hard to follow on a slide or in a feed." },
      { icon: "❌", title: "Heavy video files on the website", body: "Large videos slow pages down where a light animation would do." },
    ],
    criteria: [
      { title: "Brand-true", body: "Your colours, type and logo rules respected." },
      { title: "Short and purposeful", body: "Motion that carries a message, not decoration." },
      { title: "Every format", body: "Square, vertical and widescreen exports; transparent versions where needed." },
      { title: "Light for the web", body: "Lottie or optimised files for websites and apps." },
    ],
    process: [
      { phase: "Phase 1", title: "Concept", bullets: ["What the motion should say", "Style frames", "Formats and lengths"] },
      { phase: "Phase 2", title: "Animate", bullets: ["Motion design", "Sound as agreed", "Draft for review"] },
      { phase: "Phase 3", title: "Deliver", bullets: ["Revisions", "Exports per format", "Lottie or transparent files if needed"] },
    ],
    results: [],
    forYou: [
      "You want an animated logo or intro for videos and presentations",
      "You need animated posts, reels or ads",
      "You have data or a process to explain visually",
      "You want light animations for your website or app",
    ],
    tools: ["Logo animation", "Kinetic typography", "Animated social posts", "Data animation", "Lottie (web & app)", "Transparent exports"],
    faqs: [
      { q: "What's the difference between motion graphics and animation?", a: "Motion graphics animate graphic design (logos, text, shapes, charts and UI) rather than characters or stories. They're ideal for brand intros, social posts, ads and explaining data." },
      { q: "Can I use the animation on my website?", a: "Yes. We can export light Lottie files or optimised video for websites and apps, so pages stay fast." },
      QUOTE_FAQ("motion graphics"),
    ],
  },
  {
    slug: "explainer-videos",
    name: "Explainer Videos",
    short: "Animated explainer videos for products, services, apps and pitches: script, storyboard, voice-over and 2D or 3D animation.",
    icon: "▶️", gradient: "from-violet-500 to-orange-500",
    hero: {
      headline: "Animated Explainer Videos That Make Your Offer Easy to Understand.",
      sub: "Short animated explainer videos for websites, apps, products, services, fundraising pitches and training: script, storyboard, voice-over and 2D or 3D animation built around one clear message.",
    },
    pains: [
      { icon: "❌", title: "Visitors don't get it quickly", body: "If the homepage needs a long read, many visitors leave before they understand the offer." },
      { icon: "❌", title: "The same questions on every sales call", body: "Prospects ask what it is and how it works before they ask about price." },
      { icon: "❌", title: "Pitches that run long", body: "Investors and partners need the idea in a minute or two." },
      { icon: "❌", title: "Onboarding that relies on people", body: "New customers or staff need the same explanation again and again." },
    ],
    criteria: [
      { title: "One clear message", body: "Problem, solution and next step, without trying to say everything." },
      { title: "Written for your audience", body: "Language, examples and tone that fit who's watching." },
      { title: "Approved in stages", body: "Script, storyboard and style frames signed off before animation." },
      { title: "Ready to use everywhere", body: "Versions for your website, social, ads and presentations." },
    ],
    process: [
      { phase: "Phase 1", title: "Script", bullets: ["Audience and the one message", "Script", "Voice-over direction"] },
      { phase: "Phase 2", title: "Storyboard & style", bullets: ["Storyboard", "Style frames", "Voice-over recording as agreed"] },
      { phase: "Phase 3", title: "Animate & deliver", bullets: ["2D or 3D animation", "Music, sound and captions", "Exports and cut-downs"] },
    ],
    results: [],
    forYou: [
      "You're launching a product, app or service that needs explaining",
      "You want a video at the top of your homepage or landing page",
      "You're pitching to investors or partners",
      "You want onboarding or training videos",
    ],
    tools: ["Scriptwriting", "Storyboards", "2D or 3D animation", "Voice-over (as agreed)", "Captions", "Social cut-downs"],
    faqs: [
      { q: "How long should an explainer video be?", a: "Usually short: long enough to state the problem, show the solution and give one next step. We'll recommend a length for where it will play." },
      { q: "Can it be in more than one language?", a: "Yes. We can translate captions between English, French, Spanish and German, and agree voice-overs in other languages per project." },
      QUOTE_FAQ("explainer video"),
    ],
  },
];

/* ------------------------------ Page extras ------------------------------ */

const START: InquiryQuestion = { id: "start", label: "When would you like to start?", options: ["This month", "Next 1–3 months", "Just exploring"] };
const QUOTE_TIMELINE = "Agreed in your quote";

export const CREATIVE_EXTRAS: Record<string, ServiceExtra> = {
  "game-design-development": {
    audience: "For founders, studios, brands, schools and creators with a game idea or a game that needs finishing.",
    deliverables: ["Game concept and design document", "Playable prototype of the core loop", "Levels, characters, environments and 2D/3D assets", "Game UI and UX", "Multiplayer, accounts, progression and leaderboards where needed", "Tested builds for your chosen platforms"],
    timeline: QUOTE_TIMELINE, engagement: "Fixed-scope project, with support after launch if wanted", demo: "workflow",
    workflow: [
      { label: "Concept", detail: "Audience, platform and core idea" },
      { label: "Design", detail: "Mechanics, levels and art style" },
      { label: "Prototype", detail: "Play it on your device" },
      { label: "Production", detail: "Content, assets and features" },
      { label: "Launch", detail: "Testing, balancing and release" },
    ],
    questions: [
      { id: "platform", label: "Which platforms?", options: ["Android", "iOS", "PC", "Web browser", "Console", "Not sure yet"], multi: true },
      { id: "stage", label: "Where is the game now?", options: ["Just an idea", "Design document", "Prototype", "Game in development"] },
      { id: "players", label: "Single player or multiplayer?", options: ["Single player", "Online multiplayer", "Both", "Not sure"] },
      START,
    ],
  },
  "mobile-game-development": {
    audience: "For founders, brands, schools and creators who want a game on Android and iOS.",
    deliverables: ["Game concept and touch-first design", "Playable prototype on your phone", "Levels, progression and assets", "Leaderboards, accounts or multiplayer where needed", "Device testing and performance tuning", "Store listings and release builds"],
    timeline: QUOTE_TIMELINE, engagement: "Fixed-scope project, with updates after launch if wanted", demo: "workflow",
    workflow: [
      { label: "Concept", detail: "Audience and monetisation" },
      { label: "Prototype", detail: "Playable on your phone" },
      { label: "Build", detail: "Levels, progression and assets" },
      { label: "Test", detail: "Real devices and performance" },
      { label: "Release", detail: "Google Play and App Store" },
    ],
    questions: [
      { id: "platform", label: "Which stores?", options: ["Google Play", "App Store", "Both"] },
      { id: "genre", label: "What kind of game?", options: ["Casual / puzzle", "Hyper-casual", "Educational", "Action / adventure", "Multiplayer", "Other"] },
      START,
    ],
  },
  "architecture-interior-3d-design": {
    audience: "For homeowners, developers, businesses, architects and designers planning or presenting a physical space.",
    deliverables: ["Concept design options", "Floor plans, layouts and space planning", "Interior concepts, materials and finishes", "Lighting and furniture concepts", "3D models, renders or walkthrough", "Drawings and schedules for your builder or fit-out team"],
    timeline: QUOTE_TIMELINE, engagement: "Fixed-scope design project", demo: "workflow",
    workflow: [
      { label: "Brief", detail: "Use, budget and site" },
      { label: "Concept", detail: "Options and mood boards" },
      { label: "Design", detail: "Layouts, materials, lighting" },
      { label: "Visualise", detail: "3D model and renders" },
      { label: "Hand over", detail: "Plans and schedules" },
    ],
    questions: [
      { id: "project", label: "What's the project?", options: ["New building", "Renovation or extension", "Interior fit-out", "3D renders only"] },
      { id: "space", label: "What kind of space?", options: ["Home", "Office", "Shop", "Restaurant or hotel", "Other commercial"] },
      { id: "inputs", label: "What do you have?", options: ["Architect's drawings", "Measurements and photos", "A sketch", "Nothing yet"] },
      START,
    ],
  },
  "interior-design": {
    audience: "For homeowners and businesses furnishing, renovating or fitting out a space, in Lagos or remotely.",
    deliverables: ["Space plan and furniture layout", "Mood board and style concept", "Materials, finishes and colour scheme", "Lighting concept", "3D renders of key views", "Specification or shopping list"],
    timeline: QUOTE_TIMELINE, engagement: "Fixed-scope design project", demo: "workflow",
    workflow: [
      { label: "Brief", detail: "How the space is used" },
      { label: "Plan", detail: "Layout and circulation" },
      { label: "Style", detail: "Materials, colour, lighting" },
      { label: "Render", detail: "See it in 3D" },
      { label: "Deliver", detail: "Drawings and lists" },
    ],
    questions: [
      { id: "space", label: "Which space?", options: ["Living room or bedroom", "Whole home", "Office", "Shop or salon", "Restaurant, café or hotel"] },
      { id: "where", label: "Where is it?", options: ["Lagos", "Elsewhere in Nigeria", "Outside Nigeria"] },
      START,
    ],
  },
  "3d-rendering-visualization": {
    audience: "For developers, agents, architects, designers and product businesses that need realistic visuals.",
    deliverables: ["3D model from your drawings or files", "Draft views for approval", "Photorealistic still renders", "Walkthrough or turntable video where needed", "Files sized for print, web and social", "The model kept for later views"],
    timeline: QUOTE_TIMELINE, engagement: "Per-project quote", demo: "workflow",
    workflow: [
      { label: "Inputs", detail: "Plans, CAD or product details" },
      { label: "Model", detail: "Accurate 3D geometry" },
      { label: "Drafts", detail: "Cameras and composition" },
      { label: "Light & materials", detail: "Realistic look" },
      { label: "Final", detail: "Renders or walkthrough" },
    ],
    questions: [
      { id: "subject", label: "What should we visualise?", options: ["Building exterior", "Interiors", "A product", "An environment or scene"] },
      { id: "count", label: "How many images or videos?", options: ["1–3 images", "4–10 images", "More than 10", "A walkthrough video"] },
      START,
    ],
  },
  "writing-translation": {
    audience: "For businesses, founders, authors and teams who need writing done well, in one language or several.",
    deliverables: ["Website and SEO content", "Blogs and articles", "Business proposals, company profiles and descriptions", "Product descriptions, emails and social captions", "Technical documentation and course content", "Proofreading, editing and translation"],
    timeline: QUOTE_TIMELINE, engagement: "Per-project quote or a monthly content plan", demo: "workflow",
    workflow: [
      { label: "Brief", detail: "Audience, purpose and tone" },
      { label: "Research", detail: "Facts and search terms" },
      { label: "Draft", detail: "Written or translated" },
      { label: "Edit", detail: "Proofread and checked" },
      { label: "Deliver", detail: "Ready to publish" },
    ],
    questions: [
      { id: "need", label: "What do you need?", options: ["Website or SEO content", "Business documents", "Proofreading or editing", "Translation", "eBook or course content", "Something else"], multi: true },
      { id: "volume", label: "Roughly how much?", options: ["One document or page", "A few pages", "A whole website or book", "Ongoing each month"] },
      START,
    ],
  },
  "content-writing": {
    audience: "For businesses that need website pages, articles or product descriptions that get read and found.",
    deliverables: ["Keyword and question research", "Content plan and outlines", "Website pages, blogs and articles", "Product descriptions", "Meta titles, descriptions and internal links", "Publishing on your site if wanted"],
    timeline: QUOTE_TIMELINE, engagement: "Per-project quote or a monthly content plan", demo: "workflow",
    workflow: [
      { label: "Research", detail: "What customers search" },
      { label: "Plan", detail: "Pages and outlines" },
      { label: "Write", detail: "In your voice" },
      { label: "Optimise", detail: "Headings, links, meta" },
      { label: "Publish", detail: "Live on your site" },
    ],
    questions: [
      { id: "type", label: "What should we write?", options: ["Website pages", "Blog posts or articles", "Product descriptions", "A mix"], multi: true },
      { id: "volume", label: "How much?", options: ["1–5 pieces", "6–20 pieces", "Ongoing each month"] },
      START,
    ],
  },
  "proofreading-editing": {
    audience: "For anyone with a document, website or book that has to be correct and clear.",
    deliverables: ["Spelling, grammar and punctuation corrections", "Clarity and readability edits", "Tone and style consistency", "Structural notes where needed", "Tracked and clean versions", "Comments on anything ambiguous"],
    timeline: QUOTE_TIMELINE, engagement: "Per-document quote", demo: "workflow",
    workflow: [
      { label: "Send", detail: "Your document and purpose" },
      { label: "Level", detail: "Proofread or edit" },
      { label: "Edit", detail: "Tracked changes" },
      { label: "Query", detail: "Comments, not guesses" },
      { label: "Return", detail: "Clean and tracked copies" },
    ],
    questions: [
      { id: "doc", label: "What is it?", options: ["Business document or proposal", "Website", "eBook or manuscript", "Academic or technical", "Translated text"] },
      { id: "length", label: "Roughly how long?", options: ["Under 2,000 words", "2,000–10,000 words", "10,000–50,000 words", "Over 50,000 words"] },
      START,
    ],
  },
  "translation-localization": {
    audience: "For businesses reaching customers in English, French, Spanish or German.",
    deliverables: ["Translation by a fluent translator", "Localisation of currencies, dates, examples and tone", "Glossary of your key terms", "Proofreading against the source", "Files in the original format where possible", "Website translation set up if wanted"],
    timeline: QUOTE_TIMELINE, engagement: "Per-project quote", demo: "workflow",
    workflow: [
      { label: "Scope", detail: "Languages and files" },
      { label: "Glossary", detail: "Your key terms" },
      { label: "Translate", detail: "By a fluent person" },
      { label: "Localise", detail: "Fit the market" },
      { label: "Proofread", detail: "Checked against source" },
    ],
    questions: [
      { id: "pair", label: "Which languages?", options: ["English → French", "French → English", "English ↔ Spanish", "English ↔ German", "Other"], multi: true },
      { id: "what", label: "What needs translating?", options: ["Documents", "Website", "Marketing material", "Technical content", "Product descriptions"], multi: true },
      { id: "method", label: "Which method?", options: ["Human translation", "Machine-assisted with human review", "Not sure"] },
      START,
    ],
  },

  "video-animation": {
    audience: "For businesses, founders, schools, NGOs and creators who need animation for websites, social media, ads or presentations.",
    deliverables: ["Script and storyboard", "Style frames, characters or 3D models", "2D or 3D animation", "Voice-over, music and sound as agreed", "Captions and thumbnails", "Exports for each platform"],
    timeline: QUOTE_TIMELINE, engagement: "Per-video quote, or a monthly content plan", demo: "workflow",
    workflow: [
      { label: "Brief", detail: "Goal, audience, platform" },
      { label: "Script", detail: "One clear message" },
      { label: "Storyboard", detail: "Scenes and style frames" },
      { label: "Animate", detail: "2D, 3D or motion" },
      { label: "Deliver", detail: "Exports per platform" },
    ],
    questions: [
      { id: "type", label: "What kind of video?", options: ["Explainer video", "2D animation", "3D animation", "Motion graphics / logo", "Animated ads or reels", "Not sure"], multi: true },
      { id: "where", label: "Where will it play?", options: ["Website", "Social media", "Ads", "Presentations or events", "App"], multi: true },
      START,
    ],
  },
  "2d-animation": {
    audience: "For brands, educators and creators who want character, cartoon or whiteboard animation.",
    deliverables: ["Script and storyboard", "Original character and background design", "2D animation", "Voice-over and sound as agreed", "Exports per platform", "Characters kept for future videos"],
    timeline: QUOTE_TIMELINE, engagement: "Per-video quote, or a series", demo: "workflow",
    workflow: [
      { label: "Script", detail: "Story and voice" },
      { label: "Design", detail: "Characters and scenes" },
      { label: "Storyboard", detail: "Shot by shot" },
      { label: "Animate", detail: "2D animation" },
      { label: "Deliver", detail: "Exports and assets" },
    ],
    questions: [
      { id: "style", label: "Which style?", options: ["Characters / cartoon", "Whiteboard", "Flat illustration", "Not sure"] },
      { id: "count", label: "How many videos?", options: ["One video", "A short series", "Ongoing"] },
      START,
    ],
  },
  "3d-animation": {
    audience: "For product businesses, developers, architects and studios that need 3D motion.",
    deliverables: ["Shot list and storyboard", "3D model, materials and lighting", "Draft renders for approval", "Final 3D animation", "Stills from the same model", "Exports per platform"],
    timeline: QUOTE_TIMELINE, engagement: "Per-project quote", demo: "workflow",
    workflow: [
      { label: "Inputs", detail: "CAD, plans or photos" },
      { label: "Model", detail: "Geometry and materials" },
      { label: "Animate", detail: "Motion and cameras" },
      { label: "Render", detail: "Lighting and final frames" },
      { label: "Deliver", detail: "Video and stills" },
    ],
    questions: [
      { id: "subject", label: "What should we animate?", options: ["A product", "A building or interior", "A character", "An environment or scene"] },
      { id: "inputs", label: "What do you have?", options: ["CAD or 3D files", "Drawings or plans", "Photos and dimensions", "Just an idea"] },
      START,
    ],
  },
  "motion-graphics": {
    audience: "For brands and marketers who want motion in logos, posts, ads, presentations and interfaces.",
    deliverables: ["Style frames", "Logo animation or intro", "Animated posts, reels or ads", "Titles, lower thirds or data animation", "Lottie or optimised web files", "Exports per format"],
    timeline: QUOTE_TIMELINE, engagement: "Per-project quote, or a monthly content plan", demo: "workflow",
    workflow: [
      { label: "Concept", detail: "What it should say" },
      { label: "Style", detail: "Frames in your brand" },
      { label: "Animate", detail: "Motion design" },
      { label: "Review", detail: "Feedback rounds" },
      { label: "Deliver", detail: "Every format" },
    ],
    questions: [
      { id: "type", label: "What do you need?", options: ["Logo animation", "Social posts / reels", "Ads", "Presentation or event graphics", "Website or app animation"], multi: true },
      START,
    ],
  },
  "explainer-videos": {
    audience: "For companies explaining a product, service, app or idea to customers, investors or staff.",
    deliverables: ["Script", "Storyboard and style frames", "Voice-over as agreed", "2D or 3D animation", "Music, sound and captions", "Website, social and ad versions"],
    timeline: QUOTE_TIMELINE, engagement: "Per-video quote", demo: "workflow",
    workflow: [
      { label: "Message", detail: "One clear idea" },
      { label: "Script", detail: "Problem → solution → next step" },
      { label: "Storyboard", detail: "Scenes and style" },
      { label: "Animate", detail: "2D or 3D" },
      { label: "Deliver", detail: "All versions" },
    ],
    questions: [
      { id: "what", label: "What are we explaining?", options: ["A product", "A service", "An app or software", "A pitch", "Training or onboarding"] },
      { id: "voice", label: "Voice-over?", options: ["Yes", "Captions only", "Not sure"] },
      START,
    ],
  },
};

/* ------------------------------ Direct answers ------------------------------ */

const QUOTE_INFO = (items: string) => ({ q: "What do you need from me for a quote?", a: `${items} A short call or a WhatsApp message with these is enough to get a written scope and fixed quote.` });

export const CREATIVE_QA: Record<string, ServiceQA[]> = {
  "game-design-development": [
    { q: "What does a game development company do?", a: "It turns a game idea into a finished, playable product: game design (mechanics, levels, characters and story), art and assets, programming, UI, testing and release on stores or the web. Many also add multiplayer servers, accounts and live updates after launch." },
    { q: "What is a game design document?", a: "A written plan of the game: its concept, core loop, mechanics, controls, levels, characters, art style, monetisation and scope. It keeps everyone building the same game and makes quotes accurate." },
    { q: "What does multiplayer development involve?", a: "Real-time networking between players, matchmaking and lobbies, player accounts and profiles, saving progress, leaderboards, anti-cheat basics and the servers or backend services that host it, plus their running costs." },
    QUOTE_INFO("The game idea or concept, target platforms, single player or multiplayer, references to games you like, and any art or design you already have."),
  ],
  "mobile-game-development": [
    { q: "How are mobile games different from PC games?", a: "Short sessions, touch controls, small screens, wide differences in phone performance and store rules from Google and Apple. Design, art and code have to account for all of these from the start." },
    { q: "Do I need Google Play and Apple developer accounts?", a: "Yes, to publish under your own name. Google Play charges a one-off registration fee and Apple an annual fee; we'll help you set them up." },
    QUOTE_INFO("The game idea, which stores, the kind of game, how it will make money and any art you already have."),
  ],
  "architecture-interior-3d-design": [
    { q: "What is architectural visualisation?", a: "Turning plans and design ideas into realistic 3D images, animations or walkthroughs, so clients, planners, buyers and investors can see a building or interior before it's built." },
    { q: "What does space planning mean?", a: "Working out how a space is divided and used: rooms, circulation, furniture, storage and work areas, so the layout works before money is spent on construction or furniture." },
    QUOTE_INFO("The type of project and space, location, approximate size, any drawings, measurements or photos, and what you need (concept, interior design, renders or all three)."),
  ],
  "interior-design": [
    { q: "What does an interior designer do?", a: "Plans how a space is laid out and how it looks and feels: furniture layout, circulation, materials, colours, lighting and styling, documented so suppliers and contractors can deliver it." },
    { q: "Interior designer or interior decorator?", a: "Decorators mostly choose finishes, furniture and styling. Interior designers also plan layouts, lighting and how the space works. We do the design and the styling." },
    QUOTE_INFO("Which rooms or spaces, measurements or a floor plan, photos of the space, style references and whether you're in Lagos."),
  ],
  "3d-rendering-visualization": [
    { q: "What is 3D rendering?", a: "Creating an image or animation from a 3D model by simulating light, materials and cameras. Photorealistic renders are used for property marketing, design approval and product images." },
    { q: "Can AI tools replace architectural renders?", a: "AI image tools can produce attractive concept images, but they don't follow your actual plans, dimensions or materials. Renders built from a measured 3D model show what will really be built." },
    QUOTE_INFO("Plans, CAD files or product details, how many views or videos, the style you want and where the images will be used."),
  ],
  "writing-translation": [
    { q: "What do professional writing services include?", a: "Planning, researching, writing and editing content for a specific reader and purpose: web pages, articles, proposals, company profiles, product descriptions, documentation, eBooks and more, checked for accuracy and consistency." },
    { q: "What's in a company profile?", a: "Who you are, what you do, who you serve, your history, team, values, services and contact details, written for customers, partners or tenders and formatted as a document or web page." },
    QUOTE_INFO("What you need written, edited or translated, the audience, length or word count, any source material and your deadline."),
  ],
  "content-writing": [
    { q: "What is SEO content writing?", a: "Writing web pages and articles that answer what people search for on Google, with clear headings, useful detail, internal links and meta descriptions, so the page can rank and convert." },
    QUOTE_INFO("Your website, the topics or pages you need, your audience and any keywords or examples you like."),
  ],
  "proofreading-editing": [
    { q: "What does a proofreader check?", a: "Spelling, grammar, punctuation, consistency of terms, numbers and formatting, and obvious errors in names and references. Editing goes further into clarity, flow and structure." },
    QUOTE_INFO("The document, its word count, the level of edit you want, UK or US spelling, and your deadline."),
  ],
  "translation-localization": [
    { q: "What's the difference between translation and localisation?", a: "Translation changes the language. Localisation also adapts what doesn't travel: currencies, dates, units, examples, idioms, images and tone, so the content feels written for that market." },
    { q: "Is AI replacing translators?", a: "Machine translation is useful for drafts and getting the gist. For anything customers, partners or regulators will read, a fluent person still needs to check meaning, terms and tone; that review is part of every translation we deliver." },
    QUOTE_INFO("The language pair, the files or website, the word count, the audience and whether you want human or machine-assisted translation."),
  ],
  "video-animation": [
    { q: "What does an animation studio do?", a: "It plans, designs and animates video: scripts, storyboards, characters or 3D models, animation, sound and final exports, for uses such as explainer videos, ads, social media, training and product launches." },
    { q: "Which is better for my business, 2D or 3D animation?", a: "2D suits explainers, characters and illustrated brand styles and is usually faster to produce. 3D suits products, buildings and realistic objects. The message and where the video plays usually decide." },
    QUOTE_INFO("What the video is for, where it will play, the style you like (examples help), any script or brand guidelines, and whether you need voice-over."),
  ],
  "2d-animation": [
    { q: "What is 2D animation?", a: "Animation drawn or built in two dimensions: characters, illustrations, shapes and text moving on a flat plane. It's widely used for explainers, cartoons, education and social content." },
    QUOTE_INFO("The script or idea, the style you want, the number of videos and where they'll play."),
  ],
  "3d-animation": [
    { q: "What is 3D product animation?", a: "A video made from a 3D model of your product, showing it from any angle, in use, or taken apart, without needing a finished prototype or a film shoot." },
    QUOTE_INFO("CAD files, drawings or photos and dimensions, what the animation should show, and where it will be used."),
  ],
  "motion-graphics": [
    { q: "What is motion graphics design?", a: "Animating graphic elements such as logos, text, icons, charts and interface parts, to make brand intros, social posts, ads, presentations and explainers clearer and more engaging." },
    QUOTE_INFO("Your logo and brand guidelines, what you need animated, formats and lengths."),
  ],
  "explainer-videos": [
    { q: "What is an explainer video?", a: "A short video, usually animated, that explains a product, service or idea: the problem, how it's solved and what to do next. It's often placed on a homepage or landing page, or used in pitches and onboarding." },
    QUOTE_INFO("What you're explaining, who will watch it, where it will play, and any script or brand materials."),
  ],
};
