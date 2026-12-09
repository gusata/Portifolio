import "server-only";
import { createReader } from "@keystatic/core/reader";
import fs from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import config from "../keystatic.config";
import { L, type Locale } from "./i18n";
import { countWords, makeImageResolver, splitFrontmatter, type Frontmatter } from "./mdx";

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
const rawPosts = cache(() => reader.collections.posts.all({ resolveLinkedFiles: true }));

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

/** One language of an article, with the file's frontmatter filling empty fields. */
export type PostVersion = {
  lang: Locale;
  title: string;
  summary: string;
  body: string;
  format: "md" | "mdx";
  frontmatter: Frontmatter;
};

type LoadedPost = {
  slug: string;
  date: string;
  draft: boolean;
  toc: boolean;
  cover: string | null;
  images: Record<string, string>;
  versions: Partial<Record<Locale, PostVersion>>;
};

const FILES_DIR = "content/writing-files";
const FILES_PUBLIC = "/writing-files/";

async function loadVersion(slug: string, lang: Locale, v: RawPost["entry"]["en"]): Promise<PostVersion | null> {
  let body = v.body ?? "";
  let format: "md" | "mdx" = "mdx";
  let frontmatter: Frontmatter = {};
  if (v.file) {
    const rel = v.file.startsWith(FILES_PUBLIC) ? v.file.slice(FILES_PUBLIC.length) : v.file.replace(/^\/+/, "");
    const raw = await fs.readFile(path.join(process.cwd(), FILES_DIR, rel), "utf8").catch(() => {
      throw new Error(`Artigo ${slug} (${lang}): arquivo ${v.file} não encontrado.`);
    });
    format = /\.mdx$/i.test(rel) ? "mdx" : "md";
    const split = splitFrontmatter(raw);
    frontmatter = split.data;
    body = split.body;
  }
  const title = v.title || frontmatter.title || "";
  if (!title) return null;
  return { lang, title, summary: v.summary || frontmatter.summary || "", body, format, frontmatter };
}

const today = new Date().toISOString().slice(0, 10);
const imageKey = (name: string) => name.split(/[\\/]/).pop()!.trim().toLowerCase();

const loadedPosts = cache(async (): Promise<LoadedPost[]> => {
  const raw = await rawPosts();
  const out = await Promise.all(
    raw.map(async ({ slug, entry: e }) => {
      const [en, pt] = await Promise.all([loadVersion(slug, "en", e.en), loadVersion(slug, "pt", e.pt)]);
      const versions: LoadedPost["versions"] = {};
      if (en) versions.en = en;
      if (pt) versions.pt = pt;
      const fms = [en?.frontmatter, pt?.frontmatter].filter((f): f is Frontmatter => !!f);
      const images: Record<string, string> = {};
      for (const im of e.images) if (im.name && im.image) images[imageKey(im.name)] = im.image;
      const resolve = makeImageResolver(images);
      const fmCover = fms.find((f) => f.cover)?.cover;
      return {
        slug,
        date: e.date || fms.find((f) => f.date)?.date || today,
        draft: e.draft || fms.some((f) => f.draft === true),
        toc: e.toc,
        cover: e.cover || (fmCover ? (resolve(fmCover) ?? null) : null),
        images,
        versions,
      };
    }),
  );
  return out.filter((p) => showDrafts || !p.draft);
});

/** Which version of a post to show for a page language, or null if it has no version at all. */
function pickVersion(p: LoadedPost, lang: Locale) {
  return p.versions[lang] ?? p.versions[lang === "en" ? "pt" : "en"] ?? null;
}

function toMeta(p: LoadedPost, lang: Locale): PostMeta | null {
  const v = pickVersion(p, lang);
  if (!v) return null;
  return {
    slug: p.slug,
    date: p.date,
    title: v.title,
    summary: v.summary,
    lang: v.lang,
    draft: p.draft,
    cover: p.cover,
    minutes: Math.max(1, Math.round(countWords(v.body) / 220)),
  };
}

export const getPosts = cache(async (lang: Locale) => {
  const all = await loadedPosts();
  return all
    .map((p) => toMeta(p, lang))
    .filter((p): p is PostMeta => !!p)
    .sort((a, b) => b.date.localeCompare(a.date));
});

export async function getPost(slug: string, lang: Locale) {
  const post = (await loadedPosts()).find((p) => p.slug === slug);
  if (!post) return null;
  const meta = toMeta(post, lang);
  const version = pickVersion(post, lang);
  if (!meta || !version) return null;
  const all = await getPosts(lang);
  const i = all.findIndex((p) => p.slug === slug);
  const next = all.length > 1 ? all[(i + 1) % all.length] : null;
  return { meta, version, images: post.images, showToc: post.toc, next };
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
    shareImage: s.shareImage,
    photo: s.photo,
    aboutIntro: L(s.aboutIntro, lang),
    aboutMore: L(s.aboutMore, lang),
    jobs: s.jobs.map((j) => ({
      title: L(j.title, lang),
      org: j.org,
      period: L(j.period, lang),
      items: j.items.map((i) => L(i, lang)),
    })),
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
