"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { NAV_LINKS } from "@/lib/data";
import { ScrollTrigger, clamp, prefersReducedMotion, useGSAP } from "@/lib/hooks";

export default function Nav() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrollSolid, setScrollSolid] = useState(false);
  const [scrollShowLogo, setScrollShowLogo] = useState(false);

  // The nav turns solid near the end of the hero and shows its logo part way through.
  useGSAP(
    () => {
      if (!isHome) {
        setScrollSolid(true);
        setScrollShowLogo(true);
        return;
      }
      const update = () => {
        const pin = document.getElementById("heroPin");
        if (!pin) {
          setScrollSolid(false);
          setScrollShowLogo(false);
          return;
        }
        const vh = innerHeight;
        const range = pin.offsetHeight - vh;
        const y = scrollY;
        const p = prefersReducedMotion() ? 0 : clamp(y / Math.max(1, range));
        setScrollSolid(p > 0.84 || y > range - vh * 0.04);
        setScrollShowLogo(y > range * 0.42);
      };
      ScrollTrigger.create({ start: 0, end: "max", onUpdate: update, onRefresh: update });
      update();
    },
    { dependencies: [isHome], revertOnUpdate: true },
  );

  const solid = !isHome || scrollSolid;
  const showLogo = !isHome || scrollShowLogo;
  const close = () => setOpen(false);
  const dashboardHref =
    user && (user.role === "REVIEWER" || user.role === "ADMIN") ? "/admin" : "/dashboard";

  const handleLogout = async () => {
    close();
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const linkHover = solid ? "hover:text-azure" : "hover:text-sky";
  const btnBase =
    "inline-flex min-h-[42px] items-center border px-4 py-2 -skew-x-12 tablet:justify-center tablet:skew-x-0";
  const login = solid
    ? "border-azure bg-white/72 text-azure"
    : "border-white bg-night/35 text-white tablet:border-azure tablet:bg-white tablet:text-azure";
  const signup = solid
    ? "border-azure bg-azure text-white"
    : "border-white bg-white text-night tablet:border-azure tablet:bg-azure tablet:text-white";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-5 px-[clamp(16px,5vw,76px)] py-2.5 transition-[background] duration-300 ${
        solid ? "bg-white/95 text-text shadow-[0_1px_0_rgba(11,127,209,0.2)]" : "text-white"
      }`}
    >
      <Link
        href="/#home"
        className={`transition-opacity duration-250 ${showLogo ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        <img src="/images/fit-sixes-mark.webp" alt="FIT Sixes home" className="h-[clamp(62px,6.6vw,84px)] w-auto" />
      </Link>

      <button
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="links"
        onClick={() => setOpen((o) => !o)}
        className={`hidden size-[46px] text-[1.4rem] tablet:block ${
          solid
            ? "bg-white text-azure shadow-[0_0_0_1px_rgba(11,127,209,0.35)]"
            : "bg-white/14 text-white shadow-[0_0_0_1px_rgba(255,255,255,0.5)]"
        }`}
      >
        &#9776;
      </button>

      <nav
        id="links"
        aria-label="Main"
        onClick={(e) => (e.target as HTMLElement).closest("a") && close()}
        className={`flex items-center gap-[clamp(16px,2.3vw,36px)] font-semibold tablet:absolute tablet:top-[calc(100%-4px)] tablet:right-4 tablet:w-[min(280px,calc(100vw-32px))] tablet:flex-col tablet:items-stretch tablet:rounded-xl tablet:border tablet:border-azure/25 tablet:bg-white tablet:p-4 tablet:text-text tablet:shadow-[0_16px_32px_rgba(11,127,209,0.18)] ${
          open ? "" : "tablet:hidden"
        }`}
      >
        {NAV_LINKS.map((l) => (
          <Link key={l.label} href={l.href} className={linkHover}>
            {l.label}
          </Link>
        ))}
        {user ? (
          <>
            <Link href={dashboardHref} className={`${btnBase} ${login}`}>
              Dashboard
            </Link>
            <button type="button" onClick={handleLogout} className={`${btnBase} ${signup}`}>
              Logout
            </button>
          </>
        ) : (
          <>
            <Link href="/login" className={`${btnBase} ${login}`}>
              Login
            </Link>
            <Link href="/signup" className={`${btnBase} ${signup}`}>
              Sign up
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
