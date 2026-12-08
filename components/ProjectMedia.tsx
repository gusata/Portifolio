/* eslint-disable @next/next/no-img-element */
import type { Project } from "@/lib/content";
import { IPhone } from "./IPhone";

/** The 16:10 cover: a screenshot, or phones over a blurred backdrop. */
export function ProjectMedia({ p, lazy = false }: { p: Project; lazy?: boolean }) {
  const alt = `${p.title} — ${p.cat}`;
  if (p.kind === "image") {
    return <img className="cover-img" src={p.cover ?? undefined} alt={alt} loading={lazy ? "lazy" : undefined} />;
  }
  return (
    <>
      {p.backdrop && (
        <div className="backdrop">
          <img src={p.backdrop} alt="" aria-hidden="true" />
        </div>
      )}
      <div className="phones">
        {p.phones?.map((ph) => (
          <div key={ph.src} className="phone-slot" data-tilt="">
            <IPhone src={ph.src} dark={ph.dark} alt={alt} />
          </div>
        ))}
      </div>
    </>
  );
}
