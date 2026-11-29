"use client";

import { useRef } from "react";
import Countdown from "./Countdown";
import StadiumScene from "./StadiumScene";
import { ScrollTrigger, clamp, gsap, prefersReducedMotion, useGSAP } from "@/lib/hooks";

const bez = (a: number, b: number, c: number, t: number) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
const smooth = (p: number) => {
  const fly = clamp(p / 0.62);
  return fly * fly * (3 - 2 * fly);
};

export interface HeroProps {
  eventStartAt?: string | null;
  heroBadgeText?: string;
}

export default function Hero({
  eventStartAt = null,
  heroBadgeText = "Date announcing soon",
}: HeroProps) {
  const pinRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLImageElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const seamRef = useRef<SVGGElement>(null);
  const whiteRef = useRef<SVGCircleElement>(null);
  const trailRef = useRef<SVGSVGElement>(null);
  const trailPathRef = useRef<SVGPathElement>(null);

  useGSAP(
    () => {
      const hero = heroRef.current!,
        copy = copyRef.current!,
        logo = logoRef.current!,
        ball = ballRef.current!,
        seam = seamRef.current!,
        white = whiteRef.current!,
        trail = trailRef.current!,
        trailPath = trailPathRef.current!;
      const reduced = prefersReducedMotion();

      if (reduced) {
        ball.style.display = "none";
        logo.src = "/images/fit-sixes-home.webp";
        return;
      }

      let ballFlight: gsap.core.Timeline | null = null;
      let ready = false;
      const pts = { x0: 0, y0: 0, x1: 0, y1: 0, x2: 0, y2: 0 };
      const lastGeom = { vw: 0, vh: 0, l: 0, t: 0, w: 0, h: 0 };

      // Measure where the ball sits on the logo and rebuild its flight path for this viewport.
      const measure = () => {
        const vw = hero.clientWidth,
          vh = hero.clientHeight,
          phone = vw <= 760,
          size = Math.min(vw, vh) * 0.9;
        const keep = copy.style.transform;
        copy.style.transform = "none";
        const L = logo.getBoundingClientRect(),
          H = hero.getBoundingClientRect();
        copy.style.transform = keep;

        if (L.width <= 0 || L.height <= 0 || vw <= 0 || vh <= 0) {
          return false;
        }

        const relLeft = L.left - H.left;
        const relTop = L.top - H.top;
        const logoReady = logo.complete && logo.naturalWidth > 0;

        if (
          ballFlight &&
          ready === logoReady &&
          lastGeom.vw === vw &&
          lastGeom.vh === vh &&
          Math.abs(lastGeom.l - relLeft) < 0.5 &&
          Math.abs(lastGeom.t - relTop) < 0.5 &&
          Math.abs(lastGeom.w - L.width) < 0.5 &&
          Math.abs(lastGeom.h - L.height) < 0.5
        ) {
          return ready;
        }

        lastGeom.vw = vw;
        lastGeom.vh = vh;
        lastGeom.l = relLeft;
        lastGeom.t = relTop;
        lastGeom.w = L.width;
        lastGeom.h = L.height;

        const x0 = relLeft + L.width * 0.8755,
          y0 = relTop + L.height * (106.5 / 830),
          bd = L.width * 0.113;
        const x1 = vw * (phone ? 0.98 : 0.9),
          y1 = -vh * (phone ? 0.55 : 0.75),
          x2 = vw * 0.5,
          y2 = vh * 0.5;
        const small = bd / (size * 0.98),
          cover = (1.08 * Math.hypot(vw, vh)) / (size * 0.98);

        pts.x0 = x0;
        pts.y0 = y0;
        pts.x1 = x1;
        pts.y1 = y1;
        pts.x2 = x2;
        pts.y2 = y2;

        ballFlight?.kill();
        ballFlight = gsap.timeline({ paused: true, defaults: { duration: 1 } });
        for (const [axis, start, control, end] of [
          ["x", x0, x1, x2],
          ["y", y0, y1, y2],
        ] as const) {
          // Animate along the curve as an offset so equal start and end coordinates also work.
          const position = gsap.quickSetter(ball, axis, "px") as (v: number) => void;
          const curve = { t: 0 };
          position(start - size / 2);
          ballFlight.to(
            curve,
            { t: 1, ease: smooth, onUpdate: () => position(bez(start, control, end, curve.t) - size / 2) },
            0,
          );
        }
        ballFlight.fromTo(
          ball,
          { scale: small },
          { scale: cover, ease: (p: number) => Math.pow(clamp((p - 0.12) / 0.86), 3.1) },
          0,
        );

        ball.style.setProperty("--ball", size + "px");
        trail.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
        ready = logo.complete && logo.naturalWidth > 0;
        return ready;
      };

      const paint = (p: number) => {
        if (!ready) {
          ball.style.opacity = "0";
          trail.style.opacity = "0";
        } else {
          ball.style.opacity = "1";
        }
        ballFlight?.progress(p, false);
        const t = smooth(p);
        seam.setAttribute("transform", `rotate(${(p * 760).toFixed(1)} 100 100)`);
        seam.style.opacity = String(1 - clamp((p - 0.78) / 0.14));
        white.setAttribute("opacity", String(clamp((p - 0.72) / 0.2)));

        if (!ready || t <= 0.002) {
          trailPath.removeAttribute("d");
          trail.style.opacity = "0";
        } else {
          // De Casteljau sub-curve on [t0, t] so a clean tail follows directly behind the ball center.
          const t0 = Math.max(0, t - 0.35);
          const q1x = pts.x0 + (pts.x1 - pts.x0) * t;
          const q1y = pts.y0 + (pts.y1 - pts.y0) * t;
          const bx = bez(pts.x0, pts.x1, pts.x2, t);
          const by = bez(pts.y0, pts.y1, pts.y2, t);

          let sx = pts.x0;
          let sy = pts.y0;
          let cx = q1x;
          let cy = q1y;
          if (t0 > 0) {
            const u = t0 / t;
            sx = bez(pts.x0, q1x, bx, u);
            sy = bez(pts.y0, q1y, by, u);
            cx = q1x + (bx - q1x) * u;
            cy = q1y + (by - q1y) * u;
          }

          trailPath.setAttribute(
            "d",
            `M${sx.toFixed(2)} ${sy.toFixed(2)}Q${cx.toFixed(2)} ${cy.toFixed(2)} ${bx.toFixed(2)} ${by.toFixed(2)}`,
          );
          trail.style.opacity = String(1 - clamp((p - 0.56) / 0.2));
        }

        hero.style.setProperty("--lights", (0.3 + 0.7 * clamp(p / 0.2)).toFixed(3));
        const fade = clamp((p - 0.2) / 0.34);
        copy.style.opacity = String(1 - fade);
        copy.style.transform = `translateY(${-46 * fade}px)`;
      };

      const st = ScrollTrigger.create({
        trigger: pinRef.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => paint(self.progress),
        onRefresh: (self) => {
          measure();
          paint(self.progress);
        },
      });

      const onLogoLoad = () => {
        ScrollTrigger.refresh();
      };
      logo.addEventListener("load", onLogoLoad);
      void document.fonts?.ready.then(() => {
        ScrollTrigger.refresh();
      });

      measure();
      paint(st.progress);
      return () => {
        logo.removeEventListener("load", onLogoLoad);
        ballFlight?.kill();
      };
    },
    { scope: heroRef },
  );

  return (
    <div ref={pinRef} id="heroPin" className="relative h-[380vh] motion-reduce:h-svh">
      <section
        ref={heroRef}
        aria-label="FIT Sixes 2K26"
        className="sticky top-0 h-svh overflow-hidden bg-[linear-gradient(180deg,#020b1b_0,#05203f_45%,#0a4476_72%,#0c5fa8_100%)] text-white"
      >
        <StadiumScene />

        <div ref={copyRef} className="absolute inset-0 z-4 will-change-[opacity,transform]">
          <div className="wrap grid h-full grid-cols-1 content-center items-end justify-items-center pt-[88px] pb-[clamp(24px,5vh,56px)] text-center phone:pt-[86px] phone:pb-[18px]">
            <div className="flex flex-col items-center">
              <h1 className="m-0 leading-[0]">
                <img
                  ref={logoRef}
                  src="/images/fit-sixes-2k26.webp"
                  alt="FIT Sixes 2K26"
                  width={1000}
                  height={830}
                  fetchPriority="high"
                  onLoad={() => ScrollTrigger.refresh()}
                  className="mx-auto h-auto w-[min(100%,56vh,620px)] [filter:drop-shadow(0_0_30px_rgba(88,199,247,0.55))_drop-shadow(0_18px_30px_rgba(2,11,27,0.6))] phone:w-[min(86vw,44vh)]"
                />
              </h1>
              <div className="relative mt-[clamp(4px,1.6vh,18px)] mb-4 inline-block -rotate-[1.8deg] overflow-hidden rounded-lg border-3 border-white bg-ice px-6 py-[9px] font-display text-[clamp(1.45rem,2.6vw,2.3rem)] leading-none font-extrabold text-night uppercase after:absolute after:inset-0 after:w-[45%] after:animate-shine after:bg-[linear-gradient(100deg,transparent,rgba(255,255,255,0.9),transparent)] after:[transform:translateX(-160%)_skewX(-18deg)] after:content-['']">
                {heroBadgeText || "Date announcing soon"}
              </div>
              <Countdown eventStartAt={eventStartAt} />
            </div>
          </div>
          <span className="absolute right-[clamp(16px,5vw,76px)] bottom-[22px] z-5 font-semibold text-ice phone:hidden">
            Scroll to hit the six
          </span>
        </div>

        <svg
          ref={trailRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-7 size-full opacity-0 motion-reduce:hidden"
        >
          <path
            ref={trailPathRef}
            className="fill-none stroke-ice stroke-5 drop-shadow-[0_0_9px_var(--color-sky)] [stroke-linecap:round]"
          />
        </svg>

        <div
          ref={ballRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-8 size-(--ball) origin-center opacity-0 will-change-transform [backface-visibility:hidden]"
        >
          <svg viewBox="0 0 200 200" className="block size-full overflow-visible">
            <defs>
              <radialGradient id="ballFill" cx="38%" cy="32%" r="72%">
                <stop offset="0" stopColor="#fff" />
                <stop offset=".62" stopColor="#f6fbff" />
                <stop offset=".9" stopColor="#d4ecfa" />
                <stop offset="1" stopColor="#a9d6f2" />
              </radialGradient>
              <clipPath id="ballClip">
                <circle cx="100" cy="100" r="98" />
              </clipPath>
            </defs>
            <circle cx="100" cy="100" r="98" fill="url(#ballFill)" />
            <g clipPath="url(#ballClip)">
              <g ref={seamRef} fill="none" stroke="#0b3f8f" strokeWidth="7" strokeLinecap="round">
                <path d="M104 0C160 44 164 150 92 200" />
                <path d="M126 2C182 48 184 154 114 200" />
                <path d="M148 6C202 54 202 158 136 200" />
              </g>
            </g>
            <circle ref={whiteRef} cx="100" cy="100" r="98" fill="#fff" opacity="0" />
          </svg>
        </div>
      </section>
    </div>
  );
}
