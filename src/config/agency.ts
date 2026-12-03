export const OFFICIAL_SERVICES = [
  'Web Design',
  'Web Development',
  '3D Websites',
  'Branding & Logo Design',
  'UI/UX Design',
  'E-commerce Websites',
  'Graphic Design',
  'SEO & Digital Marketing',
  'AI Automation',
] as const;

export type ServiceName = (typeof OFFICIAL_SERVICES)[number];

export const BUDGET_OPTIONS = [
  'Under $100',
  '$100 – $300',
  '$300 – $500',
  '$500 – $1,000',
  '$1,000 – $3,000',
  '$3,000+',
  "Let's Discuss",
] as const;

export type BudgetOption = (typeof BUDGET_OPTIONS)[number];

export type InquiryStatus = 'New' | 'Contacted' | 'In Progress' | 'Completed';

export interface ServiceItem {
  number: string;
  title: ServiceName;
  tagline: string;
  description: string;
  deliverables: string[];
  accentBg: string;
  accentText: string;
  motif: 'browser' | 'code' | 'cube' | 'mark' | 'grid' | 'cart' | 'poster' | 'signal' | 'spark';
}

export interface ConceptProject {
  id: string;
  index: string;
  year: string;
  isConcept: true;
  title: string;
  category: string;
  industry: string;
  shortDesc: string;
  fullBrief: string;
  highlight: string;
  role: string;
  timeline: string;
  technologies: string[];
  palette: [string, string, string];
  imagePath: string;
  accentColor: string;
}

export interface ProcessStage {
  step: string;
  phase: string;
  timeframe: string;
  summary: string;
  deliverables: { label: string; tag: string }[];
  barStart: number; // % along 4-week editorial timeline
  barWidth: number;
  accentColor: string;
}

export const AGENCY_CONFIG = {
  name: 'DEXORA STUDIO',
  shortName: 'DEXORA',
  businessType: 'Creative Digital Agency',
  location: 'Pakistan · Serving International Brands',
  logoPath: '/assets/dexora-logo.svg',
  email: 'studiodexora@gmail.com',
  whatsappDisplay: '+92 311 107 6063',
  whatsappRaw: '+923111076063',
  whatsappUrl: 'https://wa.me/923111076063',
  whatsappPrefillUrl:
    'https://wa.me/923111076063?text=Hello%20Dexora%20Studio!%20I%20would%20like%20to%20discuss%20a%20project.',
  instagramHandle: '@studiodexora',
  instagramUrl: 'https://www.instagram.com/studiodexora/',
  targetAudience:
    'Startups, entrepreneurs, businesses, personal brands, and international clients.',
};

export const SERVICES_LIST: ServiceItem[] = [
  {
    number: '01',
    title: 'Web Design',
    tagline: 'Editorial precision meets bold visual character.',
    description:
      'Custom art-directed layouts engineered for clarity, strong brand recall, and expressive storytelling across desktop and mobile.',
    deliverables: ['Responsive Art Direction', 'Design Systems', 'Interactive Prototypes'],
    accentBg: '#2455E8',
    accentText: '#FFFFFF',
    motif: 'browser',
  },
  {
    number: '02',
    title: 'Web Development',
    tagline: 'Fast, resilient code built for real scale.',
    description:
      'Clean TypeScript, React, Next.js, and full-stack architecture crafted with sharp motion choreography and crisp Lighthouse speed.',
    deliverables: ['React & TypeScript', 'Full-Stack APIs', 'Motion Engineering'],
    accentBg: '#FF7138',
    accentText: '#171923',
    motif: 'code',
  },
  {
    number: '03',
    title: '3D Websites',
    tagline: 'Tactile WebGL worlds directly in the browser.',
    description:
      'Interactive Three.js sculptures, custom studio lighting, scroll-choreographed cameras, and product scenes that invite exploration.',
    deliverables: ['Three.js & WebGL', 'Custom Shaders', '60fps Mobile Tuning'],
    accentBg: '#FFE58A',
    accentText: '#171923',
    motif: 'cube',
  },
  {
    number: '04',
    title: 'Branding & Logo Design',
    tagline: 'Distinctive marks designed to outlast trends.',
    description:
      'Complete visual identities, bespoke logotypes, vibrant color architectures, and practical brand guidelines built for digital and print.',
    deliverables: ['Primary & Monogram Marks', 'Color & Type Systems', 'Brand Guidelines'],
    accentBg: '#171923',
    accentText: '#F7F3E9',
    motif: 'mark',
  },
  {
    number: '05',
    title: 'UI/UX Design',
    tagline: 'Frictionless product journeys users enjoy.',
    description:
      'User flows, SaaS dashboards, mobile interfaces, and modular component libraries tested for speed, accessibility, and clarity.',
    deliverables: ['User Flows & Wireframes', 'SaaS Dashboards', 'Design Tokens'],
    accentBg: '#FFFFFF',
    accentText: '#171923',
    motif: 'grid',
  },
  {
    number: '06',
    title: 'E-commerce Websites',
    tagline: 'Storefronts designed to turn browsers into buyers.',
    description:
      'High-converting product showcases, smooth cart drawers, fast checkout integrations, and merchandising layouts built for growth.',
    deliverables: ['Custom Storefronts', 'Cart & Checkout Flows', 'Product Storytelling'],
    accentBg: '#2455E8',
    accentText: '#FFFFFF',
    motif: 'cart',
  },
  {
    number: '07',
    title: 'Graphic Design',
    tagline: 'Bold visual systems for campaigns and launches.',
    description:
      'Social launch kits, pitch decks, packaging direction, and campaign posters with unmistakable typographic rhythm.',
    deliverables: ['Launch Visual Kits', 'Pitch & Brand Decks', 'Editorial Posters'],
    accentBg: '#FF7138',
    accentText: '#171923',
    motif: 'poster',
  },
  {
    number: '08',
    title: 'SEO & Digital Marketing',
    tagline: 'Structured visibility that attracts right-fit leads.',
    description:
      'Technical SEO, structured Schema.org data, search intent architecture, and conversion funnels built for compounding traffic.',
    deliverables: ['Technical SEO & Schema', 'Search Architecture', 'Analytics Setup'],
    accentBg: '#FFE58A',
    accentText: '#171923',
    motif: 'signal',
  },
  {
    number: '09',
    title: 'AI Automation',
    tagline: 'Practical intelligent workflows that save hours daily.',
    description:
      'Custom lead triage, CRM automations, smart client onboarding, and bespoke AI tools integrated directly into your business stack.',
    deliverables: ['Workflow Automation', 'Smart Lead Routing', 'Custom AI Integrations'],
    accentBg: '#171923',
    accentText: '#F7F3E9',
    motif: 'spark',
  },
];

export const CONCEPT_PROJECTS: ConceptProject[] = [
  {
    id: 'aura-acoustics',
    index: '01',
    year: '2026',
    isConcept: true,
    title: 'Aura Acoustics',
    category: 'E-commerce Websites · 3D Websites',
    industry: 'Consumer Audio Hardware',
    shortDesc:
      'Interactive 3D product showcase and modular storefront for sculptural wireless speakers.',
    fullBrief:
      'Concept storefront built around tactile Neo-Pop hardware photography, instant color-way switching, and a single-screen interactive spec sheet.',
    highlight:
      'Custom 3D product turntable paired with frictionless one-drawer checkout.',
    role: 'Web Design · 3D Web · E-commerce',
    timeline: '5 Weeks',
    technologies: ['React', 'Three.js', 'GSAP', 'Tailwind CSS'],
    palette: ['#2455E8', '#FF7138', '#FFE58A'],
    imagePath: '/src/assets/images/concept_aura_commerce_1796332005899.jpg',
    accentColor: '#2455E8',
  },
  {
    id: 'kinetix-ledger',
    index: '02',
    year: '2026',
    isConcept: true,
    title: 'Kinetix Treasury',
    category: 'UI/UX Design · Web Development',
    industry: 'Modern FinTech & SaaS',
    shortDesc:
      'Real-time multi-currency cashflow workspace designed for clarity under high data density.',
    fullBrief:
      'Concept financial operating system replacing sterile gray spreadsheets with high-contrast typographic hierarchy and live cashflow forecasting.',
    highlight:
      'Tabular numeric clarity with sub-second interactive scenario filtering.',
    role: 'UI/UX · Design System · Full-Stack',
    timeline: '6 Weeks',
    technologies: ['TypeScript', 'React', 'Node.js', 'PostgreSQL'],
    palette: ['#2455E8', '#FFE58A', '#171923'],
    imagePath: '/src/assets/images/concept_kinetix_fintech_1796332005437.jpg',
    accentColor: '#FFE58A',
  },
  {
    id: 'solaris-grid',
    index: '03',
    year: '2026',
    isConcept: true,
    title: 'Solaris Grid AI',
    category: 'Web Design · AI Automation',
    industry: 'Clean Energy & Architecture',
    shortDesc:
      'Architectural launch platform and automated feasibility estimator for kinetic solar pavilions.',
    fullBrief:
      'Concept flagship platform uniting sculptural architectural presentation with an automated AI site-intake and instant scope estimator.',
    highlight:
      'Automated qualification pipeline reducing manual pre-sales triage.',
    role: 'Art Direction · Web Dev · AI Workflows',
    timeline: '4 Weeks',
    technologies: ['React', 'Express', 'AI Workflows', 'GSAP ScrollTrigger'],
    palette: ['#FF7138', '#F7F3E9', '#171923'],
    imagePath: '/src/assets/images/concept_solaris_energy_1796332005428.jpg',
    accentColor: '#FF7138',
  },
  {
    id: 'vesper-biennale',
    index: '04',
    year: '2026',
    isConcept: true,
    title: 'Vesper Object Lab',
    category: 'Branding & Logo Design · Graphic Design',
    industry: 'Culture & Design Exhibition',
    shortDesc:
      'Complete identity system, poster series, and interactive exhibition catalog for an industrial craft lab.',
    fullBrief:
      'Concept identity combining Neo-Pop cobalt and butter tones with Swiss editorial grids across print posters, packaging, and digital archive.',
    highlight:
      'Modular Swiss grid translating seamlessly from exhibition walls to mobile screens.',
    role: 'Branding · Graphic Design · Web',
    timeline: '4 Weeks',
    technologies: ['Brand Identity', 'React', 'Motion', 'SEO Schema'],
    palette: ['#2455E8', '#FFE58A', '#F7F3E9'],
    imagePath: '/src/assets/images/concept_vesper_editorial_1796332005085.jpg',
    accentColor: '#2455E8',
  },
];

export const ABOUT_CONTENT = {
  headline: 'WE THINK BEYOND THE ORDINARY.',
  story:
    'Founded in Pakistan for ambitious global builders, DEXORA STUDIO bridges playful artistic direction with disciplined full-stack engineering. We partner with founders, startups, and growing brands that refuse to blend into generic templates.',
  vision:
    'To make bold, expressive, high-performing digital craft accessible to startups and international businesses ready to stand out from day one.',
  philosophy:
    'Good ideas fade when trapped inside forgettable interfaces. Every pixel, 3D surface, line of copy, and backend workflow should earn attention and drive measurable momentum.',
  pillars: [
    {
      index: '01',
      title: 'Original Visual Voice',
      detail:
        'Custom Neo-Pop editorial direction, bespoke typography, and tactile 3D craft tailored strictly to your brand—never recycled templates.',
    },
    {
      index: '02',
      title: 'Full-Stack Engineering',
      detail:
        'From interactive Three.js frontends to clean APIs, databases, SEO structure, and AI workflows built cleanly under one roof.',
    },
    {
      index: '03',
      title: 'Transparent Collaboration',
      detail:
        'Direct WhatsApp and email communication, clear milestones, honest budgets starting for early founders, and zero agency jargon.',
    },
    {
      index: '04',
      title: 'Built For Real Growth',
      detail:
        'Fast loading speeds, mobile-first ergonomics, clean technical SEO, and inquiry funnels designed to convert curious visitors into clients.',
    },
  ],
};

export const PROCESS_STAGES: ProcessStage[] = [
  {
    step: '01',
    phase: 'Discover',
    timeframe: 'Week 01',
    summary:
      'We dissect your goals, audience, competitors, and technical needs to define a crisp strategy and fixed milestone roadmap.',
    deliverables: [
      { label: 'Discovery Call & Brief', tag: 'D1' },
      { label: 'Visual Moodboard & Sitemap', tag: 'D3' },
      { label: 'Fixed Scope & Timeline', tag: 'D5' },
    ],
    barStart: 0,
    barWidth: 28,
    accentColor: '#2455E8',
  },
  {
    step: '02',
    phase: 'Design',
    timeframe: 'Week 02',
    summary:
      'High-impact art direction, interactive typography, Neo-Pop color choreography, and responsive UI systems built first for real screens.',
    deliverables: [
      { label: 'Hero & Brand Direction', tag: 'D7' },
      { label: 'Full Responsive UI System', tag: 'D10' },
      { label: '3D & Motion Specification', tag: 'D12' },
    ],
    barStart: 24,
    barWidth: 30,
    accentColor: '#FF7138',
  },
  {
    step: '03',
    phase: 'Develop',
    timeframe: 'Week 03',
    summary:
      'Production TypeScript, WebGL 3D scenes, GSAP scroll choreography, backend databases, email workflows, and AI integrations wired cleanly.',
    deliverables: [
      { label: 'Frontend & 3D Engineering', tag: 'D15' },
      { label: 'Backend, DB & Automations', tag: 'D18' },
      { label: 'Staging Preview Link', tag: 'D20' },
    ],
    barStart: 50,
    barWidth: 32,
    accentColor: '#FFE58A',
  },
  {
    step: '04',
    phase: 'Deliver',
    timeframe: 'Week 04',
    summary:
      'Cross-device QA, Lighthouse speed tuning, Schema.org SEO validation, analytics verification, and confident launch handoff.',
    deliverables: [
      { label: 'Mobile & Browser QA', tag: 'D22' },
      { label: 'Technical SEO & Speed Pass', tag: 'D24' },
      { label: 'Production Launch & Guide', tag: 'D26' },
    ],
    barStart: 78,
    barWidth: 22,
    accentColor: '#2455E8',
  },
];
