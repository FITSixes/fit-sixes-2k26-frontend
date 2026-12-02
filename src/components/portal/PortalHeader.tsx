"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";

export function PortalPublicHeader({
  active = "how-to-register",
}: {
  active?: "how-to-register" | "register" | "dashboard";
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-azure/15 bg-white/95 backdrop-blur">
      <div className="wrap flex min-h-[72px] flex-wrap items-center justify-between gap-4 py-2.5">
        <Link href="/" className="flex items-center gap-3">
          <img
            src="/images/fit-sixes-mark.webp"
            alt="FIT Sixes 2K26"
            className="h-12 w-auto"
          />
          <span className="font-display text-2xl font-black tracking-wide text-night uppercase">
            FIT Sixes 2K26
          </span>
        </Link>

        <nav
          aria-label="Portal navigation"
          className="flex flex-wrap items-center gap-4 text-sm font-semibold text-text"
        >
          <Link href="/" className="hover:text-azure">
            Home
          </Link>
          <Link
            href="/how-to-register"
            className={
              active === "how-to-register" ? "text-azure" : "hover:text-azure"
            }
          >
            How to Register
          </Link>
          <Link
            href="/dashboard"
            className={
              active === "dashboard" ? "text-azure" : "hover:text-azure"
            }
          >
            Dashboard
          </Link>
          <Link
            href="/register"
            className="inline-flex min-h-[40px] -skew-x-12 items-center bg-azure px-4 py-2 font-bold text-white transition hover:bg-ocean"
          >
            <span className="skew-x-12">Register Team</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function PortalShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      router.push("/login");
    } finally {
      setLoggingOut(false);
    }
  }

  const navLinkClass = (href: string) =>
    `rounded-md px-3 py-1.5 text-sm font-semibold transition ${
      pathname === href
        ? "bg-pale text-azure"
        : "text-text/80 hover:bg-pale/60 hover:text-azure"
    }`;

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,var(--color-pale)_0%,var(--color-white)_280px)] text-text">
      <header className="sticky top-0 z-40 border-b border-azure/15 bg-white/95 backdrop-blur">
        <div className="wrap flex min-h-[72px] flex-wrap items-center justify-between gap-4 py-2.5">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-3">
              <img
                src="/images/fit-sixes-mark.webp"
                alt="FIT Sixes 2K26"
                className="h-11 w-auto"
              />
              <span className="font-display text-2xl font-black tracking-wide text-night uppercase">
                FIT Sixes 2K26
              </span>
            </Link>

            <nav
              aria-label="Captain Portal"
              className="flex flex-wrap items-center gap-1"
            >
              <Link href="/" className={navLinkClass("/")}>
                Home
              </Link>
              <Link
                href="/how-to-register"
                className={navLinkClass("/how-to-register")}
              >
                How to Register
              </Link>
              <Link href="/dashboard" className={navLinkClass("/dashboard")}>
                Dashboard
              </Link>
              <Link href="/register" className={navLinkClass("/register")}>
                Register Team
              </Link>
              {user?.role === "ADMIN" && (
                <Link href="/admin" className={navLinkClass("/admin")}>
                  Admin
                </Link>
              )}
            </nav>
          </div>

          {user && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="text-right leading-tight">
                <p className="text-sm font-bold text-night">{user.fullName}</p>
                <p className="text-xs text-slate">
                  {user.email} · {user.role}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-lg border border-azure/25 bg-white px-3 py-1.5 text-sm font-semibold text-azure transition hover:bg-pale disabled:opacity-60"
              >
                {loggingOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="wrap py-8 pb-16">
        <div className="mb-8 border-b border-azure/15 pb-5">
          <h1 className="big text-[clamp(2.6rem,5vw,4.2rem)] text-night">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-2 max-w-3xl text-base text-slate">{subtitle}</p>
          )}
        </div>
        {children}
      </main>
    </div>
  );
}
