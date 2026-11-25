"use client";

import { useRef } from "react";
import { GALLERY } from "@/lib/data";
import { gsap, useGSAP } from "@/lib/hooks";

export default function Gallery() {
  const ref = useRef<HTMLElement>(null);

  // Columns drift in opposite directions while the section crosses the viewport.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const amount = () => (innerWidth < 768 ? 70 : 220);
        gsap.utils.toArray<HTMLElement>("[data-col]").forEach((col, i) => {
          const dir = i % 2 ? 1 : -1;
          gsap.fromTo(
            col,
            { y: () => dir * amount() * -0.5 },
            {
              y: () => dir * amount() * 0.5,
              ease: "none",
              scrollTrigger: {
                trigger: ref.current,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
                invalidateOnRefresh: true,
              },
            },
          );
        });
      });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} id="gallery" className="relative overflow-hidden bg-white pt-[clamp(72px,9vw,120px)] pb-[clamp(60px,7vw,96px)]">
      <h2 className="big relative z-2 mb-[clamp(36px,6vw,76px)] text-center text-[clamp(4rem,12vw,12rem)] text-azure">
        More than cricket
      </h2>
      <div className="mx-auto grid w-[min(1320px,100%)] -rotate-3 scale-106 grid-cols-3 gap-[clamp(8px,1.8vw,26px)]">
        {GALLERY.map((col, i) => (
          <div
            key={i}
            data-col
            className={`grid gap-[clamp(8px,1.8vw,26px)] will-change-transform ${i === 1 ? "-mt-[70px] phone:-mt-[28px]" : ""}`}
          >
            {col.map((p) => (
              <img
                key={p.src}
                src={p.src}
                alt={p.alt}
                loading="lazy"
                className="aspect-[3/4] w-full rounded-[3px] object-cover"
              />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
