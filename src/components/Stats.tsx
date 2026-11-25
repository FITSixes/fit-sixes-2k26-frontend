"use client";

import { useRef } from "react";
import { STATS } from "@/lib/data";
import { gsap, prefersReducedMotion, useGSAP, useNearViewport } from "@/lib/hooks";

const format = (n: number) => n.toLocaleString("en-US") + "+";

function Stat({ value, label, bg }: (typeof STATS)[number]) {
  const ref = useRef<HTMLDivElement>(null);
  const numRef = useRef<HTMLElement>(null);
  // Fetch the background photo shortly before the panel scrolls into view.
  const near = useNearViewport(ref);

  // Count up from zero the first time the panel is mostly on screen.
  useGSAP(
    () => {
      const el = numRef.current!;
      if (prefersReducedMotion() || !("IntersectionObserver" in window)) return;
      const counter = { v: 0 };
      const io = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          io.disconnect();
          gsap.to(counter, {
            v: value,
            duration: 0.8,
            ease: "power3.out",
            onUpdate: () => (el.textContent = format(Math.round(counter.v))),
          });
        },
        { threshold: 0.45 },
      );
      io.observe(el);
      return () => io.disconnect();
    },
    { scope: ref },
  );

  return (
    <div
      ref={ref}
      className="sticky top-0 grid h-svh place-content-center overflow-hidden bg-sea bg-cover bg-[center_34%] px-4 text-center text-white bg-blend-luminosity before:absolute before:inset-0 before:bg-azure/62 before:content-['']"
      style={near ? { backgroundImage: `url(${bg})` } : undefined}
    >
      <strong
        ref={numRef}
        className="relative block font-display text-[clamp(7rem,27vw,27rem)] leading-[1.02] font-black tabular-nums"
      >
        {format(value)}
      </strong>
      <span className="relative mt-1 block font-display text-[clamp(2.4rem,8vw,7.2rem)] leading-none font-extrabold uppercase">
        {label}
      </span>
    </div>
  );
}

export default function Stats() {
  return (
    <section aria-label="FIT Sixes in numbers" className="relative">
      {STATS.map((s) => (
        <Stat key={s.label} {...s} />
      ))}
    </section>
  );
}
