"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/hooks";
import type { MediaItem } from "@/lib/types";

const OPACITY = [1, 0.85, 0.42, 0.18];

export default function PhotoRing({ photos }: { photos: MediaItem[] }) {
  const N = photos.length;
  const STEP = N > 0 ? 360 / N : 0;
  const wrapRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [turn, setTurn] = useState(0);
  const [radius, setRadius] = useState(0);
  const lastAct = useRef(0);
  const swiped = useRef(false);
  const startX = useRef<number | null>(null);
  const paused = useRef(new Set<string>());

  const go = useCallback((k: number) => {
    setTurn((t) => t + k);
    lastAct.current = Date.now();
  }, []);

  // Radius depends on the card width, which changes with the viewport.
  useEffect(() => {
    if (N <= 2) {
      setRadius(0);
      return;
    }
    const layout = () => {
      const cw = ringRef.current?.offsetWidth ?? 0;
      setRadius(Math.round((cw / 2 / Math.tan(Math.PI / N)) * 1.38));
    };
    layout();
    addEventListener("resize", layout);
    return () => removeEventListener("resize", layout);
  }, [N]);

  // Autoplay while visible and not hovered or focused.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || N <= 1) return;
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => (e.isIntersecting ? paused.current.delete("off") : paused.current.add("off"))),
      { threshold: 0.25 },
    );
    io.observe(wrap);
    if (prefersReducedMotion()) return () => io.disconnect();
    const id = setInterval(() => {
      if (!paused.current.size && !document.hidden && Date.now() - lastAct.current > 3000) go(1);
    }, 3200);
    return () => {
      io.disconnect();
      clearInterval(id);
    };
  }, [go, N]);

  if (N === 0) {
    return null;
  }

  const active = ((turn % N) + N) % N;
  const activePhoto = photos[active];
  const activeAlt = activePhoto?.alt || activePhoto?.altText || "Tournament moment";

  return (
    <div
      ref={wrapRef}
      className="grid justify-items-center [--cw:min(230px,46vw)]"
      onPointerEnter={(e) => e.pointerType === "mouse" && paused.current.add("hover")}
      onPointerLeave={() => paused.current.delete("hover")}
      onFocus={(e) => e.target.matches(":focus-visible") && paused.current.add("focus")}
      onBlur={() => paused.current.delete("focus")}
    >
      <div
        className="relative grid h-[calc(var(--cw)*16/9+48px)] w-full touch-pan-y place-items-center perspective-[1300px] select-none"
        onKeyDown={(e) => {
          if (N <= 1) return;
          if (e.key === "ArrowRight") {
            go(1);
            e.preventDefault();
          }
          if (e.key === "ArrowLeft") {
            go(-1);
            e.preventDefault();
          }
        }}
        onPointerDown={(e) => {
          startX.current = e.clientX;
          swiped.current = false;
        }}
        onPointerUp={(e) => {
          if (startX.current === null || N <= 1) return;
          const dx = e.clientX - startX.current;
          startX.current = null;
          if (Math.abs(dx) > 40) {
            swiped.current = true;
            go(dx < 0 ? 1 : -1);
            setTimeout(() => (swiped.current = false), 0);
          }
        }}
      >
        <div
          ref={ringRef}
          role="group"
          aria-roledescription="carousel"
          aria-label="FIT Sixes moments"
          className="relative aspect-[9/16] w-(--cw) transition-transform duration-900 ease-ring transform-3d"
          style={{ transform: `translateZ(${-radius}px) rotateX(-5deg) rotateY(${-turn * STEP}deg)` }}
        >
          {photos.map((photo, i) => {
            const src = photo.src || photo.url || photo.imageUrl || "";
            const alt = photo.alt || photo.altText || "";
            let d = Math.abs(i - active);
            d = Math.min(d, N - d);
            const front = d === 0;
            const opacity = OPACITY[Math.min(d, OPACITY.length - 1)];
            return (
              <button
                key={photo.id ?? `${src}-${i}`}
                type="button"
                aria-label={`Show photo ${i + 1} of ${N}: ${alt}`}
                aria-current={front}
                tabIndex={front ? 0 : -1}
                onClick={() => {
                  if (swiped.current || N <= 1) return;
                  let k = (i - active + N) % N;
                  if (k > N / 2) k -= N;
                  go(k || 1);
                }}
                className="absolute inset-0 flex flex-col overflow-hidden rounded-md bg-white text-left text-text shadow-[0_22px_44px_rgba(11,127,209,0.24),0_0_0_1px_rgba(11,127,209,0.2)] transition-[opacity,filter] duration-900 focus-visible:-outline-offset-3"
                style={{
                  transform: `rotateY(${i * STEP}deg) translateZ(${radius}px)`,
                  opacity,
                  filter: d ? `brightness(${(1 - d * 0.1).toFixed(2)})${d > 1 ? ` blur(${d - 1}px)` : ""}` : "none",
                }}
              >
                <div className="flex h-[17%] flex-none items-center justify-between border-b-2 border-azure bg-white px-3 text-azure">
                  <img src="/images/fit-sixes-mark.webp" alt="" className="h-[88%] w-auto" />
                  <b className="font-display text-[1.75rem] leading-none font-black">2K26</b>
                </div>
                <img
                  src={src}
                  alt=""
                  loading="lazy"
                  draggable={false}
                  className="h-[63%] w-full flex-none object-cover"
                />
                <div className="flex flex-1 items-center gap-2.5 bg-pale px-3 py-2">
                  <small className="flex-1 text-[0.84rem] leading-[1.15] font-bold">{alt}</small>
                  <div className="barcode h-[34px] flex-[0_0_36%]" />
                </div>
                <div
                  className={`foil pointer-events-none absolute inset-0 mix-blend-soft-light transition-opacity duration-600 ${
                    front ? "opacity-42" : "opacity-0"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {N > 1 && (
        <div className="mt-1.5 flex gap-3">
          {[
            { label: "Previous photo", k: -1, glyph: "‹" },
            { label: "Next photo", k: 1, glyph: "›" },
          ].map((b) => (
            <button
              key={b.label}
              type="button"
              aria-label={b.label}
              onClick={() => go(b.k)}
              className="size-13 -skew-x-12 bg-azure text-2xl text-white hover:bg-text"
            >
              {b.glyph}
            </button>
          ))}
        </div>
      )}

      <p aria-live="polite" className="sr-only">
        {`${activeAlt}, photo ${active + 1} of ${N}`}
      </p>
    </div>
  );
}
