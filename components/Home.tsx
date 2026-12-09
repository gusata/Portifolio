"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { Fragment, useLayoutEffect, useRef, type MouseEvent } from "react";
import type { HomeData, PostMeta, Site } from "@/lib/content";
import { formatDate, type Dict, type Locale } from "@/lib/i18n";
import { playIntro } from "@/lib/intro";
import { captureRect, EASE, motionStore, setupReveals } from "@/lib/motion";
import { IPhone } from "./IPhone";
import { ProjectMedia } from "./ProjectMedia";

function openProject(e: MouseEvent<HTMLAnchorElement>) {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  motionStore.homeY = window.scrollY;
  captureRect(e.currentTarget.querySelector("[data-media]"));
}

// Positions of the collage pieces, as in the design.
const PHONE_SPOTS = [
  { depth: 0.55, left: "2%", top: "7%", z: 2, rot: -3 },
  { depth: 0.9, left: "35.5%", top: "0%", z: 3, rot: 1.5 },
  { depth: 0.4, left: "69%", top: "11%", z: 2, rot: 3 },
];
// On phones the screenshots are hidden and the phones get bigger, centred by how many there are.
const PHONE_SPOTS_SM: Record<number, { left: string; top: string }[]> = {
  1: [{ left: "30%", top: "2%" }],
  2: [
    { left: "13%", top: "6%" },
    { left: "51%", top: "0%" },
  ],
  3: [
    { left: "1%", top: "8%" },
    { left: "33%", top: "0%" },
    { left: "65%", top: "10%" },
  ],
};
const SHOT_SPOTS = [
  { depth: 1, left: "3%", top: "75%", width: "58%", z: 4, rot: -1.5, shadow: "0 30px 50px -20px rgba(0,0,0,.5)" },
  { depth: 0.7, left: "61%", top: "69%", width: "37%", z: 5, rot: 2.5, shadow: "0 30px 50px -20px rgba(0,0,0,.45)" },
];

type Props = { lang: Locale; t: Dict; home: HomeData; site: Site };

export function Home({ lang, t, home, site }: Props) {
  const mainRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const main = mainRef.current!;

    // The hero phones in 3D (lib/phones3d.ts), kept until the page goes away.
    const overlay = main.querySelector<HTMLElement>(".loader")!;
    const { finals, cycle } = JSON.parse(overlay.dataset.shots ?? "{}");
    let stage: { dispose: () => void } | null = null;
    let gone = false;
    const keep = (s: { dispose: () => void }) => (gone ? s.dispose() : (stage = s));
    const want3d = finals?.length > 0 && !root.classList.contains("reduce");
    const startHero = () => {
      if (want3d)
        import("@/lib/phones3d")
          .then((m) => m.startHero(main, finals))
          .then(keep)
          .catch(() => {}); // no WebGL: the CSS collage stays
    };

    if (root.classList.contains("loader3d")) {
      // First visit: the 3D loader, whose phones become the hero's; then the rest of the intro.
      const fallback = () => {
        root.classList.remove("loader3d");
        playIntro(main).catch(() => root.classList.remove("intro"));
      };
      if (!want3d) fallback();
      else
        import("@/lib/phones3d")
          .then((m) => m.playLoader(main, finals, cycle))
          .then((s) => {
            keep(s);
            return playIntro(main, { collage: false, counter: false });
          })
          .catch(fallback);
    } else if (root.classList.contains("intro")) {
      // Opening the site on the home page plays the intro (see lib/intro.ts).
      if (root.classList.contains("reduce")) root.classList.remove("intro");
      else playIntro(main).catch(() => root.classList.remove("intro"));
    } else if (motionStore.visited) {
      // Coming back from another page.
      if (location.hash) {
        const el = document.getElementById(location.hash.slice(1));
        if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 40, behavior: "instant" });
      } else {
        window.scrollTo({ top: motionStore.homeY, behavior: "instant" });
      }
      main.style.transition = "none";
      main.style.opacity = "0";
      void main.offsetHeight;
      main.style.transition = `opacity .6s ${EASE}`;
      main.style.opacity = "1";
    }
    motionStore.visited = true;
    if (!root.classList.contains("loader3d")) startHero();
    const stopReveals = setupReveals(document);
    return () => {
      gone = true;
      stage?.dispose();
      stopReveals();
    };
  }, []);

  const links = [
    { label: t.email, href: `mailto:${site.email}`, external: false },
    { label: "GitHub", href: site.github, external: true },
    { label: "LinkedIn", href: site.linkedin, external: true },
    { label: t.resume, href: site.resume, external: false },
  ].filter((l) => l.href);

  // Screens for the 3D loader: the collage phones (where they land) and other project shots.
  const finals = home.collagePhones.slice(0, 3);
  const seen = new Set(finals.map((f) => f.src));
  const cycle = home.projects
    .flatMap((p) => p.phones ?? [])
    .filter((ph) => !seen.has(ph.src) && seen.add(ph.src))
    .slice(0, 9);

  const sections = {
    work: <SelectedWork key="work" home={home} lang={lang} />,
    writing: <Writing key="writing" home={home} lang={lang} t={t} />,
    index: <AllProjects key="index" home={home} lang={lang} />,
    about: <About key="about" site={site} t={t} />,
  };

  return (
    <main ref={mainRef}>
      <div className="intro-counter" aria-hidden="true">
        000
      </div>
      <div className="loader" aria-hidden="true" data-shots={JSON.stringify({ finals, cycle })}>
        <div className="loader-bg" />
        <div className="loader-meta">
          <span className="loader-name">
            <span>{site.name}</span>
            <span className="mono">Portfolio</span>
          </span>
          <span className="loader-count">000</span>
        </div>
      </div>
      <section id="top" className="hero">
        <div className="hero-copy">
          {home.available && (
            <span className="mask">
              <span data-line="" className="status">
                <span className="pulse">
                  <span />
                  <span />
                </span>
                {home.availableText}
              </span>
            </span>
          )}
          <h1 className="hero-title" aria-label={site.name}>
            {splitName(site.name).map((line) => (
              // Each word masks its own letters, so a line that wraps on a phone still reveals cleanly.
              <span key={line} className="name-line" aria-hidden="true">
                {line.split(" ").map((word, w) => (
                  <Fragment key={w}>
                    {w > 0 && " "}
                    <span className="word">
                      {[...word].map((c, i) => (
                        <span key={i} className="ch">
                          {c}
                        </span>
                      ))}
                    </span>
                  </Fragment>
                ))}
              </span>
            ))}
            <span className="intro-line" aria-hidden="true" />
          </h1>
          <span className="mask">
            <span data-line="" className="hero-lede">
              {home.lede}
            </span>
          </span>
          <span className="mask" style={{ padding: "6px 0" }}>
            <span data-line="" className="hero-links">
              {links.map((l) => (
                <a
                  key={l.label}
                  data-mag=""
                  href={l.href!}
                  target={l.external ? "_blank" : undefined}
                  rel={l.external ? "noopener" : undefined}
                  className="link-hover"
                >
                  {l.label}
                </a>
              ))}
            </span>
          </span>
        </div>

        <div className="collage-wrap" aria-hidden="true">
          <div className="collage" data-count={home.collagePhones.slice(0, 3).length}>
            {home.collagePhones.slice(0, 3).map((ph, i, all) => {
              const s = PHONE_SPOTS[i];
              const sm = PHONE_SPOTS_SM[all.length][i];
              return (
                <div
                  key={i}
                  data-depth={s.depth}
                  className="collage-item collage-phone"
                  style={
                    {
                      "--l": s.left,
                      "--t": s.top,
                      "--l-sm": sm.left,
                      "--t-sm": sm.top,
                      "--w-sm": all.length === 3 ? "34%" : "36%",
                      zIndex: s.z,
                    } as React.CSSProperties
                  }
                >
                  <div data-collage="">
                    <div style={{ transform: `rotate(${s.rot}deg)` }}>
                      <div style={{ aspectRatio: "9 / 19.5" }}>
                        <IPhone src={ph.src} dark={ph.dark} />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            {home.collageShots.slice(0, 2).map((src, i) => {
              const s = SHOT_SPOTS[i];
              return (
                <div
                  key={i}
                  data-extra=""
                  data-depth={s.depth}
                  className="collage-item"
                  style={{ left: s.left, top: s.top, width: s.width, zIndex: s.z }}
                >
                  <div data-collage="">
                    <div style={{ transform: `rotate(${s.rot}deg)` }}>
                      <img src={src} alt="" className="collage-shot" style={{ boxShadow: s.shadow }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {home.sections.map((s) => (
        <Fragment key={s}>{sections[s]}</Fragment>
      ))}
    </main>
  );
}

/** "Gustavo Sanches Galeazzi" → ["Gustavo Sanches", "Galeazzi"], as in the design. */
function splitName(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 3) return [name];
  return [parts.slice(0, -1).join(" "), parts[parts.length - 1]];
}

function SelectedWork({ home, lang }: { home: HomeData; lang: Locale }) {
  if (!home.selected.length) return null;
  return (
    <section id="work" className="work">
      <div data-reveal="" className="section-head">
        <h2 className="h2">{home.workTitle}</h2>
        <span className="mono">{home.workRange}</span>
      </div>
      <div className="cards">
        {home.selected.map((p) => (
          <Link key={p.slug} data-card="" data-reveal="" href={`/${lang}/work/${p.slug}`} onClick={openProject} className="card">
            <div data-scalewrap="" className="scalewrap">
              <div data-media="" className="media" data-kind={p.kind}>
                <div className="zoom">
                  <ProjectMedia p={p} lazy />
                </div>
              </div>
            </div>
            <div className="card-body">
              <div className="card-title-row">
                <h3 className="card-title">{p.title}</h3>
                <span className="mono">{p.year}</span>
              </div>
              <p className="card-one">{p.one}</p>
              <div className="card-meta">
                <div className="tags">
                  {p.tags.map((tag) => (
                    <span key={tag} data-tag="" className="tag">
                      {tag}
                    </span>
                  ))}
                </div>
                <span className="mono">{p.stack.join(" · ")}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function AllProjects({ home, lang }: { home: HomeData; lang: Locale }) {
  if (!home.projects.length) return null;
  return (
    <section id="index" className="index">
      <h2 data-reveal="" className="h2" style={{ marginBottom: 28 }}>
        {home.indexTitle}
      </h2>
      <div data-reveal="" className="rows">
        {home.projects.map((p) => (
          <Link key={p.slug} data-row="" data-slug={p.slug} href={`/${lang}/work/${p.slug}`} onClick={openProject} className="row">
            <RowTitle title={p.title} />
            <span className="mono">{p.cat}</span>
            <span className="mono" style={{ textAlign: "right" }}>
              {p.year}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Writing({ home, lang, t }: { home: HomeData; lang: Locale; t: Dict }) {
  return (
    <section id="writing" className="index">
      <div data-reveal="" className="section-head" style={{ margin: "0 0 28px" }}>
        <h2 className="h2">{home.writingTitle}</h2>
        {home.morePosts && (
          <Link href={`/${lang}/writing`} className="mono back">
            {t.allArticles} →
          </Link>
        )}
      </div>
      <PostRows posts={home.posts} lang={lang} t={t} />
    </section>
  );
}

export function PostRows({ posts, lang, t }: { posts: PostMeta[]; lang: Locale; t: Dict }) {
  return (
    <div data-reveal="" className="rows">
      {posts.map((p) => (
        <Link key={p.slug} href={`/${lang}/writing/${p.slug}`} className="row post-row">
          <RowTitle title={p.title} />
          <span className="mono post-flags">
            {p.draft && <span className="tag">{t.draft}</span>}
            {p.lang !== lang && <span className="tag">{p.lang.toUpperCase()}</span>}
          </span>
          <span className="mono" style={{ textAlign: "right", whiteSpace: "nowrap" }}>
            {formatDate(p.date, lang, "short")}
          </span>
        </Link>
      ))}
    </div>
  );
}

function RowTitle({ title }: { title: string }) {
  return (
    <span className="row-shift">
      <span className="row-mask">
        <span className="row-roll">
          <span>{title}</span>
          <span aria-hidden="true">{title}</span>
        </span>
      </span>
      <span className="row-arrow" aria-hidden="true">
        ↗
      </span>
    </span>
  );
}

function About({ site, t }: { site: Site; t: Dict }) {
  return (
    <section id="about" className="about">
      <div data-reveal="" className="about-head">
        {site.photo && <img src={site.photo} alt={site.name} className="avatar" />}
        <h2 className="h2">{t.about}</h2>
      </div>
      <div data-reveal="" className="prose">
        {site.aboutIntro && <p>{site.aboutIntro}</p>}
        {site.aboutMore && <p className="muted">{site.aboutMore}</p>}
      </div>

      {site.jobs.length > 0 && (
        <div data-reveal="" style={{ marginTop: 48 }}>
          <h3 className="mono" style={{ margin: "0 0 4px" }}>
            {t.experience}
          </h3>
          {site.jobs.map((j) => (
            <article key={j.title + j.org} className="job">
              <div className="job-head">
                <h4>{j.title}</h4>
                <span className="mono">
                  {j.org}
                  {j.period && <span className="job-period"> · {j.period}</span>}
                </span>
              </div>
              <ul className="dash-list">
                {j.items.map((it) => (
                  <li key={it}>
                    <span aria-hidden="true">—</span>
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}

      {site.facts.length > 0 && (
        <div data-reveal="" className="kv" style={{ marginTop: 32 }}>
          {site.facts.map((f) => (
            <div key={f.k} className="kv-row">
              <span className="kv-k mono">{f.k}</span>
              <span className="kv-v">{f.v}</span>
            </div>
          ))}
        </div>
      )}

      {site.stack.length > 0 && (
        <>
          <h3 data-reveal="" className="mono" style={{ margin: "48px 0 0" }}>
            {t.stack}
          </h3>
          <dl data-reveal="" className="kv" style={{ marginTop: 12 }}>
            {site.stack.map((g) => (
              <div key={g.k} className="kv-row">
                <dt className="kv-k mono">{g.k}</dt>
                <dd className="kv-v">{g.v}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  );
}
