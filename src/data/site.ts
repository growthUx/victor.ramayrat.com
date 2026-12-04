// One place for the facts that appear on many pages.
export const site = {
  name: "Victor Ramayrat",
  url: "https://victor.ramayrat.com",
  email: "victor@ramayrat.com",
  linkedin: "https://linkedin.com/in/victorramayrat",
  cv: "/victor-ramayrat-cv.pdf?v=2026-11-16",
  location: "San Jose, California",
  title:
    "Victor Ramayrat · Marketing Engineer · AI Search (AEO/GEO), Content Engineering, GTM Stack",
  description:
    "Victor Ramayrat is a marketing engineer in San Jose, California. He leads the digital experience (website, CMS, and digital assets) and connects it to the marketing technology stack: CRM, tag management, and analytics.",
  availability: "Open to the right full-time role",
};

export const stats = [
  { value: "10+", label: "Years pairing engineering with marketing" },
  { value: "$5M+", label: "Revenue tied to my web and systems work" },
  { value: "1,000+", label: "Qualified leads captured for sales teams" },
  { value: "100+", label: "Sites and digital assets shipped" },
];

export const tools = [
  "TypeScript / React / Next.js",
  "WordPress / Contentful / Sanity",
  "Google Tag Manager / GA4",
  "Segment",
  "AEO / GEO",
  "HubSpot Workflows / Custom Objects",
  "Eloqua",
  "n8n / Zapier / Webhooks",
  "Vercel / Cloudflare",
  "Claude Code / Cursor",
  "RAG / Cloudflare AI Search",
  "Claude API / Workers AI",
  "LLM Guardrails / AI Gateway / Turnstile",
];

export const capabilities = [
  {
    title: "AI Search (AEO / GEO)",
    text: "I make a brand easy for AI assistants to find, read, and cite. I run AI search visibility audits, add schema (JSON-LD), and change key pages to an answer-first format. I publish llms.txt and set the rules for AI crawlers. I write FAQs that answer the follow-up questions that buyers ask AI assistants.",
    result: "Content that AI assistants can find, read, and cite",
  },
  {
    title: "GTM Stack Integrations",
    text: "I connect the website to the systems that run revenue: Salesforce, HubSpot, Eloqua, and Segment. I set up Google Tag Manager, form APIs, and webhooks, so every form fill and event reaches the CRM. Marketing gets full-funnel reports across all products and sites.",
    result: "One data flow from website to CRM",
  },
  {
    title: "HubSpot Workflows and Custom Objects",
    text: "I build the CRM to match how the team works. I move and clean records from other tools, such as Mailchimp and Zoho, into HubSpot. I build custom objects and properties for the records that the team tracks, such as events and donations. Then I add forms and workflows, so the data stays correct without manual work.",
    result: "One clean record for each contact and each event",
  },
  {
    title: "Data Pipelines and Automation",
    text: "I design and debug the pipelines that move data between tools. I build event pipelines with Segment and Google BigQuery that follow each user from first source to product use. I run webhook automations in n8n and Zapier, so tasks run without manual steps.",
    result: "Attribution that leadership trusts",
  },
  {
    title: "Content Engineering and AI Workflows",
    text: "I build systems that make content, not only single pages. I design AI agents and workflows for content drafts, competitive research, page audits, and reports. I build interactive tools with gated downloads and run publishing workflows on a schedule.",
    result: "More useful content from a small team",
  },
  {
    title: "Roadmaps and Clear Tradeoffs",
    text: "I turn unclear requests into technical plans with clear tradeoffs. I keep a roadmap for the marketing website and I pay down technical debt on a schedule. I explain technical choices in plain language to marketing, sales, and executive teams. I often work as the only engineer inside a marketing team.",
    result: "Fewer surprises and faster decisions",
  },
];

export interface Bullet {
  label?: string;
  text: string;
}
export interface Role {
  years: string;
  org: string;
  role: string;
  type: string;
  summary: string;
  bullets: Bullet[];
  highlights: string[];
}

export const roles: Role[] = [
  {
    years: "2025 to present",
    org: "Pegasus Strategy Co.",
    role: "Marketing Engineer Consultant (Fractional)",
    type: "Consulting",
    summary:
      "I work as the marketing engineer inside client marketing teams. Clients include B2B SaaS companies from Series A to Series C, and nonprofits.",
    bullets: [
      {
        label: "Founding editorial team, GTMMatters.com",
        text: "Build and manage the publishing and content infrastructure for the media publication and the exclusive members app.",
      },
      {
        label: "One Purse (nonprofit)",
        text: "Moved the marketing database from Mailchimp, and donor, contact, and event records from Zoho, to HubSpot. Built custom objects for Events Ticketing and Purse Donations, a kiosk intake form for live events, HubSpot forms for the website, and newsletter workflows.",
      },
      {
        label: "ITIL.com community (PeopleCert)",
        text: "Build the community for ITIL practitioners on Gradual.",
      },
      {
        label: "SaaS clients",
        text: "Administer HubSpot properties, pipelines, lifecycle stages, lead scoring, and routing workflows. Connect website forms and events to HubSpot with Segment, Zapier, and n8n.",
      },
    ],
    highlights: ["HubSpot custom objects for donations and event ticketing", "Community on Gradual for ITIL.com"],
  },
  {
    years: "2019 to 2024",
    org: "PwC, Products & Technology",
    role: "Senior Manager, Digital Performance",
    type: "Enterprise",
    summary:
      "I owned the web operations stack for PwC product brands, including Risk, Workforce, and Wealth Compass. I architected, built, and managed the sites.",
    bullets: [
      {
        text: "Connected all product sites to the martech stack through Google Tag Manager and the Eloqua Forms API for full-funnel reporting.",
      },
      { text: "Built lead capture forms that sent qualified leads to the direct sales team." },
      {
        text: "Led conversion rate optimization across go-to-market campaigns. The Head of Demand Marketing, PwC P&T, called me “a rare double threat.”",
      },
    ],
    highlights: ["Full-funnel reporting with GTM and Eloqua", "Multi-product portfolio of brand sites"],
  },
  {
    years: "2018 to 2019",
    org: "Palo Alto Networks",
    role: "Marketing Technology Innovation Developer",
    type: "Enterprise",
    summary:
      "I ran conversational marketing technology across the global marketing sites of a leading cybersecurity company.",
    bullets: [
      { text: "Ran Drift conversational AI across global marketing sites. Sales rep adoption grew from 50% to 80%." },
      { text: "Sourced leads that added over $2M in monthly pipeline." },
      { text: "Designed chat playbooks for major company events. Registration grew by over 50% year over year." },
    ],
    highlights: ["$2M+ monthly pipeline added", "Sales rep adoption from 50% to 80%"],
  },
  {
    years: "2016 to 2018",
    org: "Redkix (acquired by Meta)",
    role: "Head of Marketing and Growth",
    type: "Venture-backed startup",
    summary:
      "I owned the growth program and the systems behind it at a venture-backed messaging startup, through its acquisition by Meta.",
    bullets: [
      { text: "Built the martech stack from scratch: Salesforce, Segment CDP, and WordPress." },
      {
        text: "Built an event data pipeline with Segment and Google BigQuery. It gave attribution from source to product usage across web, iOS, and Android.",
      },
      {
        text: "Set new user-growth records month over month. The CEO said: “He defines a strategy and executes it.”",
      },
    ],
    highlights: ["Stack built from scratch", "Growth program through the Meta acquisition"],
  },
  {
    years: "2015 to 2016",
    org: "Tradeshift",
    role: "Digital Marketing Engineer and Senior Web Developer",
    type: "Scale-up",
    summary:
      "I was the technical lead for the marketing team at a fast-growing B2B fintech scale-up. I built and ran tradeshift.com and all localized international sites.",
    bullets: [
      { text: "Owned the marketing website end to end: platform, performance, experiments, and integrations." },
      { text: "Ran release operations between brand, demand generation, and engineering teams." },
      { text: "The CMO said I was “at the very heart” of the website’s continued improvement." },
    ],
    highlights: ["Global sites", "All localized properties"],
  },
];

export const endorsements = [
  {
    quote:
      "Web experience is the keystone of modern marketing. Victor is that rare mix of strategic visionary who can still focus in on the detail. Projects come in ahead of time and exceed expectations. Bottom line: his work converts, and it’s beautiful.",
    name: "Oliver Lash-Williams",
    title: "Demand Gen Leader, NTT Data",
  },
  {
    quote:
      "He defines a strategy and executes it. He single-handedly owned the strategy and execution of our growth program, and got us to new records month over month.",
    name: "Oudi Antebi",
    title: "Former CEO, Redkix (acquired by Meta)",
  },
  {
    quote:
      "Victor gets it done. And has a very high quality bar. He is at the very heart of our website’s continued improvement.",
    name: "John Eng",
    title: "Former CMO, Tradeshift",
  },
  {
    quote:
      "Victor is a rare double threat. Everything he works on has customer and user experience at the forefront, with skills across many web platforms and tools.",
    name: "Jason Stewart",
    title: "Head of Demand Marketing, PwC P&T",
  },
  {
    quote:
      "He consistently produces quality sites, page layouts and adapts the content provided to drive leads for our direct sales team.",
    name: "Kat Mandelstein",
    title: "P&T Marketing Leader, PwC",
  },
];

// The sites from the old Portfolio section. Each one opens in a new tab.
export const selectedSites = [
  { name: "Orbytt", host: "orbytt.ai", url: "https://orbytt.ai", text: "Talent discovery platform for offshore talent. Built from scratch on open-source technologies." },
  { name: "Socient", host: "socient.net", url: "https://socient.net", text: "Marketing and content engineering services: website management, marketing automation, and AEO/GEO/SEO visibility." },
  { name: "Pegasus Strategy Co.", host: "pegasusstrategy.co", url: "https://pegasusstrategy.co", text: "Web presence for an AI-powered team. Built on Next.js and Sanity CMS." },
  { name: "Prema", host: "prema.ai", url: "https://prema.ai", text: "AI service that calls the people you care about on a schedule. It sends you a short note on how they are doing." },
  { name: "MotherBotanist", host: "motherbotanist.com", url: "https://motherbotanist.com", text: "Office plant care for Bay Area companies. Clients track each plant with photos and care records in a portal." },
  { name: "PwC Risk", host: "PwC Products", url: "https://riskproducts-stg.web.app/", text: "Brand site for PwC’s Risk products. Architected, developed, and managed as part of the PwC Products portfolio." },
  { name: "PwC Workforce", host: "PwC Products", url: "https://wf-microsite-stg.web.app/", text: "Microsite for PwC’s Workforce products, from architecture through build and ongoing management." },
  { name: "PwC Wealth Compass", host: "PwC Products", url: "https://wealth-microsite-stg.web.app", text: "Microsite for PwC’s Wealth Compass product: architecture, development, and management." },
  { name: "Redkix", host: "Marketing site", url: "https://dev-kix.pantheonsite.io/", text: "Marketing website for Redkix, a messaging startup that Meta acquired. Built on WordPress and connected to Salesforce and Segment." },
];
