"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useLayoutEffect, useRef, type MouseEvent } from "react";
import { captureRect, EASE, motionStore, setupReveals } from "@/lib/motion";
import { featured, projects, tools } from "@/lib/projects";
import { site } from "@/lib/site";
import { IPhone } from "./IPhone";
import { ProjectMedia } from "./ProjectMedia";

function openProject(e: MouseEvent<HTMLAnchorElement>) {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  motionStore.homeY = window.scrollY;
  captureRect(e.currentTarget.querySelector("[data-media]"));
}

export function Home() {
  const mainRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const main = mainRef.current!;

    if (root.classList.contains("intro")) {
      // First paint: lines rise out of their masks, then the collage un-blurs in.
      const lines = main.querySelectorAll<HTMLElement>("[data-line]");
      const col = main.querySelectorAll<HTMLElement>("[data-collage]");
      lines.forEach((el, i) => {
        const d = 0.1 + i * 0.08;
        el.style.transition = `transform .9s ${EASE} ${d}s, opacity .7s ${EASE} ${d}s`;
      });
      col.forEach((el, i) => {
        const d = 0.35 + i * 0.1;
        el.style.transition = `opacity .9s ${EASE} ${d}s, transform 1.2s ${EASE} ${d}s, filter 1s ${EASE} ${d}s`;
      });
      void main.offsetHeight;
      root.classList.remove("intro");
    } else if (motionStore.visited) {
      // Coming back from a case study.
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
    return setupReveals(document);
  }, []);

  return (
    <main ref={mainRef}>
      <section id="top" className="hero">
        <div className="hero-copy">
          <span className="mask">
            <span data-line="" className="status">
              <span className="pulse">
                <span />
                <span />
              </span>
              Available for work
            </span>
          </span>
          <h1 className="hero-title">
            <span className="mask">
              <span data-line="" style={{ display: "block" }}>
                Gustavo Sanches
              </span>
            </span>
            <span className="mask">
              <span data-line="" style={{ display: "block" }}>
                Galeazzi
              </span>
            </span>
          </h1>
          <span className="mask">
            <span data-line="" className="hero-lede">
              Full-stack developer building web, mobile and healthcare software. Based in São Paulo, Brazil — open to
              remote work.
            </span>
          </span>
          <span className="mask" style={{ padding: "6px 0" }}>
            <span data-line="" className="hero-links">
              <a data-mag="" href={`mailto:${site.email}`} className="link-hover">
                Email
              </a>
              <a data-mag="" href={site.github} target="_blank" rel="noopener" className="link-hover">
                GitHub
              </a>
              <a data-mag="" href={site.linkedin} target="_blank" rel="noopener" className="link-hover">
                LinkedIn
              </a>
              <a data-mag="" href={site.resume} className="link-hover">
                Resume
              </a>
            </span>
          </span>
        </div>

        <div className="collage-wrap" aria-hidden="true">
          <div className="collage">
            <CollagePhone depth={0.55} left="2%" top="7%" z={2} rot={-3} src="/assets/necromante.png" dark />
            <CollagePhone depth={0.9} left="35.5%" top="0%" z={3} rot={1.5} src="/assets/wp-1.png" dark={false} />
            <CollagePhone depth={0.4} left="69%" top="11%" z={2} rot={3} src="/assets/sinal.png" dark />
            <div data-extra="" data-depth="1" className="collage-item" style={{ left: "3%", top: "75%", width: "58%", zIndex: 4 }}>
              <div data-collage="">
                <div style={{ transform: "rotate(-1.5deg)" }}>
                  <img
                    src="/assets/ghosty-raw.png"
                    alt=""
                    className="collage-shot"
                    style={{ boxShadow: "0 30px 50px -20px rgba(0,0,0,.5)" }}
                  />
                </div>
              </div>
            </div>
            <div data-extra="" data-depth="0.7" className="collage-item" style={{ left: "61%", top: "69%", width: "37%", zIndex: 5 }}>
              <div data-collage="">
                <div style={{ transform: "rotate(2.5deg)" }}>
                  <img
                    src="/assets/leia.png"
                    alt=""
                    className="collage-shot"
                    style={{ boxShadow: "0 30px 50px -20px rgba(0,0,0,.45)" }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="work" className="work">
        <div data-reveal="" className="section-head">
          <h2 className="h2">Selected work</h2>
          <span className="mono">2023 — 2026</span>
        </div>
        <div className="cards">
          {featured.map((p) => (
            <Link key={p.slug} data-card="" data-reveal="" href={`/work/${p.slug}`} onClick={openProject} className="card">
              <div data-scalewrap="" className="scalewrap">
                <div data-media="" className="media">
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
                    {p.tags.map((t) => (
                      <span key={t} data-tag="" className="tag">
                        {t}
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

      <section id="index" className="index">
        <h2 data-reveal="" className="h2" style={{ marginBottom: 28 }}>
          All projects
        </h2>
        <div data-reveal="" className="rows">
          {projects.map((p) => (
            <Link key={p.slug} data-row="" data-slug={p.slug} href={`/work/${p.slug}`} onClick={openProject} className="row">
              <span className="row-shift">
                <span className="row-mask">
                  <span className="row-roll">
                    <span>{p.title}</span>
                    <span aria-hidden="true">{p.title}</span>
                  </span>
                </span>
                <span className="row-arrow" aria-hidden="true">
                  ↗
                </span>
              </span>
              <span className="mono">{p.cat}</span>
              <span className="mono" style={{ textAlign: "right" }}>
                {p.year}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <About />
    </main>
  );
}

function CollagePhone(props: { depth: number; left: string; top: string; z: number; rot: number; src: string; dark: boolean }) {
  return (
    <div
      data-depth={props.depth}
      className="collage-item"
      style={{ left: props.left, top: props.top, width: "29%", zIndex: props.z }}
    >
      <div data-collage="">
        <div style={{ transform: `rotate(${props.rot}deg)` }}>
          <div style={{ aspectRatio: "9 / 19.5" }}>
            <IPhone src={props.src} dark={props.dark} />
          </div>
        </div>
      </div>
    </div>
  );
}

const jobs = [
  {
    title: "Full-Stack Developer",
    org: "Grupo DirectWeb",
    items: [
      "Built the in-person emergency-care module for a multi-institution telemedicine platform, now in production: stage-based patient queues, a step-by-step nurse triage wizard and a physician record screen.",
      "Designed and built, solo, a real-time system that measures heart and respiratory rate from the camera — Python, OpenCV, MediaPipe, FastAPI WebSockets and Vue/Quasar.",
      "Digitized the Manchester Triage protocol with a Python generator that turns clinical documents into 53 flowcharts and 1,446 discriminators.",
      "Migrated profile photos and documents to S3-compatible storage, added a camera and microphone check to WebRTC video calls, and shipped features for a multi-tenant health app (Laravel API, Vue 3/Quasar, Capacitor).",
    ],
  },
  {
    title: "AI & Python Intern",
    org: "Tecnogera",
    items: [
      "Built an OCR system that identifies company assets from images and classifies them in the internal system.",
      "Won an internal company award, selected over 10+ competing projects.",
    ],
  },
];

const facts = [
  {
    k: "Education",
    v: "Technologist in Systems Analysis and Development, FATEC São Caetano do Sul · Technical diploma, ETEC Jorge Street",
  },
  { k: "Awards", v: "1st place, 57th Excute (LEIA) · Internal innovation award, Tecnogera" },
  { k: "Languages", v: "Portuguese (native) · English (C1) · Spanish (conversational)" },
  { k: "Availability", v: "Remote, including US hours · Open to relocation" },
];

function About() {
  return (
    <section id="about" className="about">
      <div data-reveal="" className="about-head">
        <img
          src="/assets/gustavo.jpg"
          alt="Gustavo Sanches Galeazzi, full-stack developer in São Paulo, Brazil"
          className="avatar"
        />
        <h2 className="h2">About</h2>
      </div>
      <div data-reveal="" className="prose">
        <p>
          I&apos;m Gustavo Sanches Galeazzi, a full-stack developer based in Diadema, São Paulo, Brazil. I build
          healthcare and telemedicine software with TypeScript, Vue, React, Laravel and Python, and I own features end
          to end — from the issue to a tested, documented branch.
        </p>
        <p className="muted">
          Outside of work I design and ship my own products across web, mobile, desktop and games, with a focus on
          testing, CI and clear documentation. I use AI coding agents every day and review every change they make.
        </p>
      </div>

      <div data-reveal="" style={{ marginTop: 48 }}>
        <h3 className="mono" style={{ margin: "0 0 4px" }}>
          Experience
        </h3>
        {jobs.map((j) => (
          <article key={j.title} className="job">
            <div className="job-head">
              <h4>{j.title}</h4>
              <span className="mono">{j.org}</span>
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

      <div data-reveal="" className="kv" style={{ marginTop: 32 }}>
        {facts.map((f) => (
          <div key={f.k} className="kv-row">
            <span className="kv-k mono">{f.k}</span>
            <span className="kv-v">{f.v}</span>
          </div>
        ))}
      </div>

      <h3 data-reveal="" className="mono" style={{ margin: "48px 0 0" }}>
        Stack
      </h3>
      <dl data-reveal="" className="kv" style={{ marginTop: 12 }}>
        {tools.map((g) => (
          <div key={g.k} className="kv-row">
            <dt className="kv-k mono">{g.k}</dt>
            <dd className="kv-v">{g.v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
