"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useLayoutEffect, useRef, type MouseEvent } from "react";
import { captureRect, EASE, motionStore, reducedMotion, setupReveals } from "@/lib/motion";
import type { Project } from "@/lib/content";
import type { Dict, Locale } from "@/lib/i18n";
import { IPhone } from "./IPhone";
import { ProjectMedia } from "./ProjectMedia";

type Props = { p: Project; next: Project; lang: Locale; t: Dict };

export function CaseStudy({ p, next, lang, t }: Props) {
  const mainRef = useRef<HTMLElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const alt = `${p.title} — ${p.cat}`;
  const gallery = p.phones.length > 1;

  useLayoutEffect(() => {
    const main = mainRef.current!;
    const cover = coverRef.current!;
    const R = reducedMotion();
    const rect = motionStore.pendingRect;
    motionStore.pendingRect = null;
    motionStore.visited = true;
    document.documentElement.classList.remove("intro");

    window.scrollTo({ top: 0, behavior: "instant" });
    const fades = main.querySelectorAll<HTMLElement>("[data-fade]");
    fades.forEach((el) => {
      el.style.transition = "none";
      el.style.opacity = "0";
      el.style.transform = R ? "none" : "translateY(16px)";
    });

    // The cover grows out of wherever the visitor clicked.
    cover.style.transition = "none";
    if (rect) {
      const r2 = cover.getBoundingClientRect();
      cover.style.transformOrigin = "0 0";
      cover.style.transform = `translate(${rect.left - r2.left}px,${rect.top - r2.top}px) scale(${rect.width / r2.width},${rect.height / r2.height})`;
      cover.style.opacity = "1";
    } else {
      cover.style.opacity = "0";
      cover.style.transform = "none";
    }
    void main.offsetHeight;
    cover.style.transition = `transform .85s ${EASE}, opacity .6s ${EASE}`;
    cover.style.transform = "none";
    cover.style.opacity = "1";
    fades.forEach((el, i) => {
      const d = 0.25 + i * 0.05;
      el.style.transition = `opacity .7s ${EASE} ${d}s, transform .7s ${EASE} ${d}s`;
      el.style.opacity = "1";
      el.style.transform = "none";
    });
    return setupReveals(document);
  }, [p.slug]);

  const openNext = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    captureRect(e.currentTarget.querySelector("[data-media]"));
  };

  return (
    <main ref={mainRef} className="case">
      <div className="wrap">
        <div data-fade="" className="narrow" style={{ marginBottom: 20 }}>
          <Link href={`/${lang}#work`} className="mono back">
            {t.allWork}
          </Link>
        </div>
        <div ref={coverRef} className="media case-cover" data-kind={p.kind}>
          <ProjectMedia p={p} />
        </div>
      </div>

      <article className="case-article">
        <header data-fade="" className="case-header">
          <span className="mono">
            {p.cat} · {p.year}
          </span>
          <h1 className="case-title">{p.title}</h1>
          <p className="case-one">{p.one}</p>
          <div className="tags" style={{ marginTop: 6 }}>
            {p.tags.map((t) => (
              <span key={t} className="tag">
                {t}
              </span>
            ))}
          </div>
        </header>

        {p.problem && (
          <Block label={t.problem}>
            <p>{p.problem}</p>
          </Block>
        )}
        {p.built && (
          <Block label={t.built}>
            <p>{p.built}</p>
          </Block>
        )}
        {p.role && (
          <Block label={t.role}>
            <p>{p.role}</p>
          </Block>
        )}
        <Block label={t.stack}>
          <p className="stack">{p.stack.join(" · ")}</p>
        </Block>
        <Block label={t.outcome}>
          <ul className="outcome">
            {p.outcome.map((o) => (
              <li key={o}>
                <span>—</span>
                <span>{o}</span>
              </li>
            ))}
          </ul>
        </Block>
      </article>

      {gallery && (
        <div data-fade="" className="gallery">
          {p.phones.map((ph) => (
            <div key={ph.src} className="gallery-cell">
              <div className="gallery-phone">
                <IPhone src={ph.src} dark={ph.dark} alt={alt} />
              </div>
            </div>
          ))}
        </div>
      )}

      {p.web.length > 0 && (
        <div className="web-shots">
          {p.web.map((w) => (
            <img key={w} data-fade="" src={w} alt={`${p.title} ${t.onDesktop}`} loading="lazy" />
          ))}
        </div>
      )}

      {p.links.length > 0 && (
      <div data-fade="" className="case-links">
        {p.links.map((l) => (
          <a key={l.label} data-mag="" href={l.href} target="_blank" rel="noopener" className="pill-link">
            {l.label}
            <span aria-hidden="true">↗</span>
          </a>
        ))}
      </div>
      )}

      {next.slug !== p.slug && (
      <div className="next-wrap">
        <Link data-fade="" href={`/${lang}/work/${next.slug}`} onClick={openNext} className="next">
          <div className="next-text">
            <span className="mono">{t.nextProject}</span>
            <span className="next-title">{next.title}</span>
            <span className="next-sub">
              {next.cat} · {next.year}
            </span>
          </div>
          <div data-media="" className="next-media">
            <img src={next.thumb} alt={`${next.title} — ${next.cat}`} />
          </div>
        </Link>
      </div>
      )}
    </main>
  );
}

function Block({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section data-fade="" className="case-block">
      <h2 className="mono">{label}</h2>
      {children}
    </section>
  );
}
