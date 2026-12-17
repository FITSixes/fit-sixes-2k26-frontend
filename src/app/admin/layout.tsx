"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { LoadingState } from "@/components/admin/AdminUi";

interface NavItem {
  href: string;
  label: string;
  adminOnly?: boolean;
  exact?: boolean;
}

const ADMIN_NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/teams", label: "Team Reviews" },
  { href: "/admin/add-team", label: "Add Team", adminOnly: true },
  { href: "/admin/draw", label: "Team Draw", adminOnly: true },
  { href: "/admin/cms", label: "CMS & Announcements" },
  { href: "/admin/config", label: "Event Config", adminOnly: true },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isAuthorized =
    user !== null && (user.role === "REVIEWER" || user.role === "ADMIN");

  useEffect(() => {
    if (!loading && !user) {
      const next = encodeURIComponent(pathname || "/admin");
      router.replace(`/login?next=${next}`);
    }
  }, [loading, user, pathname, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-pale p-6 sm:p-10">
        <div className="mx-auto max-w-5xl">
          <LoadingState label="Verifying committee session..." />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-pale p-6">
        <div className="w-full max-w-md rounded-2xl border border-azure/20 bg-white p-8 text-center shadow-sm">
          <h1 className="font-display text-3xl font-black text-text uppercase">
            Sign In Required
          </h1>
          <p className="mt-2 text-sm text-slate">
            Redirecting you to login for committee access...
          </p>
          <Link
            href={`/login?next=${encodeURIComponent(pathname || "/admin")}`}
            className="mt-5 inline-flex rounded-lg bg-azure px-5 py-2.5 text-sm font-semibold text-white hover:bg-ocean"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-pale p-6">
        <div className="w-full max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <p className="font-display text-5xl font-black text-rose-700">403</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-text uppercase">
            Access Forbidden
          </h1>
          <p className="mt-2 text-sm text-slate">
            Signed in as <strong className="text-text">{user.email}</strong> (
            <span className="font-mono">{user.role}</span>). Committee{" "}
            <span className="font-mono">REVIEWER</span> or{" "}
            <span className="font-mono">ADMIN</span> access is required for the
            back office.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-lg bg-azure px-4 py-2 text-sm font-semibold text-white hover:bg-ocean"
            >
              Captain Dashboard
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-azure/25 bg-white px-4 py-2 text-sm font-semibold text-text hover:bg-pale"
            >
              Back to Home
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  const visibleNav = ADMIN_NAV_ITEMS.filter(
    (item) => !item.adminOnly || user.role === "ADMIN",
  );

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-pale text-text">
      <header className="border-b border-white/10 bg-night text-white">
        <div className="wrap flex flex-wrap items-center justify-between gap-4 py-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <img
                src="/images/fit-sixes-mark.webp"
                alt="FIT Sixes 2K26"
                className="h-10 w-auto"
              />
              <div>
                <span className="block font-display text-2xl leading-none font-black tracking-wide uppercase">
                  FIT Sixes Back Office
                </span>
                <span className="text-xs text-ice/80">
                  Committee &amp; Operations Console
                </span>
              </div>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="rounded-full border border-sky/40 bg-deep px-3 py-1 font-semibold text-ice">
              {user.fullName} · {user.role}
            </span>
            <Link
              href="/"
              className="rounded-lg border border-white/25 px-3 py-1.5 font-semibold text-white hover:bg-white/10"
            >
              Public Site
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-lg bg-azure px-3 py-1.5 font-semibold text-white hover:bg-ocean"
            >
              Logout
            </button>
          </div>
        </div>

        <nav
          aria-label="Admin navigation"
          className="wrap flex flex-wrap gap-2 border-t border-white/10 py-2.5"
        >
          {visibleNav.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                  active
                    ? "bg-azure text-white"
                    : "text-ice/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="wrap py-7">{children}</main>
    </div>
  );
}
