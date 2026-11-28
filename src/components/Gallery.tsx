"use client";

import { useMemo, useRef } from "react";
import { gsap, useGSAP } from "@/lib/hooks";
import type { MediaItem } from "@/lib/types";

function toThreeColumns(gallery: MediaItem[][] | MediaItem[]): MediaItem[][] {
  if (!gallery || gallery.length === 0) return [];

  if (Array.isArray(gallery[0])) {
    const rawCols = gallery as MediaItem[][];
    const cols: MediaItem[][] = [[], [], []];
    rawCols.forEach((col, i) => {
      const target = cols[i % 3];
      target.push(...col);
    });
    return cols.some((c) => c.length > 0) ? cols : [];
  }

  const items = gallery as MediaItem[];
  const cols: MediaItem[][] = [[], [], []];
  items.forEach((item, index) => {
    const colIndex =
      item.galleryColumn && item.galleryColumn >= 1 && item.galleryColumn <= 3
        ? item.galleryColumn - 1
        : index % 3;
    cols[colIndex].push(item);
  });
  return cols.some((c) => c.length > 0) ? cols : [];
}

export default function Gallery({ gallery }: { gallery: MediaItem[][] | MediaItem[] }) {
  const ref = useRef<HTMLElement>(null);
  const columns = useMemo(() => toThreeColumns(gallery), [gallery]);
  const hasItems = columns.length > 0;

  // Columns drift in opposite directions while the section crosses the viewport.
  useGSAP(
    () => {
      if (!hasItems || !ref.current) return;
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
    { scope: ref, dependencies: [hasItems] },
  );

  if (!hasItems) {
    return null;
  }

  return (
    <section ref={ref} id="gallery" className="relative overflow-hidden bg-white pt-[clamp(72px,9vw,120px)] pb-[clamp(60px,7vw,96px)]">
      <h2 className="big relative z-2 mb-[clamp(36px,6vw,76px)] text-center text-[clamp(4rem,12vw,12rem)] text-azure">
        More than cricket
      </h2>
      <div className="mx-auto grid w-[min(1320px,100%)] -rotate-3 scale-106 grid-cols-3 gap-[clamp(8px,1.8vw,26px)]">
        {columns.map((col, i) => (
          <div
            key={i}
            data-col
            className={`grid content-start gap-[clamp(8px,1.8vw,26px)] will-change-transform ${i === 1 ? "-mt-[70px] phone:-mt-[28px]" : ""}`}
          >
            {col.map((p, idx) => {
              const src = p.src || p.url || p.imageUrl || "";
              const alt = p.alt || p.altText || "";
              return (
                <img
                  key={p.id ?? `${src}-${idx}`}
                  src={src}
                  alt={alt}
                  loading="lazy"
                  className="aspect-[3/4] w-full rounded-[3px] object-cover"
                />
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
