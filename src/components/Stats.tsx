"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP, useNearViewport } from "@/lib/hooks";
import type { StatItem } from "@/lib/types";

const format = (n: number, suffix: string) => n.toLocaleString("en-US") + suffix;

function Stat({ value, label, bg, backgroundImageUrl, suffix }: StatItem) {
  const ref = useRef<HTMLDivElement>(null);
  const numRef = useRef<HTMLElement>(null);
  // Fetch the background photo shortly before the panel scrolls into view.
  const near = useNearViewport(ref);
  const bgUrl = bg || backgroundImageUrl || "";
  const safeSuffix = suffix ?? "";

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
            onUpdate: () => (el.textContent = format(Math.round(counter.v), safeSuffix)),
          });
        },
        { threshold: 0.45 },
      );
      io.observe(el);
      return () => io.disconnect();
    },
    { scope: ref, dependencies: [value, safeSuffix] },
  );

  return (
    <div
      ref={ref}
      className="sticky top-0 grid h-svh place-content-center overflow-hidden bg-sea bg-cover bg-[center_34%] px-4 text-center text-white bg-blend-luminosity before:absolute before:inset-0 before:bg-azure/62 before:content-['']"
      style={near && bgUrl ? { backgroundImage: `url(${bgUrl})` } : undefined}
    >
      <strong
        ref={numRef}
        className="relative block font-display text-[clamp(7rem,27vw,27rem)] leading-[1.02] font-black tabular-nums"
      >
        {format(value, safeSuffix)}
      </strong>
      <span className="relative mt-1 block font-display text-[clamp(2.4rem,8vw,7.2rem)] leading-none font-extrabold uppercase">
        {label}
      </span>
    </div>
  );
}

export default function Stats({ stats }: { stats: StatItem[] }) {
  if (!stats.length) return null;

  return (
    <section aria-label="FIT Sixes in numbers" className="relative">
      {stats.map(({ key: statKey, ...rest }) => (
        <Stat key={rest.id ?? statKey ?? rest.label} {...rest} />
      ))}
    </section>
  );
}
