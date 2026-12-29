import demo from "@/content/demo/northwind.json";

const searchFix = demo.scopes["All regions"].friction.periods.all;

// All site copy lives here. Wording rules: DESIGN_DOC.md (portfolio folder).
// No numbers next to Red Hat work. No internal names, tools screenshots or colleagues.

export const site = {
  name: "David Ogbonnaya",
  role: "Business Systems Analyst at Red Hat",
  location: "Raleigh, NC",
  focus: "Automation, analytics and AI measurement for engineering teams",
  headline: "I build the systems behind engineering operations, and measure whether they work.",
  email: "ezidav@gmail.com",
  linkedin: "https://www.linkedin.com/in/davidogbonnaya1206",
  github: "https://github.com/ezidav",
  url: "https://ezidav.github.io",
  description:
    "David Ogbonnaya builds automation, analytics and AI measurement for engineering teams. Business Systems Analyst at Red Hat, Raleigh, NC.",
  contactLine: "Want to talk about automation, analytics or measuring AI tools?",
  loop: ["Requirements", "Build", "Test with users", "Report"],
};

export const about = [
  "I work between engineering teams and the people who rely on their data. At Red Hat I build reporting, automation and usage analytics for internal product teams, and I measure whether new tooling, AI tools included, is helping.",
  "I like the whole loop: gathering requirements, writing the code and the SQL, testing with the people who will use it, and reporting results they can act on. Outside work I build websites for small businesses and community projects.",
];

export const now = {
  when: "2024 to present",
  title: "Business Systems Analyst",
  org: "Red Hat",
  place: "Raleigh, NC",
  summary: "Automating Jira and measuring usage and productivity for internal engineering teams.",
  scope: [
    "Automating Jira governance rules in Python",
    "Measuring developer productivity",
    "Measuring whether AI tooling speeds up delivery",
    "Building usage analytics for an internal portal",
    "Tracing data quality issues in the metrics leadership uses",
  ],
  alsoNow: [
    { label: "Volunteering", text: "Griot & Grits, an open source oral history site", href: "/work/griot-and-grits/" },
    { label: "Writing", text: "Notes from All Things AI 2026", href: "/writing/all-things-ai-2026/" },
  ],
};

export type Project = {
  slug: string;
  question: string;
  result: string;
  chart?: { label: string; values: number[]; markAt: number; unit: string; before: number; after: number };
  title: string;
  kind: string;
  oneLiner: string;
  tags: string[];
  checks: string[];
  image?: { src: string; srcSet: string; alt: string; width: number; height: number };
  live?: string;
  demo?: string;
};

export const projects: Project[] = [
  {
    slug: "usage-dashboard",
    question: "Who actually uses the product, and did the search fix work?",
    result: `${searchFix.before.rate}% of searches returned no results before the week ${demo.fixWeek + 1} fix and ${searchFix.after.rate}% after it (synthetic data).`,
    // Read from the generated demo data so the card always matches the dashboard.
    chart: {
      label: "Searches with no results, by week (synthetic)",
      values: demo.scopes["All regions"].friction.noResultByWeek,
      markAt: demo.fixWeek,
      unit: "%",
      before: searchFix.before.rate,
      after: searchFix.after.rate,
    },
    title: "Usage dashboard (synthetic demo)",
    kind: "Demo · 2026",
    oneLiner: "A dashboard for an invented product, built from a raw event log through a cleaning step.",
    tags: ["SQL", "Node.js", "React", "Data visualization"],
    checks: [
      "Cleaning log reconciles raw events to clean events",
      "Every chart has a table view and keyboard access",
      "Synthetic data, labelled on every view",
    ],
    demo: "/demos/usage-dashboard/",
  },
  {
    slug: "griot-and-grits",
    question: "How does a volunteer project keep a public site reviewed and current?",
    result: "Live at griotandgrits.org. Changes come in as pull requests, and merges deploy on their own.",
    title: "Griot & Grits",
    kind: "Open source · 2025 to present",
    oneLiner: "Public website for an AI-driven oral history project. Co-built the public version, reviewed contributions, and still volunteer on the project.",
    tags: ["Next.js", "TypeScript", "Fly.io"],
    checks: [
      "Live and public at griotandgrits.org",
      "Changes come in as pull requests",
      "Deploys automatically to Fly.io through GitHub Actions",
    ],
    image: {
      src: "/img/griot-home-640.webp",
      srcSet: "/img/griot-home-640.webp 640w, /img/griot-home-960.webp 960w, /img/griot-home-1280.webp 1280w",
      alt: "Home page of griotandgrits.org: the headline 'Welcome to the Griot and Grits Project' over a still from an oral history interview.",
      width: 1280,
      height: 800,
    },
    live: "https://griotandgrits.org",
  },
  {
    slug: "wellness-home-care",
    question: "What does a small home care agency need from its website?",
    result: "Lighthouse 100 for accessibility, best practices and SEO on the home and contact pages.",
    title: "Wellness Home Care Services",
    kind: "Small business website · 2026",
    oneLiner: "Built, wrote and launched the website for a licensed Raleigh home care agency.",
    tags: ["HTML", "CSS", "JavaScript", "Netlify", "SEO"],
    checks: [
      "Lighthouse 100 for accessibility, best practices and SEO",
      "No console errors or broken links on any page",
      "Phone, tablet and desktop layouts checked",
    ],
    image: {
      src: "/img/wellness-home-640.webp",
      srcSet: "/img/wellness-home-640.webp 640w, /img/wellness-home-960.webp 960w, /img/wellness-home-1280.webp 1280w",
      alt: "Home page of wellnesshomecare.org: headline 'Professional, affordable, 24-hour care in your own home' beside a photo of a caregiver with a client.",
      width: 1280,
      height: 800,
    },
    live: "https://wellnesshomecare.org",
  },
];

export type Track = "Automation" | "Analytics & AI" | "Web & open source";
export const tracks: Track[] = ["Automation", "Analytics & AI", "Web & open source"];

// Timeline rows. Years only: start and end are calendar years (end null = present).
export type Role = {
  title: string;
  org: string;
  dates: string;
  start: number;
  end: number | null;
  kind: "Role" | "Project";
  tracks: Track[];
  href?: string;
  bullets: string[];
};

export const timeline: Role[] = [
  {
    title: "Business Systems Analyst",
    org: "Red Hat",
    dates: "2024 to present",
    start: 2024,
    end: null,
    kind: "Role",
    tracks: ["Automation", "Analytics & AI"],
    bullets: [] as string[],
  },
  {
    title: "Griot & Grits",
    org: "Open source",
    dates: "2025 to present",
    start: 2025,
    end: null,
    kind: "Project",
    tracks: ["Web & open source"],
    href: "/work/griot-and-grits/",
    bullets: [
      "Co-built the public version of the project's Next.js website with a teammate and the project lead, then reviewed and merged contributions. Still active as a volunteer.",
    ],
  },
  {
    title: "Wellness Home Care Services",
    org: "Small business website",
    dates: "2026",
    start: 2026,
    end: 2026,
    kind: "Project",
    tracks: ["Web & open source"],
    href: "/work/wellness-home-care/",
    bullets: ["Built, wrote and launched the website for a licensed Raleigh home care agency."],
  },
  {
    title: "Associate Software Engineer",
    org: "Red Hat · Open Data Hub",
    dates: "2023 to 2024",
    start: 2023,
    end: 2024,
    kind: "Role",
    tracks: ["Web & open source"],
    bullets: [] as string[],
  },
  {
    title: "Business Operations Analyst Intern",
    org: "Red Hat",
    dates: "2022",
    start: 2022,
    end: 2022,
    kind: "Role",
    tracks: ["Analytics & AI"],
    bullets: [] as string[],
  },
];

export const capabilities = [
  {
    group: "Automation",
    use: "Python jobs that enforce Jira rules and run in CI",
    items: ["Python", "Jira REST API", "GitLab CI", "GitHub Actions", "REST APIs"],
  },
  {
    group: "Analytics & measurement",
    use: "Dashboards and checks that show whether a change worked",
    items: ["SQL", "Grafana", "Apache DevLake", "Developer productivity metrics", "Data quality", "Root cause analysis", "Data visualization"],
  },
  {
    group: "AI",
    use: "Building with AI coding tools, and testing whether AI tools help before teams rely on them",
    items: ["Claude Code", "Cursor", "LLM APIs", "Prompt engineering", "Model Context Protocol", "RAG", "AI tool evaluation"],
  },
  {
    group: "Web",
    use: "Public sites that pass accessibility checks",
    items: ["Next.js", "TypeScript", "React", "HTML & CSS", "Accessibility (WCAG 2.2 AA)", "SEO"],
  },
  {
    group: "Analysis & delivery",
    use: "Turning a request into something a team signs off on",
    items: ["Requirements gathering", "User stories & acceptance criteria", "User acceptance testing", "Agile, Scrum & Kanban", "Documentation"],
  },
];

export const education = {
  degree: "B.S., Management Information Systems",
  school: "University of North Carolina at Charlotte",
  year: "2023",
  minors: "Minor in Operations & Supply Chain Management",
};

export const experience = [
  {
    title: "Business Systems Analyst",
    org: "Red Hat",
    dates: "2024 to present",
    bullets: [
      "Automated Jira governance rules across several engineering projects with Python and the Jira REST API, running in GitLab CI, and took the work through user acceptance testing with the teams who use it.",
      "Built developer productivity measurement in Grafana, SQL and Apache DevLake that leadership used to judge whether AI tooling was speeding up delivery.",
      "Built the first usage analytics for an internal product portal, including identity matching across systems so results could be read by role.",
      "Traced data quality issues in the metrics leadership uses, and documented each finding with its fix.",
      "Built an AI-assisted evaluator that suggests the right parent initiative for orphaned work items, using LLM APIs and prompt engineering.",
    ],
  },
  {
    title: "Associate Software Engineer",
    org: "Red Hat · Open Data Hub",
    dates: "2023 to 2024",
    bullets: [
      "Worked on the Open Data Hub website (built with Jekyll), its documentation and its community updates.",
      "Restructured technical documentation into task-based guides and built a self-service resource catalog.",
    ],
  },
  {
    title: "Business Operations Analyst Intern",
    org: "Red Hat",
    dates: "2022",
    bullets: [
      "Combined finance, vendor and facilities data into a site conditions dashboard used to prioritize capital decisions, and designed an asset database that removed duplicate records.",
    ],
  },
];

export const openSource = [
  {
    title: "Griot & Grits website",
    when: "2026",
    text: "Reviewed and merged three pull requests from other contributors, including one that moved the site's images to a content delivery network and one that added a guide for contributing videos.",
    href: "https://github.com/griot-and-grits/gng-web/pulls?q=is%3Apr+reviewed-by%3Aezidav",
    linkLabel: "See the reviews",
  },
  {
    title: "Red Hat AI documentation repository",
    when: "2025",
    text: "Wrote a short contributing guide for a public repository of Red Hat AI documentation templates and best practices, and reviewed and merged pull requests that set up its README and structure.",
    href: "https://github.com/pulls?q=is%3Apr+repo%3Ared-hat-data-services%2FRHAICIC+involves%3Aezidav",
    linkLabel: "See the pull requests",
  },
  {
    title: "Open Data Hub website",
    when: "2023",
    text: "Updated the public website: homepage content for new features, a blog post announcing the Data Science Pipelines documentation, and formatting fixes.",
    href: "https://github.com/opendatahub-io/opendatahub.io/pulls?q=is%3Apr+author%3Aezidav",
    linkLabel: "See the pull requests",
  },
  {
    title: "Open Data Hub community",
    when: "2023",
    text: "Updated the community calendar, and opened an issue to review the community repository's content so it stays current.",
    href: "https://github.com/opendatahub-io/opendatahub-community/issues?q=author%3Aezidav",
    linkLabel: "See the issue",
  },
];

export const certifications = [
  {
    name: "Model Context Protocol: Advanced Topics",
    issuer: "Anthropic",
    date: "Feb 2026",
    href: "https://verify.skilljar.com/c/8ypddo5rjudr",
  },
  {
    name: "Introduction to Model Context Protocol",
    issuer: "Anthropic",
    date: "Feb 2026",
    href: "https://verify.skilljar.com/c/i5sij8m69nxh",
  },
  {
    name: "Intro to AI Agents and Agentic AI",
    issuer: "Udemy",
    date: "Feb 2026",
    href: "https://www.udemy.com/certificate/UC-cdbc09d5-3830-4366-b676-ddf20ad050b0/",
  },
  { name: "Agentic AI Training (RAG, multi-tool orchestration)", issuer: "Red Hat", date: "Jan 2026" },
];

export const recognition = [
  "Red Hat AI 3.0 Release Contribution Award",
  "Open Source Contribution Recognition Badge, Red Hat Open Source Program Office",
];

export type Writing = {
  slug: string;
  title: string;
  kind: string;
  summary: string;
  description: string;
  conference: string;
  place: string;
  dates: string;
  readTime: string;
  sourceUrl: string;
};

// The essay body lives in content/writing/<slug>.md; edit wording there.
export const writing: Writing[] = [
  {
    slug: "all-things-ai-2026",
    title: "All Things AI 2026: Moving from Curiosity to Clarity",
    kind: "Essay · March 2026",
    summary:
      "What I took from two days at All Things AI: AI champions, agent-first tooling, governing agents in production, and typed Python for AI-written code.",
    description:
      "Notes from All Things AI 2026 in Durham, NC: AI champions, agent-first tooling, owning inference, MCP governance and typed Python for AI-written code.",
    conference: "All Things AI Conference",
    place: "Durham, NC",
    dates: "March 23 to 24, 2026",
    readTime: "10 min read",
    sourceUrl: "https://allthingsai.org/sessions",
  },
];

// Red Hat rows in the timeline reuse the experience bullets, so wording lives in one place.
// A renamed role must fail the build, not ship an empty row.
for (const row of timeline) {
  if (row.kind !== "Role") continue;
  const match = experience.find((e) => e.title === row.title);
  if (!match) throw new Error(`No experience entry for timeline row "${row.title}"`);
  row.bullets = match.bullets;
}
