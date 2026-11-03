import type { RateType } from "@/types";
import { RATE_TYPES } from "@/constants";

// How each trade talks about its own work.
//
// A baker shouldn't be asked for a "project title" and a "tools / stack",
// and a tailor's rate isn't "per project". Every form label, placeholder,
// count ("3 past orders"), pricing option and AI prompt that describes a
// freelancer's work reads from here, keyed by category, so the whole app
// speaks the freelancer's language from one source.
//
// Adding a category: a category with no entry below still works — it falls
// back to DEFAULT's neutral wording — but give it an entry so its people
// see their own words.

export type WorkVocabulary = {
  /** A few example trades. Shown under the category in the signup picker,
   *  and given to the AI search so "birthday cake" lands in Food & Catering. */
  examples: string;
  skillPlaceholder: string;
  bioPlaceholder: string;
  /** For the AI bio writer's "top strength" question. */
  strengthPlaceholder: string;
  work: {
    one: string;      // "past order"
    many: string;     // "past orders"
    a: string;        // "a past order"
    section: string;  // the portfolio heading: "Past orders"
    sectionHint: string;
  };
  fields: {
    photo: string;
    /** Photo-led trades get "(recommended)" instead of "(optional)". */
    photoRecommended: boolean;
    title: string;
    titlePlaceholder: string;
    description: string;
    descriptionPlaceholder: string;
    tools: string;
    toolsPlaceholder: string;
    link: string;
    linkPlaceholder: string;
  };
  rates: {
    /** Pricing-dropdown wording. The stored value is unchanged — these are
     *  the same five rate types the DB's CHECK constraint allows. */
    labels: Partial<Record<RateType, string>>;
    /** Display suffix, e.g. ₦30,000/event instead of /project. */
    suffix: Partial<Record<RateType, string>>;
    /** The two pricing models the AI rate suggester quotes for this trade. */
    suggest: [Exclude<RateType, "negotiable">, Exclude<RateType, "negotiable">];
  };
};

type Overrides = Partial<Omit<WorkVocabulary, "work" | "fields" | "rates">> & {
  work?: Partial<WorkVocabulary["work"]>;
  fields?: Partial<WorkVocabulary["fields"]>;
  rates?: Partial<WorkVocabulary["rates"]>;
};

const DEFAULT: WorkVocabulary = {
  examples: "Not listed? Pick this and describe your skill",
  skillPlaceholder: "e.g. Solar Installer",
  bioPlaceholder: "Describe your experience and what makes you unique...",
  strengthPlaceholder: "e.g. fast turnaround, 10 years' experience",
  work: {
    one: "example",
    many: "examples",
    a: "an example",
    section: "My work",
    sectionHint: "Real work speaks louder than words",
  },
  fields: {
    photo: "Photo of the work",
    photoRecommended: true,
    title: "What was it?",
    titlePlaceholder: "e.g. Solar setup for a family home in Ibadan",
    description: "What did you do, and how did it turn out?",
    descriptionPlaceholder: "e.g. Installed a 5kVA system. The family now keeps the fridge and fans running through outages.",
    tools: "Tools or materials",
    toolsPlaceholder: "e.g. Inverter, lithium batteries",
    link: "Link",
    linkPlaceholder: "Instagram, TikTok or website link",
  },
  rates: { labels: {}, suffix: {}, suggest: ["hourly", "project"] },
};

const VOCABULARY: Record<string, Overrides> = {
  Technology: {
    examples: "Software, apps, websites, IT support, data",
    skillPlaceholder: "e.g. Frontend Engineer",
    strengthPlaceholder: "e.g. fast React apps, payment integrations",
    work: { one: "project", many: "projects", a: "a project", section: "Projects", sectionHint: "Show what you've built — clients read this before they call" },
    fields: {
      photo: "Screenshot", photoRecommended: false,
      title: "Project name", titlePlaceholder: "e.g. Inventory app for a Lagos pharmacy",
      description: "What did you build, and what changed for the client?",
      descriptionPlaceholder: "e.g. Built a stock and sales app. The pharmacy stopped running out of fast-moving drugs.",
      tools: "Tools / stack", toolsPlaceholder: "e.g. React, Node.js, Paystack",
      link: "Live link or repo", linkPlaceholder: "https://",
    },
  },
  Design: {
    examples: "Logos, branding, flyers, UI/UX, illustration",
    skillPlaceholder: "e.g. Brand & Logo Designer",
    strengthPlaceholder: "e.g. logos for food businesses, clean flyers",
    work: { one: "project", many: "projects", a: "a project", section: "Portfolio", sectionHint: "Clients choose designers by their work — show your best pieces" },
    fields: {
      photo: "Image of the design",
      title: "Project name", titlePlaceholder: "e.g. Brand identity for a Yaba barbershop",
      description: "What was the brief, and what did you deliver?",
      descriptionPlaceholder: "e.g. Logo, colours and Instagram templates. The shop now has one look across its signboard and pages.",
      tools: "Tools", toolsPlaceholder: "e.g. Illustrator, Figma, Canva",
      link: "Behance, Dribbble or Instagram link",
    },
    rates: { labels: { project: "Per project (logo, flyer, full brand…)" }, suggest: ["project", "hourly"] },
  },
  Writing: {
    examples: "Copywriting, content, CVs, editing, translation",
    skillPlaceholder: "e.g. Copywriter",
    strengthPlaceholder: "e.g. product copy that sells, CV rewrites",
    work: { one: "writing sample", many: "writing samples", a: "a writing sample", section: "Writing samples", sectionHint: "Let clients read your work before they hire you" },
    fields: {
      photo: "Cover image", photoRecommended: false,
      title: "Title of the piece", titlePlaceholder: "e.g. Product descriptions for a skincare brand",
      description: "What did you write, and who was it for?",
      descriptionPlaceholder: "e.g. 40 product descriptions for an online store, written for Nigerian shoppers.",
      tools: "Type of writing", toolsPlaceholder: "e.g. Copywriting, blog posts, SEO",
      link: "Link to read it", linkPlaceholder: "https://",
    },
    rates: { labels: { item: "Per piece (article, CV, post…)" }, suffix: { item: "/piece" }, suggest: ["item", "project"] },
  },
  Marketing: {
    examples: "Social media, ads, SEO, promotions",
    skillPlaceholder: "e.g. Social Media Manager",
    strengthPlaceholder: "e.g. growing Instagram pages for small businesses",
    work: { one: "campaign", many: "campaigns", a: "a campaign", section: "Campaigns", sectionHint: "Show campaigns you've run and what they achieved" },
    fields: {
      photo: "Screenshot or ad creative",
      title: "Campaign name", titlePlaceholder: "e.g. Ramadan promo for an Abuja restaurant",
      description: "What did you run, and what happened?",
      descriptionPlaceholder: "e.g. Two weeks of Instagram and WhatsApp ads. Weekend bookings filled up.",
      tools: "Channels used", toolsPlaceholder: "e.g. Instagram ads, TikTok, WhatsApp",
      link: "Link to the campaign or post",
    },
    rates: { labels: { project: "Per campaign" }, suffix: { project: "/campaign" }, suggest: ["project", "hourly"] },
  },
  "Video & Animation": {
    examples: "Video editing, animation, motion graphics, videography",
    skillPlaceholder: "e.g. Video Editor",
    strengthPlaceholder: "e.g. short-form edits for TikTok and Reels",
    work: { one: "video", many: "videos", a: "a video", section: "Videos", sectionHint: "Show your reel — clients want to see your style" },
    fields: {
      photo: "Thumbnail or still",
      title: "Video title", titlePlaceholder: "e.g. Product explainer for a fintech app",
      description: "What did you shoot or edit?",
      descriptionPlaceholder: "e.g. 60-second animated explainer, from script to final cut in a week.",
      tools: "Gear / software", toolsPlaceholder: "e.g. Premiere Pro, After Effects, Sony A7",
      link: "YouTube, Instagram or Drive link",
    },
    rates: { labels: { project: "Per video" }, suffix: { project: "/video" }, suggest: ["project", "daily"] },
  },
  Photography: {
    examples: "Weddings, events, portraits, products",
    skillPlaceholder: "e.g. Wedding Photographer",
    strengthPlaceholder: "e.g. traditional weddings, product shots for Instagram",
    work: { one: "shoot", many: "shoots", a: "a shoot", section: "Shoots", sectionHint: "Your best photos do the selling — lead with them" },
    fields: {
      photo: "Best photo from the shoot",
      title: "What was the shoot?", titlePlaceholder: "e.g. Traditional wedding in Enugu",
      description: "Tell clients about the shoot",
      descriptionPlaceholder: "e.g. Full-day coverage, 400 edited photos delivered in two weeks.",
      tools: "Camera & editing", toolsPlaceholder: "e.g. Canon R6, Lightroom",
      link: "Full gallery link",
    },
    rates: { labels: { project: "Per shoot", daily: "Per day (event coverage)" }, suffix: { project: "/shoot" }, suggest: ["project", "daily"] },
  },
  Fashion: {
    examples: "Tailoring, aso-ebi, shoes, bags, styling",
    skillPlaceholder: "e.g. Bespoke Tailor",
    strengthPlaceholder: "e.g. aso-ebi for wedding parties, perfect fits",
    work: { one: "piece", many: "pieces", a: "a piece", section: "Lookbook", sectionHint: "Photos of finished pieces win more orders than words" },
    fields: {
      photo: "Photo of the finished piece",
      title: "What did you make?", titlePlaceholder: "e.g. Lace aso-ebi gowns for a bridal party of 12",
      description: "Fabric, fit, occasion — anything a client should know",
      descriptionPlaceholder: "e.g. Sewn and fitted in 10 days, with one round of adjustments.",
      tools: "Fabrics / materials", toolsPlaceholder: "e.g. Ankara, lace, aso-oke",
      link: "Instagram or TikTok post",
    },
    rates: { labels: { item: "Per outfit or item", project: "Per order (e.g. aso-ebi group)" }, suffix: { project: "/order" }, suggest: ["item", "project"] },
  },
  Trades: {
    examples: "Electrical, plumbing, solar, AC & generator repair, tiling",
    skillPlaceholder: "e.g. Electrician",
    strengthPlaceholder: "e.g. house rewiring, inverter and solar installs",
    work: { one: "past job", many: "past jobs", a: "a past job", section: "Past jobs", sectionHint: "Before-and-after photos build trust fast" },
    fields: {
      photo: "Photo of the finished job",
      title: "What was the job?", titlePlaceholder: "e.g. Full rewiring of a 3-bedroom flat in Ikeja",
      description: "What did you do, and how did it turn out?",
      descriptionPlaceholder: "e.g. Replaced the old wiring and DB box in two days. No more tripping.",
      tools: "Materials / equipment", toolsPlaceholder: "e.g. Copper wiring, inverter, solar panels",
      link: "Video or post link",
    },
    rates: { labels: { project: "Per job", item: "Per unit (per socket, per m², per point…)" }, suffix: { project: "/job", item: "/unit" }, suggest: ["project", "daily"] },
  },
  "Home Services": {
    examples: "Cleaning, laundry, fumigation, gardening, nannies",
    skillPlaceholder: "e.g. Cleaning & Fumigation",
    strengthPlaceholder: "e.g. post-construction cleaning, same-day laundry",
    work: { one: "past job", many: "past jobs", a: "a past job", section: "Past jobs", sectionHint: "Before-and-after photos build trust fast" },
    fields: {
      photo: "Photo of the result",
      title: "What was the job?", titlePlaceholder: "e.g. Deep clean after renovation, Lekki duplex",
      description: "What did you do, and how did it turn out?",
      descriptionPlaceholder: "e.g. Team of four, one day. Walls, floors and windows handed over spotless.",
      tools: "Equipment / products", toolsPlaceholder: "e.g. Industrial vacuum, eco-friendly products",
      link: "Video or post link",
    },
    rates: { labels: { project: "Per job", item: "Per item (per load, per room…)" }, suffix: { project: "/job" }, suggest: ["project", "daily"] },
  },
  "Food & Catering": {
    examples: "Cakes, small chops, catering, private chefs, drinks",
    skillPlaceholder: "e.g. Wedding Cake Baker",
    bioPlaceholder: "What do you make, and what are you known for? e.g. Custom cakes and small chops for birthdays and weddings.",
    strengthPlaceholder: "e.g. custom birthday cakes, small chops for parties",
    work: { one: "past order", many: "past orders", a: "a past order", section: "Past orders", sectionHint: "Clients order with their eyes — show what you've made" },
    fields: {
      photo: "Photo of what you made",
      title: "What did you make?", titlePlaceholder: "e.g. 3-tier wedding cake for 250 guests",
      description: "Tell clients about the order",
      descriptionPlaceholder: "e.g. Red velvet with buttercream, delivered and set up at the venue.",
      tools: "Flavours / menu", toolsPlaceholder: "e.g. Red velvet, jollof, small chops, chapman",
      link: "Instagram or TikTok post",
    },
    rates: {
      labels: { item: "Per item (cake, tray, pack…)", project: "Per event (catering)", daily: "Per day (private chef)" },
      suffix: { project: "/event" },
      suggest: ["item", "project"],
    },
  },
  "Beauty & Wellness": {
    examples: "Makeup, hair, barbing, nails, lashes, spa, fitness",
    skillPlaceholder: "e.g. Bridal Makeup Artist",
    strengthPlaceholder: "e.g. bridal glam, knotless braids",
    work: { one: "look", many: "looks", a: "a look", section: "Looks", sectionHint: "Your best looks are your best advert" },
    fields: {
      photo: "Photo of the look",
      title: "What look did you create?", titlePlaceholder: "e.g. Bridal glam for a traditional wedding",
      description: "Tell clients about it",
      descriptionPlaceholder: "e.g. Bride and four bridesmaids, done by 9am, held up through the reception.",
      tools: "Products / techniques", toolsPlaceholder: "e.g. Frontal install, knotless braids, MAC",
      link: "Instagram or TikTok post",
    },
    rates: {
      labels: { item: "Per service (per look, per style…)", project: "Per event (e.g. bridal party)", hourly: "Per hour (e.g. training session)" },
      suffix: { item: "/service", project: "/event" },
      suggest: ["item", "project"],
    },
  },
  "Events & Entertainment": {
    examples: "MCs, DJs, decorators, event planners, ushers, live bands",
    skillPlaceholder: "e.g. Event Planner",
    strengthPlaceholder: "e.g. owambe planning, keeping a crowd lively",
    work: { one: "past event", many: "past events", a: "a past event", section: "Past events", sectionHint: "Show the events you've made happen" },
    fields: {
      photo: "Photo from the event",
      title: "Which event?", titlePlaceholder: "e.g. 60th birthday for 300 guests in Ibadan",
      description: "Your role, the crowd, how it went",
      descriptionPlaceholder: "e.g. Planned and coordinated the day — vendors, décor and programme ran on time.",
      tools: "Services / equipment", toolsPlaceholder: "e.g. Décor, sound system, ushers",
      link: "Video or post link",
    },
    rates: { labels: { project: "Per event" }, suffix: { project: "/event" }, suggest: ["project", "hourly"] },
  },
  "Logistics & Delivery": {
    examples: "Dispatch riders, haulage, moving, errands",
    skillPlaceholder: "e.g. Dispatch Rider",
    strengthPlaceholder: "e.g. same-day delivery across Lagos Mainland",
    work: { one: "past job", many: "past jobs", a: "a past job", section: "Recent jobs", sectionHint: "Show who you deliver for and how reliably" },
    fields: {
      photo: "Photo", photoRecommended: false,
      title: "What was the job?", titlePlaceholder: "e.g. Daily deliveries for an Ikeja bakery",
      description: "What did you move, where, and how fast?",
      descriptionPlaceholder: "e.g. 30+ deliveries a week across Ikeja and Yaba, same day.",
      tools: "Vehicle / coverage", toolsPlaceholder: "e.g. Motorbike, Lagos Mainland & Island",
    },
    rates: { labels: { item: "Per delivery or trip", project: "Per job (e.g. a house move)" }, suffix: { item: "/trip", project: "/job" }, suggest: ["item", "project"] },
  },
  "Business & Consulting": {
    examples: "Business plans, accounting, HR, strategy, real estate",
    skillPlaceholder: "e.g. Business Consultant",
    strengthPlaceholder: "e.g. business plans that get loans approved",
    work: { one: "case study", many: "case studies", a: "a case study", section: "Case studies", sectionHint: "Show the problems you've solved for clients" },
    fields: {
      photo: "Image", photoRecommended: false,
      title: "What was the engagement?", titlePlaceholder: "e.g. Business plan for a poultry farm loan",
      description: "The problem, what you did, and the outcome",
      descriptionPlaceholder: "e.g. Wrote the plan and financial model; the client's bank loan was approved.",
      tools: "Methods / tools", toolsPlaceholder: "e.g. Excel, QuickBooks, financial modelling",
      link: "Link (if public)",
    },
    rates: { labels: { project: "Per engagement" }, suggest: ["project", "hourly"] },
  },
  Education: {
    examples: "Tutoring, exam prep, languages, music, skills training",
    skillPlaceholder: "e.g. Maths & Physics Tutor",
    strengthPlaceholder: "e.g. WAEC and JAMB maths prep",
    // Not "class": "3 classes" on a card reads as "offers 3 classes".
    work: { one: "teaching highlight", many: "teaching highlights", a: "a teaching highlight", section: "Teaching highlights", sectionHint: "Show who you've taught and how they did" },
    fields: {
      photo: "Photo", photoRecommended: false,
      title: "What did you teach?", titlePlaceholder: "e.g. WAEC Maths prep for 15 SS3 students",
      description: "Who did you teach, and how did they do?",
      descriptionPlaceholder: "e.g. Twice-weekly lessons for three months; 12 of 15 got an A or B.",
      tools: "Subjects / curriculum", toolsPlaceholder: "e.g. WAEC, JAMB, British curriculum",
    },
    rates: {
      labels: { hourly: "Per lesson hour", project: "Per term or package", item: "Per student" },
      suffix: { project: "/package", item: "/student" },
      suggest: ["hourly", "project"],
    },
  },
  Other: {},
};

export function getVocabulary(category: string | null | undefined): WorkVocabulary {
  const o = (category && VOCABULARY[category]) || {};
  return {
    ...DEFAULT,
    ...o,
    work: { ...DEFAULT.work, ...o.work },
    fields: { ...DEFAULT.fields, ...o.fields },
    rates: {
      labels: { ...DEFAULT.rates.labels, ...o.rates?.labels },
      suffix: { ...DEFAULT.rates.suffix, ...o.rates?.suffix },
      suggest: o.rates?.suggest ?? DEFAULT.rates.suggest,
    },
  };
}

/** "1 past order", "3 past orders". */
export function workCount(category: string | null | undefined, n: number) {
  const { work } = getVocabulary(category);
  return `${n} ${n === 1 ? work.one : work.many}`;
}

export function rateLabel(category: string | null | undefined, type: RateType) {
  return getVocabulary(category).rates.labels[type] ?? RATE_TYPES.find(t => t.value === type)?.label ?? type;
}

export function rateSuffix(category: string | null | undefined, type: RateType) {
  return getVocabulary(category).rates.suffix[type] ?? RATE_TYPES.find(t => t.value === type)?.suffix ?? "";
}
