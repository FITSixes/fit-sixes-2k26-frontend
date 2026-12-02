"use client";

import { useEffect, useRef, useState } from "react";
import type { WinnerItem } from "@/lib/types";

function cardStyle(k: number, win: number, step: number, n: number) {
  let o = k - win;
  if (n > 2) {
    if (o > n / 2) o -= n;
    if (o < -n / 2) o += n;
  }
  const a = Math.abs(o);
  return {
    front: o === 0,
    style: {
      transform: `translate(-50%,-50%) translateX(${o * step}px) translateZ(${o ? -190 - (a - 1) * 90 : 60}px) rotateY(${o ? (o > 0 ? -20 : 20) : 0}deg) scale(${o ? (a === 1 ? 0.82 : 0.66) : 1})`,
      opacity: o ? (a === 1 ? 0.72 : 0.34) : 1,
      zIndex: 20 - a,
      visibility: a > 2 ? ("hidden" as const) : ("visible" as const),
    },
  };
}

export default function Winners({ winners }: { winners: WinnerItem[] }) {
  const N = winners.length;
  const [win, setWin] = useState(0);
  // Horizontal spacing between cards; the server uses a desktop default until measured.
  const [step, setStep] = useState(640 * 0.46);
  const firstCard = useRef<HTMLButtonElement>(null);
  const swipeX = useRef<number | null>(null);

  useEffect(() => {
    if (N === 0) return;
    const measure = () => {
      const width = firstCard.current?.offsetWidth || 640;
      setStep(width * (innerWidth < 760 ? 0.5 : 0.46));
    };
    measure();
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, [N]);

  if (N === 0) {
    return (
      <section id="winners" className="overflow-hidden bg-[linear-gradient(180deg,var(--color-white),var(--color-pale))] py-[clamp(64px,8vw,104px)]">
        <div className="wrap">
          <h2 className="big text-[clamp(3.8rem,8vw,8rem)] text-azure">Winners</h2>
          <p className="mt-4 text-slate">Past tournament champions will be showcased here soon.</p>
        </div>
      </section>
    );
  }

  const activeWin = ((win % N) + N) % N;
  const show = (i: number) => setWin(((i % N) + N) % N);
  const arrow = "size-13 -skew-x-12 bg-azure text-2xl text-white hover:bg-text phone:size-[46px]";

  return (
    <section id="winners" className="overflow-hidden bg-[linear-gradient(180deg,var(--color-white),var(--color-pale))] py-[clamp(64px,8vw,104px)]">
      <div className="wrap">
        <div className="mb-[clamp(30px,5vw,60px)] flex items-center justify-between gap-4 phone:mb-6">
          <h2 className="big text-[clamp(3.8rem,8vw,8rem)] text-azure">Winners</h2>
          {N > 1 && (
            <div className="flex gap-2.5">
              <button type="button" aria-label="Previous winners" onClick={() => show(activeWin - 1)} className={arrow}>
                &#8249;
              </button>
              <button type="button" aria-label="Next winners" onClick={() => show(activeWin + 1)} className={arrow}>
                &#8250;
              </button>
            </div>
          )}
        </div>

        <div
          className="relative h-[clamp(250px,40vw,520px)] touch-pan-y perspective-[1500px] select-none"
          onPointerDown={(e) => (swipeX.current = e.clientX)}
          onPointerUp={(e) => {
            if (swipeX.current === null || N <= 1) return;
            const d = e.clientX - swipeX.current;
            swipeX.current = null;
            if (Math.abs(d) > 40) show(activeWin + (d < 0 ? 1 : -1));
          }}
        >
          {winners.map((w, k) => {
            const img = w.img || w.imageUrl || "";
            const team = w.team || w.teamName || "";
            const title = w.title || `${w.editionYear} champions`;
            const { front, style } = cardStyle(k, activeWin, step, N);
            return (
              <button
                key={w.id ?? `${img}-${k}`}
                ref={k === 0 ? firstCard : undefined}
                type="button"
                aria-label={`${title}, ${team}`}
                tabIndex={front ? 0 : -1}
                onClick={() => show(k)}
                style={style}
                className="absolute top-1/2 left-1/2 m-0 aspect-[3/2] w-[min(760px,84vw)] overflow-hidden rounded border border-white/90 bg-deep p-0 text-white shadow-[0_24px_46px_rgba(11,127,209,0.28)] transition-[transform,opacity] duration-[700ms,550ms] ease-card after:absolute after:inset-[45%_0_0] after:bg-[linear-gradient(180deg,transparent,rgba(8,58,99,0.88))] after:content-['']"
              >
                <img src={img} alt="" loading="lazy" draggable={false} className="size-full object-cover" />
                <span className="absolute inset-x-0 bottom-[clamp(10px,2vw,22px)] z-1 text-center">
                  <b className="block font-display text-[clamp(1.7rem,3.6vw,3.3rem)] leading-none font-black uppercase">
                    {team}
                  </b>
                  <small className="text-[clamp(0.92rem,1.3vw,1.14rem)] font-semibold">{title}</small>
                </span>
              </button>
            );
          })}
        </div>

        {N > 1 && (
          <div className="mt-[22px] flex justify-center gap-1">
            {winners.map((w, k) => {
              const title = w.title || `${w.editionYear} champions`;
              return (
                <button
                  key={w.id ?? `${w.img || w.imageUrl || ""}-${k}`}
                  type="button"
                  aria-label={`Show ${title}`}
                  aria-current={k === activeWin}
                  onClick={() => show(k)}
                  className="h-[30px] w-8 px-1 py-[13px]"
                >
                  <i className={`block h-[3px] w-6 ${k === activeWin ? "bg-azure" : "bg-azure/26"}`} />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
