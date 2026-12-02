import Link from "next/link";
import type { ReactNode } from "react";

export interface AuthShellProps {
  title: string;
  subtitle?: string;
  badge?: string;
  maxWidth?: "md" | "lg";
  footer?: ReactNode;
  children: ReactNode;
}

export default function AuthShell({
  title,
  subtitle,
  badge = "Team Portal",
  maxWidth = "md",
  footer,
  children,
}: AuthShellProps) {
  const widthClass = maxWidth === "lg" ? "max-w-[560px]" : "max-w-[460px]";

  return (
    <div className="relative flex min-h-svh flex-col overflow-x-clip bg-[linear-gradient(160deg,#020b1b_0%,#04162e_40%,#072a52_76%,#0c5fa8_100%)] text-white">
      {/* Subtle stadium floodlight glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,rgba(88,199,247,0.18),transparent_42%),radial-gradient(circle_at_85%_18%,rgba(11,127,209,0.24),transparent_46%),radial-gradient(circle_at_50%_100%,rgba(201,241,255,0.12),transparent_52%)]"
      />

      <header className="relative z-10 border-b border-ice/15 bg-night/45 backdrop-blur-sm">
        <div className="wrap flex items-center justify-between gap-4 py-3">
          <Link
            href="/"
            className="inline-flex items-center gap-3 rounded-lg text-white transition-opacity hover:opacity-90"
          >
            <img
              src="/images/fit-sixes-mark.webp"
              alt="FIT Sixes 2K26"
              className="h-12 w-auto sm:h-14"
            />
            <span className="font-display text-2xl leading-none font-black tracking-wide uppercase sm:text-3xl">
              FIT Sixes <span className="text-sky">2K26</span>
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex min-h-[42px] -skew-x-12 items-center border border-ice/45 bg-night/50 px-4 py-2 text-sm font-semibold text-ice transition-colors hover:border-white hover:bg-azure hover:text-white phone:skew-x-0"
          >
            <span className="skew-x-12 phone:skew-x-0">&larr; Back to home</span>
          </Link>
        </div>
      </header>

      <main className="wrap relative z-10 flex flex-1 flex-col items-center justify-center py-10 sm:py-14">
        <div className={`w-full ${widthClass}`}>
          <div className="mb-6 text-center">
            {badge ? (
              <span className="mb-3 inline-block -rotate-1 rounded border-2 border-white/90 bg-ice px-3.5 py-1 font-display text-sm leading-none font-extrabold tracking-wider text-night uppercase shadow-sm">
                {badge}
              </span>
            ) : null}
            <h1 className="font-display text-[clamp(2.5rem,5vw,3.6rem)] leading-[0.92] font-black tracking-wide text-white uppercase">
              {title}
            </h1>
            {subtitle ? (
              <p className="mx-auto mt-2.5 max-w-[44ch] text-base text-ice/90">
                {subtitle}
              </p>
            ) : null}
          </div>

          <section
            aria-label={title}
            className="rounded-2xl border border-ice/30 bg-white p-6 text-text shadow-[0_24px_60px_rgba(2,11,27,0.55)] sm:p-8"
          >
            {children}
          </section>

          {footer ? (
            <div className="mt-5 text-center text-sm text-ice/90">{footer}</div>
          ) : null}
        </div>
      </main>

      <footer className="relative z-10 py-4 text-center text-xs text-ice/70">
        IT Faculty Students&apos; Union &middot; University of Moratuwa
      </footer>
    </div>
  );
}
