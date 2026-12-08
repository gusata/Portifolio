"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { EASE, motionStore, reducedMotion } from "@/lib/motion";
import type { Dict, Locale } from "@/lib/i18n";
import { IPhone } from "./IPhone";

type Mag = { x: number; y: number; tx: number; ty: number };

/** What the cursor preview needs to know about each project. */
export type ThumbInfo = { slug: string; thumb: string; phone: { src: string; dark: boolean } | null };

export type ShellSite = {
  name: string;
  shortName: string;
  email: string;
  github: string | null;
  linkedin: string | null;
  resume: string | null;
  contactTitle: string;
};

type Props = {
  children: ReactNode;
  lang: Locale;
  t: Dict;
  site: ShellSite;
  thumbs: ThumbInfo[];
  lastUpdated: string;
};

export function Shell({ children, lang, t, site, thumbs, lastUpdated }: Props) {
  const pathname = usePathname();
  const isHome = /^\/(en|pt)\/?$/.test(pathname);
  const otherLang: Locale = lang === "en" ? "pt" : "en";
  const switchHref = pathname.replace(/^\/(en|pt)(?=\/|$)/, "/" + otherLang) || "/" + otherLang;

  const headerRef = useRef<HTMLElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<ThumbInfo | null>(thumbs[0] ?? null);
  const [time, setTime] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  // Everything the animation loop touches lives in refs, not state.
  const els = useRef({ depth: [] as HTMLElement[], scale: [] as HTMLElement[], tilt: [] as HTMLElement[] });
  const mouse = useRef({ x: -999, y: -999, nx: 0, ny: 0, sx: 0, sy: 0 });
  const th = useRef({ x: 0, y: 0, vx: 0, vy: 0, s: 0, vs: 0, on: false, init: false });
  const mags = useRef(new Map<HTMLElement, Mag>());
  const hov = useRef<{ row?: HTMLElement | null; card?: HTMLElement | null; mag?: HTMLElement | null }>({});
  const homeRef = useRef(isHome);
  const thumbsRef = useRef(thumbs);

  useEffect(() => {
    thumbsRef.current = thumbs;
  }, [thumbs]);

  // Clock in the footer.
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);

  // The cursor preview counts as the click origin when it is visible.
  useEffect(() => {
    motionStore.thumbRect = () => {
      const t = th.current;
      return t.on && t.s > 0.5 && thumbRef.current ? thumbRef.current.getBoundingClientRect() : null;
    };
    return () => {
      motionStore.thumbRect = null;
    };
  }, []);

  // Re-collect animated elements whenever the route changes, and reset hover state.
  useEffect(() => {
    homeRef.current = isHome;
    const q = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];
    els.current = { depth: q("[data-depth]"), scale: q("[data-scalewrap]"), tilt: q("[data-tilt]") };
    hov.current = {};
    const t = th.current;
    t.on = false;
    t.s = 0;
    t.vs = 0;
  }, [pathname, isHome]);

  // Hover delegation: list rows drive the cursor preview, cards stagger their tags, links are magnetic.
  useEffect(() => {
    const enter = (k: "row" | "card" | "mag", el: HTMLElement) => {
      const R = reducedMotion();
      if (k === "row") {
        const p = thumbsRef.current.find((x) => x.slug === el.dataset.slug);
        if (!p) return;
        setThumb(p);
        th.current.on = !matchMedia("(hover: none)").matches;
      } else if (k === "card") {
        const tags = el.querySelectorAll<HTMLElement>("[data-tag]");
        tags.forEach((t) => {
          t.style.transition = "none";
          t.style.opacity = "0";
          t.style.transform = R ? "none" : "translateX(-8px)";
        });
        void el.offsetHeight;
        tags.forEach((t, i) => {
          t.style.transition = `opacity .5s ${EASE} ${i * 0.06}s, transform .5s ${EASE} ${i * 0.06}s`;
          t.style.opacity = "1";
          t.style.transform = "none";
        });
      }
    };
    const leave = (k: "row" | "card" | "mag", el: HTMLElement) => {
      if (k === "row") th.current.on = false;
      else if (k === "mag") {
        const s = mags.current.get(el);
        if (s) {
          s.tx = 0;
          s.ty = 0;
        }
      }
    };
    const keys = ["row", "card", "mag"] as const;
    const onOver = (e: Event) => {
      const target = e.target as Element;
      for (const k of keys) {
        const el = target.closest?.<HTMLElement>(`[data-${k}]`) ?? null;
        if (el && el !== hov.current[k]) {
          if (hov.current[k]) leave(k, hov.current[k]!);
          hov.current[k] = el;
          enter(k, el);
        }
      }
    };
    const onOut = (e: globalThis.MouseEvent) => {
      const rel = e.relatedTarget as Node | null;
      for (const k of keys) {
        const el = hov.current[k];
        if (el && !(rel && el.contains(rel))) {
          leave(k, el);
          hov.current[k] = null;
        }
      }
    };
    const onMove = (e: globalThis.MouseEvent) => {
      const m = mouse.current;
      m.x = e.clientX;
      m.y = e.clientY;
      m.nx = (e.clientX / innerWidth) * 2 - 1;
      m.ny = (e.clientY / innerHeight) * 2 - 1;
      const mg = hov.current.mag;
      if (mg && !reducedMotion()) {
        const r = mg.getBoundingClientRect();
        let s = mags.current.get(mg);
        if (!s) {
          s = { x: 0, y: 0, tx: 0, ty: 0 };
          mags.current.set(mg, s);
        }
        const c = (v: number, n: number) => Math.max(-n, Math.min(n, v));
        s.tx = c((e.clientX - (r.left + r.width / 2)) * 0.35, 10);
        s.ty = c((e.clientY - (r.top + r.height / 2)) * 0.35, 8);
      }
    };
    document.addEventListener("mouseover", onOver);
    document.addEventListener("mouseout", onOut);
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      document.removeEventListener("mouseover", onOver);
      document.removeEventListener("mouseout", onOut);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  // One animation loop for the whole site.
  useEffect(() => {
    let raf = 0;
    let lt = 0;
    let navSc: boolean | null = null;
    const loop = (t: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (t - (lt || t)) / 1000)) || 0.016;
      lt = t;
      const R = reducedMotion();
      const m = mouse.current;
      const y = window.scrollY;
      const vh = innerHeight;
      m.sx += (m.nx - m.sx) * 0.06;
      m.sy += (m.ny - m.sy) * 0.06;

      const sc = y > 40;
      if (sc !== navSc && headerRef.current) {
        navSc = sc;
        headerRef.current.dataset.scrolled = String(sc);
      }

      if (!R) {
        if (homeRef.current && y < vh * 1.4) {
          for (const el of els.current.depth) {
            const d = +(el.dataset.depth || 0);
            el.style.transform = `translate3d(${(m.sx * 12 * d).toFixed(2)}px,${(-y * 0.2 * d + m.sy * 12 * d).toFixed(2)}px,0)`;
          }
        }
        for (const el of els.current.scale) {
          const r = el.getBoundingClientRect();
          if (r.bottom < 0 || r.top > vh) continue;
          const p = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.75)));
          const e = 1 - Math.pow(1 - p, 3);
          el.style.transform = `scale(${(0.93 + 0.07 * e).toFixed(4)})`;
        }
        for (const el of els.current.tilt) {
          const r = el.getBoundingClientRect();
          if (r.bottom < 0 || r.top > vh) continue;
          const c = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
          el.style.transform = `rotateX(${(c * 14).toFixed(2)}deg) rotateY(${(m.sx * -5).toFixed(2)}deg)`;
        }
      }

      const T = th.current;
      const tel = thumbRef.current;
      if (tel) {
        if (!T.init || R) {
          T.x = m.x;
          T.y = m.y;
          T.init = true;
        }
        const k = 200;
        const c = 25;
        const st = T.on ? 1 : 0;
        if (!R) {
          T.vx += (k * (m.x - T.x) - c * T.vx) * dt;
          T.x += T.vx * dt;
          T.vy += (k * (m.y - T.y) - c * T.vy) * dt;
          T.y += T.vy * dt;
          T.vs += (k * 1.6 * (st - T.s) - c * 1.2 * T.vs) * dt;
          T.s += T.vs * dt;
        } else T.s = st;
        const s = Math.max(0, T.s);
        tel.style.transform = `translate3d(${T.x.toFixed(1)}px,${T.y.toFixed(1)}px,0) translate(28px,-50%) scale(${R ? 1 : s.toFixed(3)})`;
        tel.style.opacity = Math.max(0, Math.min(1, T.s * 1.4)).toFixed(3);
      }

      for (const [el, s] of mags.current) {
        s.x += (s.tx - s.x) * 0.18;
        s.y += (s.ty - s.y) * 0.18;
        if (!s.tx && !s.ty && Math.abs(s.x) < 0.05 && Math.abs(s.y) < 0.05) {
          el.style.transform = "";
          mags.current.delete(el);
          continue;
        }
        el.style.transform = `translate3d(${s.x.toFixed(2)}px,${s.y.toFixed(2)}px,0)`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Mobile menu: lock the page behind it and close on Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const root = document.documentElement;
    root.classList.add("menu-open");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      root.classList.remove("menu-open");
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const toggleTheme = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  };

  // On the home page, section links scroll in place; elsewhere they navigate home.
  const toSection = useCallback(
    (id: string) => (e: MouseEvent<HTMLAnchorElement>) => {
      if (!homeRef.current || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      const el = id === "top" ? null : document.getElementById(id);
      const top = el ? el.getBoundingClientRect().top + window.scrollY - 40 : 0;
      window.scrollTo({ top, behavior: reducedMotion() ? "instant" : "smooth" });
    },
    [],
  );

  const rememberLang = () => {
    document.cookie = `lang=${otherLang}; path=/; max-age=31536000; samesite=lax`;
  };
  const home = `/${lang}`;
  const navItems = [
    { label: t.work, href: `${home}#work`, section: "work" },
    { label: t.writing, href: `${home}/writing`, section: null },
    { label: t.about, href: `${home}#about`, section: "about" },
    { label: t.contact, href: `${home}#contact`, section: "contact" },
  ];
  const links = [
    { label: "GitHub", href: site.github, external: true },
    { label: "LinkedIn", href: site.linkedin, external: true },
    { label: t.resume, href: site.resume, external: false },
  ].filter((l) => l.href);

  return (
    <>
      <header ref={headerRef} className="site-header" data-scrolled="false">
        <div className="nav-bg" />
        <div className="nav-inner">
          <Link href={home} className="brand" onClick={toSection("top")}>
            {site.shortName}
          </Link>
          <nav className="nav">
            {navItems.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className="nav-link hide-sm"
                onClick={n.section ? toSection(n.section) : undefined}
              >
                {n.label}
              </Link>
            ))}
            <Link
              href={switchHref}
              hrefLang={otherLang}
              className="lang-btn"
              data-mag=""
              onClick={rememberLang}
              aria-label={t.switchTo}
              title={t.switchTo}
            >
              {t.switchLabel}
            </Link>
            <button type="button" className="theme-btn" data-mag="" onClick={toggleTheme} aria-label={t.toggleTheme}>
              <span className="ti">
                <span className="ti-rays">
                  {[0, 45, 90, 135, 180, 225, 270, 315].map((d) => (
                    <span key={d} style={{ transform: `rotate(${d}deg)` }} />
                  ))}
                </span>
                <span className="ti-core" />
                <span className="ti-cut" />
              </span>
            </button>
            <button
              type="button"
              className="menu-btn show-sm"
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              aria-label={menuOpen ? t.closeMenu : t.menu}
              onClick={() => setMenuOpen((o) => !o)}
            >
              <span />
              <span />
            </button>
          </nav>
        </div>
      </header>

      <div id="site-menu" className="menu" data-open={menuOpen} inert={!menuOpen}>
        <nav className="menu-links">
          {navItems.map((n, i) => (
            <Link
              key={n.href}
              href={n.href}
              style={{ "--i": i } as React.CSSProperties}
              onClick={(e) => {
                setMenuOpen(false);
                // Unlock scrolling now, so the jump to the section is not blocked.
                document.documentElement.classList.remove("menu-open");
                if (n.section) toSection(n.section)(e);
              }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="menu-foot" style={{ "--i": navItems.length } as React.CSSProperties}>
          <a href={`mailto:${site.email}`}>{site.email}</a>
          <div>
            {links.map((l) => (
              <a key={l.label} href={l.href!} target={l.external ? "_blank" : undefined} rel={l.external ? "noopener" : undefined}>
                {l.label}
              </a>
            ))}
          </div>
        </div>
      </div>

      {children}

      {/* Contact footer only on the home; the "Contact" nav link goes to /<lang>#contact. */}
      {isHome && (
        <footer id="contact" className="contact">
          <h2 data-reveal="" className="contact-title">
            {site.contactTitle}
          </h2>
          <div data-reveal="" className="contact-body">
            <a data-mag="" href={`mailto:${site.email}`} className="contact-email">
              {site.email}
            </a>
            <div className="contact-links">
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
            </div>
          </div>
          <div className="colophon mono">
            <span>
              {t.lastUpdated} {lastUpdated}
            </span>
            <span>São Paulo · {time}</span>
            <span>
              © {lastUpdated.slice(-4)} {site.name}
            </span>
          </div>
        </footer>
      )}

      <div ref={thumbRef} className="thumb" aria-hidden="true">
        {thumb?.phone ? (
          <div className="thumb-phone">
            <IPhone src={thumb.phone.src} dark={thumb.phone.dark} />
          </div>
        ) : thumb ? (
          <div className="thumb-card">
            <img src={thumb.thumb} alt="" />
          </div>
        ) : null}
      </div>
    </>
  );
}
