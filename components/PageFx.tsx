"use client";

import { useLayoutEffect } from "react";
import { EASE, motionStore, reducedMotion, setupReveals } from "@/lib/motion";

/** Entrance for simple pages: [data-fade] elements rise in, [data-reveal] ones wait for the scroll. */
export function PageFx({ id }: { id: string }) {
  useLayoutEffect(() => {
    const R = reducedMotion();
    motionStore.visited = true;
    document.documentElement.classList.remove("intro");
    window.scrollTo({ top: 0, behavior: "instant" });
    const fades = document.querySelectorAll<HTMLElement>("main [data-fade]");
    fades.forEach((el) => {
      el.style.transition = "none";
      el.style.opacity = "0";
      el.style.transform = R ? "none" : "translateY(16px)";
    });
    void document.body.offsetHeight;
    fades.forEach((el, i) => {
      const d = 0.1 + Math.min(i, 8) * 0.05;
      el.style.transition = `opacity .7s ${EASE} ${d}s, transform .7s ${EASE} ${d}s`;
      el.style.opacity = "1";
      el.style.transform = "none";
    });
    return setupReveals(document);
  }, [id]);
  return null;
}
