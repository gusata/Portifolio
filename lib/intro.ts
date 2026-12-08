/**
 * The home intro, played every time the site is opened on the home page.
 *
 * The boot script in the layout adds `html.intro`, whose CSS holds every piece in its
 * starting pose (same values as the "from" side below), so nothing flashes while anime.js
 * loads. The class comes off when the timeline ends. Any click, scroll, touch or key
 * jumps to the end.
 */
export async function playIntro(main: HTMLElement, opts: { collage?: boolean; counter?: boolean } = {}) {
  const { collage = true, counter: withCounter = true } = opts;
  const root = document.documentElement;
  const { createTimeline, stagger } = await import("animejs");
  // The boot script's safety timeout may already have shown the page.
  if (!root.classList.contains("intro")) return;

  const q = (s: string) => [...main.querySelectorAll<HTMLElement>(s)];
  const header = document.querySelector<HTMLElement>(".site-header");
  const counterEl = main.querySelector<HTMLElement>(".intro-counter");
  // After the 3D loader the small counter is not shown again.
  if (counterEl && !withCounter) counterEl.style.opacity = "0";
  const counter = withCounter ? counterEl : null;
  const line = main.querySelector<HTMLElement>(".intro-line");
  const n = { v: 0 };

  const skipEvents = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
  const skip = () => tl.complete();
  const finish = () => {
    skipEvents.forEach((e) => window.removeEventListener(e, skip));
    root.classList.remove("intro");
    header?.style.removeProperty("opacity");
    if (counter) counter.textContent = "100";
  };

  const tl = createTimeline({ defaults: { ease: "outExpo" }, onComplete: finish });
  if (counter)
    tl.add(
      n,
      {
        v: [0, 100],
        duration: 1150,
        ease: "inOutQuad",
        onUpdate: () => {
          counter.textContent = String(Math.round(n.v)).padStart(3, "0");
        },
      },
      0,
    );
  tl.add(q(".hero-title .ch"), { y: ["110%", "0%"], duration: 900, delay: stagger(22) }, 100);
  if (line) {
    // A red stroke sweeps under the name: draws left to right, then leaves to the right.
    tl.add(line, { right: ["100%", "0%"], duration: 520, ease: "inOutQuart" }, 650);
    tl.add(line, { left: ["0%", "100%"], duration: 440, ease: "inOutQuart" }, 1200);
  }
  if (collage) tl.add(q("[data-collage]"), { y: [-90, 0], opacity: [0, 1], duration: 1000, ease: "outBack(1.4)", delay: stagger(90) }, 850);
  tl.add(q("[data-line]"), { y: ["110%", "0%"], opacity: [0, 1], duration: 800, delay: stagger(70) }, 1050);
  if (header) tl.add(header, { opacity: [0, 1], duration: 700, ease: "outQuad" }, 1150);
  if (counter) tl.add(counter, { opacity: [1, 0], duration: 300, ease: "outQuad" }, 1300);

  skipEvents.forEach((e) => window.addEventListener(e, skip, { passive: true }));
}
