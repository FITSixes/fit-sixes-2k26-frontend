"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/hooks";
import type { PartnerItem } from "@/lib/types";

export interface PartnersProps {
  partners: PartnerItem[];
  partnerSectionLabel?: string;
}

export default function Partners({
  partners,
  partnerSectionLabel = "Our 2025 partners",
}: PartnersProps) {
  const N = partners.length;
  const [part, setPart] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopAuto = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }, []);

  const startAuto = useCallback(() => {
    if (N <= 1 || prefersReducedMotion() || timer.current) return;
    timer.current = setInterval(() => setPart((p) => (p + 1) % N), 3000);
  }, [N]);

  useEffect(() => {
    startAuto();
    return stopAuto;
  }, [startAuto, stopAuto]);

  if (N === 0) {
    return (
      <section
        id="partners"
        className="bg-[linear-gradient(180deg,var(--color-pale),var(--color-white))] py-[clamp(60px,7vw,96px)]"
      >
        <div className="wrap text-center">
          <p className="m-0 text-[clamp(1.3rem,2.7vw,2.5rem)] text-slate">
            {partnerSectionLabel || "Our partners"}
          </p>
          <p className="mt-3 text-slate">Partner announcements coming soon.</p>
        </div>
      </section>
    );
  }

  const activePart = ((part % N) + N) % N;
  const p = partners[activePart];
  const logo = p.logo || p.logoUrl || "";
  const dark = Boolean(p.dark ?? p.isDarkBg ?? p.darkBackground);

  return (
    <section
      id="partners"
      onPointerEnter={stopAuto}
      onPointerLeave={startAuto}
      onFocus={stopAuto}
      onBlur={startAuto}
      className="bg-[linear-gradient(180deg,var(--color-pale),var(--color-white))] py-[clamp(60px,7vw,96px)]"
    >
      <div className="wrap">
        <div className="grid min-h-[min(76vh,680px)] grid-cols-2 items-center gap-[clamp(24px,5vw,72px)] phone:grid-cols-1">
          <div className="relative m-auto grid aspect-square w-[min(520px,82vw)] place-items-center before:orbit-ticks before:absolute before:inset-0 before:animate-spin-slow before:rounded-full before:opacity-62 before:content-[''] after:absolute after:inset-[9%] after:rounded-full after:bg-[radial-gradient(circle,rgba(88,199,247,0.3),transparent_68%)] after:content-['']">
            <div
              className={`relative z-1 grid aspect-square w-[64%] place-items-center rounded-full border border-azure/26 p-[13%] shadow-[0_20px_44px_rgba(11,127,209,0.2)] ${
                dark ? "bg-ocean" : "bg-white"
              }`}
            >
              {p.websiteUrl ? (
                <a
                  href={p.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit ${p.name} website`}
                  className="grid size-full place-items-center"
                >
                  <img src={logo} alt={p.name} loading="lazy" className="max-h-full object-contain" />
                </a>
              ) : (
                <img src={logo} alt={p.name} loading="lazy" className="max-h-full object-contain" />
              )}
            </div>
          </div>
          <div aria-live="polite" className="text-center">
            <p className="m-0 text-[clamp(1.3rem,2.7vw,2.5rem)] text-slate">
              {partnerSectionLabel || "Our 2025 partners"}
            </p>
            <h3 className="mt-1.5 mb-3.5 font-display text-[clamp(3rem,6vw,6rem)] leading-none font-black text-azure uppercase">
              {p.tier} partner
            </h3>
            <span className="inline-block font-display text-[clamp(1.7rem,3.3vw,3.2rem)] leading-[1.05] font-extrabold text-text">
              {p.name}
            </span>
          </div>
        </div>

        {N > 1 && (
          <div className="mt-[clamp(24px,4vw,44px)] flex flex-wrap justify-center gap-[clamp(8px,1.4vw,18px)]">
            {partners.map((t, i) => {
              const tLogo = t.logo || t.logoUrl || "";
              const tDark = Boolean(t.dark ?? t.isDarkBg ?? t.darkBackground);
              return (
                <button
                  key={t.id ?? `${t.name}-${i}`}
                  type="button"
                  aria-label={`Show ${t.name}`}
                  aria-pressed={i === activePart}
                  onClick={() => {
                    setPart(i);
                    stopAuto();
                  }}
                  className={`grid aspect-square w-[clamp(66px,9vw,116px)] place-items-center rounded-[2px] p-2.5 shadow-[0_0_0_1px_rgba(11,127,209,0.2)] aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-azure ${
                    tDark ? "bg-ocean" : "bg-white"
                  }`}
                >
                  <img src={tLogo} alt="" loading="lazy" className="max-h-full object-contain" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
