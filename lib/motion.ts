// Small client-side store shared between the shell and pages, so a route change
// can carry the clicked card's position into the case-study cover animation.

export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

type Rect = { left: number; top: number; width: number; height: number };

export const motionStore = {
  pendingRect: null as Rect | null,
  homeY: 0,
  introPlayed: false,
  visited: false,
  /** Rect of the cursor preview when it is showing, set by the shell. */
  thumbRect: null as null | (() => Rect | null),
};

export function reducedMotion() {
  if (typeof window === "undefined") return false;
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Remember where the clicked element sits, for the cover to grow out of. */
export function captureRect(el: Element | null) {
  if (reducedMotion()) {
    motionStore.pendingRect = null;
    return;
  }
  const r = el ? el.getBoundingClientRect() : motionStore.thumbRect?.() ?? null;
  motionStore.pendingRect = r ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
}

/** Hide below-the-fold elements and fade them up as they enter the viewport. */
export function setupReveals(root: ParentNode, selector = "[data-reveal]") {
  const R = reducedMotion();
  const io = new IntersectionObserver(
    (entries) => {
      let i = 0;
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target as HTMLElement;
        const d = i++ * 0.08;
        el.style.transition = `opacity .8s ${EASE} ${d}s, transform .8s ${EASE} ${d}s`;
        el.style.opacity = "1";
        el.style.transform = "none";
        io.unobserve(el);
      });
    },
    { threshold: 0.2 },
  );
  const vh = innerHeight;
  root.querySelectorAll<HTMLElement>(selector).forEach((el) => {
    if (el.getBoundingClientRect().top < vh * 0.92) return;
    el.style.transition = "none";
    el.style.opacity = "0";
    el.style.transform = R ? "none" : "translateY(24px)";
    io.observe(el);
  });
  return () => io.disconnect();
}
