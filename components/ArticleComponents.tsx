/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { MDXComponents } from "mdx/types";
import type { ComponentProps, ReactNode } from "react";
import { getProject } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { IPhone as Phone } from "./IPhone";

type Resolve = (src: string | undefined | null) => string | undefined;

/** Components an article can use. Built per article so image names resolve to its uploads. */
export function articleComponents(lang: Locale, resolve: Resolve): MDXComponents {
  function Img({ src, alt, title }: ComponentProps<"img">) {
    // Markdown images sit inside paragraphs, so this cannot be a <figure>.
    return (
      <span className="figure">
        <img src={resolve(typeof src === "string" ? src : undefined)} alt={alt ?? ""} loading="lazy" />
        {title && <span className="caption">{title}</span>}
      </span>
    );
  }

  function A({ href = "", children, ...rest }: ComponentProps<"a">) {
    const external = /^https?:\/\//.test(href);
    return (
      <a href={href} target={external ? "_blank" : undefined} rel={external ? "noopener" : undefined} {...rest}>
        {children}
      </a>
    );
  }

  /** `<IPhone src="tela.png" dark caption="..." />` */
  function IPhone({ src, dark = false, alt = "", caption }: { src: string; dark?: boolean; alt?: string; caption?: string }) {
    return (
      <span className="mdx-iphone">
        <span className="mdx-iphone-frame">
          <Phone src={resolve(src) ?? src} dark={dark} alt={alt} />
        </span>
        {caption && <span className="caption">{caption}</span>}
      </span>
    );
  }

  /** `<Callout type="tip" title="Dica">texto</Callout>` — type: note | tip | warning */
  function Callout({ type = "note", title, children }: { type?: "note" | "tip" | "warning"; title?: string; children: ReactNode }) {
    const icon = type === "warning" ? "!" : type === "tip" ? "✦" : "i";
    return (
      <aside className={`callout callout-${type}`}>
        <span className="callout-icon" aria-hidden="true">
          {icon}
        </span>
        <div className="callout-body">
          {title && <strong className="callout-title">{title}</strong>}
          {children}
        </div>
      </aside>
    );
  }

  /** `<YouTube id="dQw4w9WgXcQ" title="..." />` (aceita o link inteiro também) */
  function YouTube({ id, title = "YouTube" }: { id: string; title?: string }) {
    const vid = id.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/)?.[1] ?? id;
    return (
      <span className="mdx-video">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${vid}`}
          title={title}
          loading="lazy"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </span>
    );
  }

  /** `<Gallery>` com imagens Markdown dentro, ou `<Gallery images={["a.png","b.png"]} />` */
  function Gallery({ images, children }: { images?: string[]; children?: ReactNode }) {
    return (
      <div className="mdx-gallery">
        {images?.map((src, i) => (
          <Img key={i} src={src} alt="" />
        ))}
        {children}
      </div>
    );
  }

  /** `<ProjectCard slug="shelf" />` — card de um projeto do portfólio. */
  async function ProjectCard({ slug }: { slug: string }) {
    const r = await getProject(slug, lang);
    if (!r) return null;
    const p = r.project;
    return (
      <Link href={`/${lang}/work/${p.slug}`} className="mdx-project">
        <span className="mdx-project-media">{p.thumb && <img src={p.thumb} alt="" />}</span>
        <span className="mdx-project-text">
          <span className="mono">
            {p.cat} · {p.year}
          </span>
          <span className="mdx-project-title">{p.title} ↗</span>
          <span className="mdx-project-one">{p.one}</span>
        </span>
      </Link>
    );
  }

  return {
    img: Img,
    a: A,
    IPhone,
    Callout,
    YouTube,
    Gallery,
    ProjectCard,
  };
}
