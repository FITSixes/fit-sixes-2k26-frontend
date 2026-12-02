"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch, apiFetchPaginated } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Announcement, EventConfig, Team } from "@/lib/types";
import { ErrorBanner, LoadingState } from "@/components/admin/AdminUi";
import { formatDateTime, getErrorMessage } from "@/components/admin/admin-utils";

interface OverviewStats {
  pendingTeams: number | null;
  totalTeams: number | null;
  announcementsCount: number | null;
  eventConfig: EventConfig | null;
}

export default function AdminOverviewPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [stats, setStats] = useState<OverviewStats>({
    pendingTeams: null,
    totalTeams: null,
    announcementsCount: null,
    eventConfig: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);

      try {
        const [pendingRes, totalRes, announcementsRes, configRes] =
          await Promise.allSettled([
            apiFetchPaginated<Team>(
              "/api/v1/admin/teams?status=PENDING_VERIFICATION&page=1&limit=1",
              { method: "GET" },
            ),
            apiFetchPaginated<Team>("/api/v1/admin/teams?page=1&limit=1", {
              method: "GET",
            }),
            apiFetch<Announcement[]>("/api/v1/admin/announcements", {
              method: "GET",
            }),
            isAdmin
              ? apiFetch<EventConfig>("/api/v1/admin/event-config", {
                  method: "GET",
                })
              : Promise.resolve(null),
          ]);

        if (cancelled) return;

        setStats({
          pendingTeams:
            pendingRes.status === "fulfilled"
              ? (pendingRes.value.pagination?.total ??
                pendingRes.value.data.length)
              : null,
          totalTeams:
            totalRes.status === "fulfilled"
              ? (totalRes.value.pagination?.total ?? totalRes.value.data.length)
              : null,
          announcementsCount:
            announcementsRes.status === "fulfilled" &&
            Array.isArray(announcementsRes.value)
              ? announcementsRes.value.length
              : null,
          eventConfig:
            configRes.status === "fulfilled" ? configRes.value : null,
        });
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Failed to load admin overview."));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="big text-4xl text-text sm:text-5xl">
            Committee Overview
          </h1>
          <p className="mt-1 text-sm text-slate">
            Review team registrations, verify payment slips, publish
            announcements, and manage tournament content.
          </p>
        </div>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError(null)} />

      {loading ? (
        <LoadingState label="Loading committee metrics..." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-azure/15 bg-white p-5 shadow-xs">
            <p className="text-xs font-semibold text-slate uppercase">
              Pending Verification
            </p>
            <p className="mt-2 font-display text-5xl font-black text-amber-600">
              {stats.pendingTeams ?? "—"}
            </p>
            <p className="mt-1 text-xs text-slate">
              Teams awaiting slip &amp; squad review
            </p>
          </div>

          <div className="rounded-2xl border border-azure/15 bg-white p-5 shadow-xs">
            <p className="text-xs font-semibold text-slate uppercase">
              Total Teams
            </p>
            <p className="mt-2 font-display text-5xl font-black text-azure">
              {stats.totalTeams ?? "—"}
            </p>
            <p className="mt-1 text-xs text-slate">
              Across all divisions &amp; statuses
            </p>
          </div>

          <div className="rounded-2xl border border-azure/15 bg-white p-5 shadow-xs">
            <p className="text-xs font-semibold text-slate uppercase">
              Announcements
            </p>
            <p className="mt-2 font-display text-5xl font-black text-text">
              {stats.announcementsCount ?? "—"}
            </p>
            <p className="mt-1 text-xs text-slate">
              Published &amp; draft notices
            </p>
          </div>

          {isAdmin && (
            <div className="rounded-2xl border border-azure/15 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-slate uppercase">
                Tournament Status
              </p>
              <p className="mt-2 font-display text-3xl font-black text-text uppercase">
                {stats.eventConfig
                  ? stats.eventConfig.isPreviewMode
                    ? "Preview Mode"
                    : "Live Mode"
                  : "—"}
              </p>
              <p className="mt-1 text-xs text-slate">
                Event Start:{" "}
                {formatDateTime(stats.eventConfig?.eventStartAt ?? null)}
              </p>
            </div>
          )}
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-3">
        <Link
          href="/admin/teams"
          className="group rounded-2xl border border-azure/20 bg-white p-6 shadow-xs transition hover:border-azure hover:shadow-md"
        >
          <p className="text-xs font-bold tracking-wider text-azure uppercase">
            Reviewer + Admin
          </p>
          <h2 className="mt-1 font-display text-3xl font-extrabold text-text uppercase group-hover:text-azure">
            Team Reviews
          </h2>
          <p className="mt-2 text-sm text-slate">
            Filter registrations by status or division, inspect 6–8 player
            squads, preview 60s signed payment slips, and approve or request
            changes.
          </p>
          <span className="mt-4 inline-block text-sm font-semibold text-azure">
            Open Team Queue &rarr;
          </span>
        </Link>

        <Link
          href={isAdmin ? "/admin/cms" : "/admin/cms?tab=announcements"}
          className="group rounded-2xl border border-azure/20 bg-white p-6 shadow-xs transition hover:border-azure hover:shadow-md"
        >
          <p className="text-xs font-bold tracking-wider text-azure uppercase">
            {isAdmin ? "Admin + Reviewer (Announcements)" : "Reviewer"}
          </p>
          <h2 className="mt-1 font-display text-3xl font-extrabold text-text uppercase group-hover:text-azure">
            CMS &amp; Announcements
          </h2>
          <p className="mt-2 text-sm text-slate">
            {isAdmin
              ? "Manage winners, partners, gallery & PhotoRing media (R2 uploads), stats, announcements, user roles, and audit logs."
              : "Create, edit, pin, and publish announcements for captains and the public site."}
          </p>
          <span className="mt-4 inline-block text-sm font-semibold text-azure">
            Open CMS &rarr;
          </span>
        </Link>

        {isAdmin && (
          <Link
            href="/admin/config"
            className="group rounded-2xl border border-azure/20 bg-white p-6 shadow-xs transition hover:border-azure hover:shadow-md"
          >
            <p className="text-xs font-bold tracking-wider text-azure uppercase">
              Admin Only
            </p>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-text uppercase group-hover:text-azure">
              Event Config
            </h2>
            <p className="mt-2 text-sm text-slate">
              Configure event date, registration &amp; squad lock windows, hero
              badge copy, preview notice, divisions fees/caps, and registration
              guide markdown.
            </p>
            <span className="mt-4 inline-block text-sm font-semibold text-azure">
              Edit Event Config &rarr;
            </span>
          </Link>
        )}
      </div>
    </div>
  );
}
