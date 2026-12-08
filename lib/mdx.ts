import "server-only";
import { evaluate } from "@mdx-js/mdx";
import rehypeShiki from "@shikijs/rehype";
import type { Element, Root as HastRoot } from "hast";
import yaml from "js-yaml";
import type { MDXComponents } from "mdx/types";
import * as runtime from "react/jsx-runtime";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import { visit } from "unist-util-visit";

export type Frontmatter = {
  title?: string;
  summary?: string;
  description?: string;
  date?: string;
  cover?: string;
  draft?: boolean;
};

export type TocItem = { id: string; text: string; depth: 2 | 3 };

/** Split a leading `---` YAML block from the text. */
export function splitFrontmatter(source: string): { data: Frontmatter; body: string } {
  const m = source.match(/^﻿?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  if (!m) return { data: {}, body: source };
  let data: Frontmatter = {};
  try {
    const parsed = yaml.load(m[1]);
    if (parsed && typeof parsed === "object") data = parsed as Frontmatter;
  } catch {
    // Not YAML (e.g. a horizontal rule at the top): treat it as content.
    return { data: {}, body: source };
  }
  if (data.date && (data.date as unknown) instanceof Date) data.date = (data.date as unknown as Date).toISOString().slice(0, 10);
  if (!data.summary && data.description) data.summary = data.description;
  return { data, body: source.slice(m[0].length) };
}

export function countWords(text: string) {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

const basename = (p: string) => decodeURIComponent(p.split(/[?#]/)[0].split(/[\\/]/).pop() ?? "").toLowerCase();

/** Resolves a relative image path from a .md file to an uploaded image's URL. */
export function makeImageResolver(images: Record<string, string>) {
  return (src: string | undefined | null): string | undefined => {
    if (!src) return undefined;
    if (/^(https?:)?\/\//.test(src) || src.startsWith("/") || src.startsWith("data:")) return src;
    return images[basename(src)] ?? src;
  };
}

/** Rewrites <img src> through the resolver and warns about missing images. */
function rehypeImages(resolve: (s: string) => string | undefined, where: string) {
  return () => (tree: HastRoot) => {
    visit(tree, "element", (node: Element) => {
      if (node.tagName !== "img" || typeof node.properties.src !== "string") return;
      const before = node.properties.src;
      const after = resolve(before) ?? before;
      if (after === before && !/^(https?:)?\/\/|^\/|^data:/.test(before))
        console.warn(`[artigos] ${where}: imagem "${before}" não encontrada em "Imagens do artigo".`);
      node.properties.src = after;
    });
  };
}

/** Collects h2/h3 (after rehype-slug gave them ids) for the index. */
function rehypeToc(out: TocItem[]) {
  return () => (tree: HastRoot) => {
    visit(tree, "element", (node: Element) => {
      const id = node.properties.id;
      // The footnotes section has its own heading; keep it out of the index.
      if ((node.tagName === "h2" || node.tagName === "h3") && typeof id === "string" && !id.startsWith("footnote")) {
        out.push({ id, text: textOf(node), depth: node.tagName === "h2" ? 2 : 3 });
      }
    });
  };
}

function textOf(node: Element | HastRoot): string {
  let s = "";
  visit(node, "text", (t: { value: string }) => {
    s += t.value;
  });
  return s.trim();
}

/** Marks code blocks with their language, shown as a small label. */
const languageLabel = {
  pre(this: { options: { lang: string } }, node: Element) {
    const lang = this.options.lang;
    if (lang && lang !== "text" && lang !== "plaintext") node.properties["data-language"] = lang;
  },
};

export type CompiledArticle = {
  Content: (props: { components?: MDXComponents }) => React.ReactElement;
  toc: TocItem[];
};

/**
 * Compiles article text. `.md` files are read as plain Markdown (no JSX), editor text and
 * `.mdx` files as MDX. Errors name the article, so a broken file is easy to find.
 */
export async function compileArticle(
  body: string,
  opts: { format: "md" | "mdx"; images: Record<string, string>; where: string; lang: "en" | "pt" },
): Promise<CompiledArticle> {
  const toc: TocItem[] = [];
  const resolve = makeImageResolver(opts.images);
  try {
    const mod = await evaluate(body, {
      ...runtime,
      format: opts.format,
      development: false,
      remarkPlugins: [remarkGfm],
      remarkRehypeOptions:
        opts.lang === "pt"
          ? { footnoteLabel: "Notas", footnoteBackLabel: "Voltar ao texto" }
          : { footnoteLabel: "Notes", footnoteBackLabel: "Back to text" },
      rehypePlugins: [
        rehypeSlug,
        rehypeToc(toc),
        rehypeImages(resolve, opts.where),
        [
          rehypeShiki,
          {
            themes: { light: "github-light", dark: "github-dark" },
            defaultColor: false,
            fallbackLanguage: "text",
            transformers: [languageLabel],
          },
        ],
      ],
    });
    return { Content: mod.default as CompiledArticle["Content"], toc };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Erro no artigo ${opts.where}: ${msg}`);
  }
}
