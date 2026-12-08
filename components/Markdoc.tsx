/* eslint-disable @next/next/no-img-element */
import Markdoc, { type Node } from "@markdoc/markdoc";
import React from "react";

// Headings get ids so they can be linked to.
const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

function Heading({ id, level, children }: { id: string; level: number; children: React.ReactNode }) {
  const Tag = `h${Math.min(Math.max(level, 2), 4)}` as "h2" | "h3" | "h4";
  return <Tag id={id}>{children}</Tag>;
}

function Fence({ content, language }: { content: string; language?: string }) {
  return (
    <pre data-language={language || undefined}>
      <code>{content}</code>
    </pre>
  );
}

function Img({ src, alt, title }: { src: string; alt?: string; title?: string }) {
  return (
    // Images sit inside paragraphs in Markdown, so this cannot be a <figure>.
    <span className="figure">
      <img src={src} alt={alt ?? ""} loading="lazy" />
      {title && <span className="caption">{title}</span>}
    </span>
  );
}

function A({ href, title, children }: { href: string; title?: string; children: React.ReactNode }) {
  const external = /^https?:\/\//.test(href);
  return (
    <a href={href} title={title} target={external ? "_blank" : undefined} rel={external ? "noopener" : undefined}>
      {children}
    </a>
  );
}

const config = {
  nodes: {
    heading: {
      render: "Heading",
      attributes: { level: { type: Number }, id: { type: String } },
      transform(node: Node, cfg: Parameters<typeof Markdoc.transform>[1]) {
        const children = node.transformChildren(cfg ?? {});
        const text = children.filter((c) => typeof c === "string").join(" ");
        return new Markdoc.Tag("Heading", { level: node.attributes.level, id: slugify(text) }, children);
      },
    },
    fence: { render: "Fence", attributes: { content: { type: String }, language: { type: String } } },
    image: { render: "Img", attributes: { src: { type: String }, alt: { type: String }, title: { type: String } } },
    link: { render: "A", attributes: { href: { type: String }, title: { type: String } } },
  },
};

export function MarkdocBody({ node }: { node: Node }) {
  const tree = Markdoc.transform(node, config);
  return <>{Markdoc.renderers.react(tree, React, { components: { Heading, Fence, Img, A } })}</>;
}
