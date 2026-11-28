"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import type { UserRole } from "@/lib/types";

export function AuthGuard({
  nextPath,
  allowedRoles = ["CAPTAIN", "ADMIN"],
  children,
}: {
  nextPath: string;
  allowedRoles?: UserRole[];
  children: ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  const loginHref = `/login?next=${encodeURIComponent(nextPath)}`;

  useEffect(() => {
    if (!loading && !user) {
      router.replace(loginHref);
    }
  }, [loading, user, router, loginHref]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl border border-azure/15 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 size-9 animate-spin rounded-full border-4 border-pale border-t-azure" />
          <p className="font-semibold text-night">
            Checking your captain session...
          </p>
          <p className="mt-1 text-sm text-slate">Please wait a moment.</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl border border-azure/15 bg-white p-8 text-center shadow-sm">
          <h2 className="font-display text-3xl font-black text-night uppercase">
            Sign in required
          </h2>
          <p className="mt-2 text-sm text-slate">
            Redirecting you to login to access the captain portal...
          </p>
          <Link
            href={loginHref}
            className="mt-5 inline-flex items-center rounded-lg bg-azure px-5 py-2.5 text-sm font-bold text-white hover:bg-ocean"
          >
            Continue to Login
          </Link>
        </div>
      </div>
    );
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="w-full max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <span className="inline-block rounded-full bg-rose-50 px-3 py-1 text-xs font-bold tracking-wide text-rose-700 uppercase">
            403 Forbidden
          </span>
          <h2 className="mt-3 font-display text-3xl font-black text-night uppercase">
            Captain Access Required
          </h2>
          <p className="mt-2 text-sm text-slate">
            Your account ({user.email}) has the{" "}
            <strong className="text-night">{user.role}</strong> role, which does
            not have permission to manage team registrations here.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="rounded-lg border border-azure/25 px-4 py-2 text-sm font-semibold text-azure hover:bg-pale"
            >
              Back to Home
            </Link>
            {(user.role === "REVIEWER" || user.role === "ADMIN") && (
              <Link
                href="/admin"
                className="rounded-lg bg-azure px-4 py-2 text-sm font-bold text-white hover:bg-ocean"
              >
                Go to Admin Portal
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
