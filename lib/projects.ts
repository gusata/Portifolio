export type Phone = { src: string; dark: boolean };
export type ProjectLink = { label: string; href: string };

export type Project = {
  slug: string;
  featured?: boolean;
  title: string;
  year: string;
  cat: string;
  tags: string[];
  one: string;
  stack: string[];
  kind: "phones" | "image";
  phones?: Phone[];
  cover?: string;
  backdrop?: string;
  web?: string[];
  thumb: string;
  problem: string;
  built: string;
  role: string;
  outcome: string[];
  links: ProjectLink[];
};

const A = "/assets/";

export const projects: Project[] = [
  {
    slug: "workoutpro",
    featured: true,
    title: "WorkoutPro",
    year: "2026",
    cat: "Web · Mobile",
    tags: ["WEB", "ANDROID", "WEAR OS"],
    one: "A local-first workout planner and tracker for web, Android and Wear OS.",
    stack: ["Next.js", "React", "TypeScript", "Capacitor", "Supabase", "Vitest", "Playwright"],
    kind: "phones",
    phones: [
      { src: A + "wp-1.png", dark: false },
      { src: A + "wp-2.png", dark: true },
      { src: A + "wp-3.png", dark: false },
    ],
    thumb: A + "wp-1.png",
    problem:
      "Most workout apps want an account, a subscription and a signal before they let you log a set. In a basement gym, none of those are guaranteed.",
    built:
      "A planner where you build routines, log sets, run rest timers and follow progress with charts, personal records and volume per muscle. Data stays on the device and syncs through Supabase only if you opt in.",
    role: "Solo — product, design and full-stack engineering across web, Android and Wear OS.",
    outcome: [
      "Works fully offline on web, Android and Wear OS",
      "Optional cloud sync with Supabase, guarded by security tests on database access rules",
      "Vitest unit tests and Playwright visual regression in CI",
    ],
    links: [
      { label: "Live", href: "#" },
      { label: "Play Store", href: "#" },
      { label: "GitHub", href: "#" },
    ],
  },
  {
    slug: "ghosty",
    featured: true,
    title: "Ghosty",
    year: "2026",
    cat: "Desktop",
    tags: ["DESKTOP", "WINDOWS", "RUST"],
    one: "A Windows edge panel that opens on hover — media, focus, launcher and clipboard in one place.",
    stack: ["Tauri 2", "Rust", "TypeScript"],
    kind: "image",
    cover: A + "ghosty.png",
    thumb: A + "ghosty.png",
    problem:
      "Windows scatters the small things — volume, a focus timer, the file you need in a minute — across menus, tray icons and the taskbar.",
    built:
      "A panel that lives on the edge of the screen and opens when you hover over it: volume and media controls, a focus timer, an app launcher, a clipboard shelf, a pocket for files and an animated mascot. Optional integrations surface GitHub, Vercel and Google Workspace.",
    role: "Solo — design and engineering.",
    outcome: [
      "Native window behaviour from a Rust core with a TypeScript UI",
      "Signed auto-updates",
      "Optional GitHub, Vercel and Google Workspace integrations",
    ],
    links: [{ label: "GitHub", href: "#" }],
  },
  {
    slug: "shelf",
    featured: true,
    title: "Shelf",
    year: "2026",
    cat: "Mobile · Desktop",
    tags: ["IOS", "ANDROID", "DESKTOP"],
    one: "An EPUB and PDF reader for iOS, Android and desktop from a single codebase.",
    stack: ["React", "Vite", "TypeScript", "Capacitor"],
    kind: "phones",
    phones: [
      { src: A + "shelf-1.png", dark: false },
      { src: A + "shelf-2.png", dark: false },
      { src: A + "shelf-3.png", dark: false },
    ],
    web: [A + "shelf-web-1.png", A + "shelf-web-2.png", A + "shelf-web-3.png"],
    thumb: A + "shelf-1.png",
    problem:
      "Good ebook readers are locked to a store, a platform or a format — and free public-domain books are scattered across sites that are hard to read on a phone.",
    built:
      "A reader with its own engine and a realistic page-turn animation, on-device PDF-to-EPUB conversion, and a catalogue of free books from Wikisource, Standard Ebooks and Project Gutenberg. Optional sync keeps books and reading progress aligned across devices.",
    role: "Solo — design and engineering.",
    outcome: [
      "One codebase shipping to iOS, Android and desktop",
      "PDF-to-EPUB conversion runs entirely on the device",
      "Three public-domain libraries in a single catalogue",
    ],
    links: [
      { label: "Live", href: "#" },
      { label: "GitHub", href: "#" },
    ],
  },
  {
    slug: "necromante",
    featured: true,
    title: "Necromante",
    year: "2026",
    cat: "Mobile game",
    tags: ["GAME", "MOBILE", "PIXEL ART"],
    one: "A pixel-art roguelite defense game where every enemy you kill joins your army.",
    stack: ["TypeScript", "Phaser 3", "Capacitor"],
    kind: "phones",
    phones: [{ src: A + "necromante.png", dark: true }],
    backdrop: A + "necromante.png",
    thumb: A + "necromante.png",
    problem:
      "Defense games usually ask you to place towers and wait. I wanted one input that is attack, defense and score at the same time.",
    built:
      "The necromancer never leaves the altar. You drag a circle across the field, and every enemy that dies inside it rises as undead to fight for you — the army is your shield, your ammunition and your score.",
    role: "Solo — game design, code, and procedural art and audio.",
    outcome: ["All art, sound and music generated in code", "Shipped to mobile with Capacitor"],
    links: [{ label: "Play Store", href: "#" }],
  },
  {
    slug: "sinal",
    featured: true,
    title: "Sinal",
    year: "2026",
    cat: "Mobile game",
    tags: ["GAME", "MOBILE", "NARRATIVE"],
    one: "A narrative idle game about the last radio operator at the end of the world.",
    stack: ["TypeScript", "Vite", "DOM", "Capacitor"],
    kind: "phones",
    phones: [{ src: A + "sinal.png", dark: true }],
    backdrop: A + "sinal.png",
    thumb: A + "sinal.png",
    problem: "Idle games are usually about numbers going up. I wanted the numbers to serve a story.",
    built:
      "You point an antenna at the sky — something is transmitting. Upgrade antennas, filter the noise and decode messages; each upgrade brings you closer to understanding what is out there.",
    role: "Solo — writing, design and code.",
    outcome: ["No UI framework — plain DOM and TypeScript", "Story progression tied directly to idle upgrades"],
    links: [{ label: "Play Store", href: "#" }],
  },
  {
    slug: "find-the-frawgy",
    featured: true,
    title: "Find the Frawgy",
    year: "2026",
    cat: "Web · Interactive",
    tags: ["WEB", "GAME", "ART"],
    one: "An interactive art portfolio that opens with a daily hidden-object challenge.",
    stack: ["Next.js", "React", "TypeScript"],
    kind: "phones",
    phones: [
      { src: A + "frawgy-1.png", dark: false },
      { src: A + "frawgy-2.png", dark: false },
    ],
    web: [A + "frawgy-web-1.png", A + "frawgy-web-2.png", A + "frawgy-web-3.png"],
    thumb: A + "frawgy-1.png",
    problem: "Art portfolios are usually a grid you scroll past. I wanted visitors to come back tomorrow.",
    built:
      "The home page drops you into a procedural scene: find the hidden Frawgy and unlock a collectible card. Cards fill an album and a mural, and unlock achievements and a hidden archive. The same day always generates the same challenge.",
    role: "Solo — concept, design and engineering.",
    outcome: [
      "Deterministic daily challenge seeded by date",
      "Responsive from mobile to a desktop layout with a side menu",
    ],
    links: [{ label: "Live", href: "#" }],
  },
  {
    slug: "one-pixel",
    title: "ONE PIXEL",
    year: "2026",
    cat: "Mobile game",
    tags: ["GAME", "MOBILE", "ARCADE"],
    one: "A minimalist survival arcade where you are a single pixel.",
    stack: ["Defold", "Lua"],
    kind: "phones",
    phones: [
      { src: A + "onepixel-1.png", dark: true },
      { src: A + "onepixel-2.png", dark: true },
    ],
    thumb: A + "onepixel-1.png",
    problem: "Arcade games keep piling on mechanics. I wanted to see how far one pixel and one rule could go.",
    built:
      "Dodge procedurally generated obstacles and build combos with near misses while the camera zooms out and the world opens up. Includes a daily challenge, collectible skins and rare events.",
    role: "Solo — design and code.",
    outcome: ["Procedural obstacle generation", "Daily challenge, skins and rare events"],
    links: [{ label: "Play Store", href: "#" }],
  },
  {
    slug: "leia",
    title: "LEIA",
    year: "2023",
    cat: "Web · AI",
    tags: ["WEB", "AI"],
    one: "An AI code documentation tool — 1st place at the 57th Excute.",
    stack: ["React", "JavaScript", "AI"],
    kind: "image",
    cover: A + "leia.png",
    thumb: A + "leia.png",
    problem: "Documentation is the first thing cut when a deadline lands, and the last thing anyone trusts.",
    built:
      "A React app that reads source code and generates documentation with AI, built as a team project at ETEC Jorge Street.",
    role: "Team project — front end in React.",
    outcome: ["1st place at the 57th Excute"],
    links: [{ label: "GitHub", href: "https://github.com/gusata/LEIA" }],
  },
];

export const featured = projects.filter((p) => p.featured);

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug);
}

export function nextProject(slug: string) {
  const i = Math.max(0, projects.findIndex((p) => p.slug === slug));
  return projects[(i + 1) % projects.length];
}

export const tools = [
  { k: "Languages", v: "TypeScript, JavaScript, Python, PHP, Rust, Lua" },
  { k: "Front end", v: "React, Next.js, Vue 3, Quasar, Vite" },
  { k: "Back end", v: "Laravel, FastAPI, Node.js, Supabase, WebSockets, WebRTC, S3" },
  { k: "Mobile & desktop", v: "Capacitor, Android, Wear OS, Tauri 2" },
  { k: "AI & vision", v: "OpenCV, MediaPipe, OCR, AI coding agents" },
  { k: "Games", v: "Phaser 3, Defold" },
  { k: "Quality", v: "Vitest, Playwright, CI, technical documentation" },
];
