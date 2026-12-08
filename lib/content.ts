import "server-only";
import { createReader } from "@keystatic/core/reader";
import { cache } from "react";
import config from "../keystatic.config";
import { L, type Locale } from "./i18n";

const reader = createReader(process.cwd(), config);

/** Drafts show while you run the site locally, never in production. */
const showDrafts = process.env.NODE_ENV === "development";

/* ---------- types handed to components ---------- */

export type Phone = { src: string; dark: boolean };
export type Project = {
  slug: string;
  title: string;
  year: string;
  cat: string;
  tags: string[];
  one: string;
  stack: string[];
  kind: "phones" | "image";
  phones: Phone[];
  cover: string | null;
  backdrop: string | null;
  web: string[];
  thumb: string;
  problem: string;
  built: string;
  role: string;
  outcome: string[];
  links: { label: string; href: string }[];
};

export type Site = Awaited<ReturnType<typeof getSite>>;
export type HomeData = Awaited<ReturnType<typeof getHome>>;
export type PostMeta = {
  slug: string;
  date: string;
  title: string;
  summary: string;
  /** The language this version is written in (may differ from the page language). */
  lang: Locale;
  draft: boolean;
  cover: string | null;
  minutes: number;
};

/* ---------- raw reads, cached per request/build ---------- */

const rawProjects = cache(async () => {
  const all = await reader.collections.projects.all();
  return all.filter((p) => showDrafts || !p.entry.draft);
});
const rawHome = cache(() => reader.singletons.home.readOrThrow());
const rawSite = cache(() => reader.singletons.site.readOrThrow());
const rawPosts = cache(async () => {
  const all = await reader.collections.posts.all({ resolveLinkedFiles: true });
  return all.filter((p) => showDrafts || !p.entry.draft);
});

/* ---------- projects ---------- */

type RawProject = Awaited<ReturnType<typeof rawProjects>>[number];

function toProject({ slug, entry: e }: RawProject, lang: Locale): Project {
  const phones =
    e.cover.discriminant === "phones"
      ? e.cover.value.shots.filter((s) => s.image).map((s) => ({ src: s.image!, dark: s.dark }))
      : [];
  const cover = e.cover.discriminant === "image" ? e.cover.value.image : null;
  const backdrop = e.cover.discriminant === "phones" ? e.cover.value.backdrop : null;
  return {
    slug,
    title: e.title,
    year: e.year,
    cat: L(e.category, lang),
    tags: [...e.tags],
    one: L(e.summary, lang),
    stack: [...e.stack],
    kind: e.cover.discriminant,
    phones,
    cover,
    backdrop,
    web: e.web.filter((w): w is string => !!w),
    thumb: phones[0]?.src ?? cover ?? "",
    problem: L(e.problem, lang),
    built: L(e.built, lang),
    role: L(e.role, lang),
    outcome: e.outcome.map((o) => L(o, lang)).filter(Boolean),
    links: e.links.filter((l) => l.label && l.href).map((l) => ({ label: l.label, href: l.href! })),
  };
}

/** Every published project, in the order of the All projects list. */
export const getProjects = cache(async (lang: Locale) => {
  const [raw, home] = await Promise.all([rawProjects(), rawHome()]);
  const bySlug = new Map(raw.map((p) => [p.slug, p]));
  let ordered: RawProject[];
  if (home.indexMode === "manual") {
    const listed = home.indexList.map((s) => (s ? bySlug.get(s) : undefined)).filter((p): p is RawProject => !!p);
    const rest = raw.filter((p) => !listed.includes(p));
    ordered = [...listed, ...rest.sort(byYearDesc)];
  } else {
    ordered = [...raw].sort(byYearDesc);
  }
  return ordered.map((p) => toProject(p, lang));
});

const byYearDesc = (a: RawProject, b: RawProject) =>
  b.entry.year.localeCompare(a.entry.year) || a.entry.title.localeCompare(b.entry.title);

export async function getProject(slug: string, lang: Locale) {
  const all = await getProjects(lang);
  const i = all.findIndex((p) => p.slug === slug);
  if (i < 0) return null;
  return { project: all[i], next: all[(i + 1) % all.length] };
}

/* ---------- articles ---------- */

type RawPost = Awaited<ReturnType<typeof rawPosts>>[number];

function wordCount(node: unknown): number {
  let n = 0;
  const walk = (x: { type?: string; attributes?: { content?: unknown }; children?: unknown[] }) => {
    if ((x.type === "text" || x.type === "code" || x.type === "fence") && typeof x.attributes?.content === "string")
      n += x.attributes.content.split(/\s+/).filter(Boolean).length;
    x.children?.forEach((c) => walk(c as typeof x));
  };
  walk(node as Parameters<typeof walk>[0]);
  return n;
}

/** Which version of a post to show for a page language, or null if it has no version at all. */
function pickVersion(p: RawPost, lang: Locale) {
  const other: Locale = lang === "en" ? "pt" : "en";
  for (const l of [lang, other]) {
    const v = p.entry[l];
    if (v.title) return { lang: l, v };
  }
  return null;
}

function toMeta(p: RawPost, lang: Locale): PostMeta | null {
  const pick = pickVersion(p, lang);
  if (!pick) return null;
  return {
    slug: p.slug,
    date: p.entry.date,
    title: pick.v.title,
    summary: pick.v.summary,
    lang: pick.lang,
    draft: p.entry.draft,
    cover: p.entry.cover,
    minutes: Math.max(1, Math.round(wordCount(pick.v.body.node) / 220)),
  };
}

export const getPosts = cache(async (lang: Locale) => {
  const raw = await rawPosts();
  return raw
    .map((p) => toMeta(p, lang))
    .filter((p): p is PostMeta => !!p)
    .sort((a, b) => b.date.localeCompare(a.date));
});

export async function getPost(slug: string, lang: Locale) {
  const raw = (await rawPosts()).find((p) => p.slug === slug);
  if (!raw) return null;
  const meta = toMeta(raw, lang);
  const pick = pickVersion(raw, lang);
  if (!meta || !pick) return null;
  const all = await getPosts(lang);
  const i = all.findIndex((p) => p.slug === slug);
  const next = all.length > 1 ? all[(i + 1) % all.length] : null;
  return { meta, node: pick.v.body.node, next };
}

/* ---------- singletons ---------- */

export const getSite = cache(async (lang: Locale) => {
  const s = await rawSite();
  return {
    name: s.name,
    shortName: s.shortName,
    email: s.email,
    github: s.github,
    linkedin: s.linkedin,
    resume: s.resumeFile || s.resumeUrl || null,
    seoTitle: L(s.seoTitle, lang),
    seoDescription: L(s.seoDescription, lang),
    photo: s.photo,
    aboutIntro: L(s.aboutIntro, lang),
    aboutMore: L(s.aboutMore, lang),
    jobs: s.jobs.map((j) => ({ title: L(j.title, lang), org: j.org, items: j.items.map((i) => L(i, lang)) })),
    facts: s.facts.map((f) => ({ k: L(f.k, lang), v: L(f.v, lang) })),
    stack: s.stack.map((g) => ({ k: L(g.k, lang), v: g.v })),
    contactTitle: L(s.contactTitle, lang),
  };
});

export const getHome = cache(async (lang: Locale) => {
  const [h, projects, posts] = await Promise.all([rawHome(), getProjects(lang), getPosts(lang)]);
  const bySlug = new Map(projects.map((p) => [p.slug, p]));
  const selected = h.selectedWork.map((s) => (s ? bySlug.get(s) : undefined)).filter((p): p is Project => !!p);
  const sections = h.sections.filter((s) => (s === "writing" ? posts.length > 0 : true));
  return {
    sections: [...new Set(sections)],
    available: h.available,
    availableText: L(h.availableText, lang),
    lede: L(h.lede, lang),
    collagePhones: h.collagePhones.filter((p) => p.image).map((p) => ({ src: p.image!, dark: p.dark })),
    collageShots: h.collageShots.filter((s): s is string => !!s),
    workTitle: L(h.workTitle, lang),
    workRange: h.workRange,
    selected,
    writingTitle: L(h.writingTitle, lang),
    posts: posts.slice(0, Math.max(0, h.writingCount ?? 5)),
    morePosts: posts.length > (h.writingCount ?? 5),
    indexTitle: L(h.indexTitle, lang),
    projects,
  };
});
