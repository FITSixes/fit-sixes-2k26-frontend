"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, normalizeHowToRegisterData } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type {
  Announcement,
  DivisionConfig,
  HowToRegisterData,
  PaymentSlip,
  Player,
  Team,
} from "@/lib/types";
import { AuthGuard } from "@/components/portal/AuthGuard";
import { PaymentSlipUploadForm } from "@/components/portal/PaymentSlipUploadForm";
import { PortalShell } from "@/components/portal/PortalHeader";
import { SlipPreviewModal } from "@/components/portal/SlipPreviewModal";
import { SquadEditor } from "@/components/portal/SquadEditor";
import {
  AnnouncementSeverityBadge,
  PaymentSlipStatusBadge,
  TeamStatusBadge,
} from "@/components/portal/StatusBadge";
import {
  filterUpgradePlans,
  formatDateTime,
  formatLkr,
  getDivisionLabel,
  isSquadEditable,
  mapPortalApiError,
} from "@/components/portal/portalUtils";

function getTeamSlips(team: Team): PaymentSlip[] {
  if (team.paymentSlips && team.paymentSlips.length > 0) {
    return team.paymentSlips;
  }
  return team.latestSlip ? [team.latestSlip] : [];
}

function TeamMetadataEditor({
  team,
  divisionsConfig,
  onSaved,
  onCancel,
}: {
  team: Team;
  divisionsConfig?: DivisionConfig[];
  onSaved: (updated: Team) => void;
  onCancel: () => void;
}) {
  const [teamName, setTeamName] = useState(team.teamName);
  const [organizationName, setOrganizationName] = useState(
    team.organizationName,
  );
  const [captainName, setCaptainName] = useState(team.captainName);
  const [captainEmail, setCaptainEmail] = useState(team.captainEmail);
  const [captainPhone, setCaptainPhone] = useState(team.captainPhone);
  const [viceCaptainPhone, setViceCaptainPhone] = useState(
    team.viceCaptainPhone ?? "",
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const updated = await apiFetch<Team>(`/api/v1/teams/${team.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          teamName: teamName.trim(),
          organizationName: organizationName.trim(),
          captainName: captainName.trim(),
          captainEmail: captainEmail.trim(),
          captainPhone: captainPhone.trim(),
          viceCaptainPhone: viceCaptainPhone.trim() || null,
        }),
      });
      onSaved(updated);
    } catch (err) {
      setError(
        mapPortalApiError(err, "Failed to update team information.").message,
      );
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-azure/25 bg-white px-3 py-2 text-sm text-night focus:border-azure focus:outline-none";

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-azure/20 bg-pale/45 p-4"
    >
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold text-night">
          Edit Team Info ({getDivisionLabel(team.division, divisionsConfig)})
        </h4>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-semibold text-slate hover:text-night"
        >
          Cancel
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate">
            Team Name *
          </label>
          <input
            type="text"
            required
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate">
            Organization Name *
          </label>
          <input
            type="text"
            required
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate">
            Captain Name *
          </label>
          <input
            type="text"
            required
            value={captainName}
            onChange={(e) => setCaptainName(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate">
            Captain Email *
          </label>
          <input
            type="email"
            required
            value={captainEmail}
            onChange={(e) => setCaptainEmail(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate">
            Captain Phone *
          </label>
          <input
            type="tel"
            required
            value={captainPhone}
            onChange={(e) => setCaptainPhone(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate">
            Vice-Captain Phone
          </label>
          <input
            type="tel"
            value={viceCaptainPhone}
            onChange={(e) => setViceCaptainPhone(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-azure/25 bg-white px-4 py-2 text-xs font-semibold text-slate hover:text-night"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-azure px-4 py-2 text-xs font-bold text-white hover:bg-ocean disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Team Details"}
        </button>
      </div>
    </form>
  );
}

function DashboardContent() {
  const { user, refreshAuth } = useAuth();
  const [teams, setTeams] = useState<Team[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [howToData, setHowToData] = useState<HowToRegisterData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Email verification resend state
  const [resendingEmail, setResendingEmail] = useState(false);
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [refreshingUser, setRefreshingUser] = useState(false);

  // Per-team UI toggles
  const [editingTeamInfoId, setEditingTeamInfoId] = useState<string | null>(
    null,
  );
  const [editingSquadTeamId, setEditingSquadTeamId] = useState<string | null>(
    null,
  );
  const [uploadingSlipTeamId, setUploadingSlipTeamId] = useState<string | null>(
    null,
  );
  const [confirmWithdrawTeamId, setConfirmWithdrawTeamId] = useState<
    string | null
  >(null);
  const [actionBusyTeamId, setActionBusyTeamId] = useState<string | null>(null);
  const [teamActionFeedback, setTeamActionFeedback] = useState<
    Record<string, { type: "error" | "success"; text: string }>
  >({});

  // Slip preview modal
  const [previewSlip, setPreviewSlip] = useState<PaymentSlip | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [teamsRaw, announcementsRaw, guideRaw] = await Promise.all([
        apiFetch<Team[] | { teams?: Team[] }>("/api/v1/teams/my", {
          method: "GET",
        }),
        apiFetch<Announcement[] | { announcements?: Announcement[] }>(
          "/api/v1/teams/announcements",
          { method: "GET" },
        ).catch(() => []),
        apiFetch<HowToRegisterData>("/api/v1/public/how-to-register", {
          method: "GET",
        }).catch(() => null),
      ]);

      const teamList = Array.isArray(teamsRaw)
        ? teamsRaw
        : Array.isArray(teamsRaw?.teams)
          ? teamsRaw.teams
          : [];
      const rawAnnouncements = Array.isArray(announcementsRaw)
        ? announcementsRaw
        : Array.isArray(announcementsRaw?.announcements)
          ? announcementsRaw.announcements
          : [];

      const relevantAnnouncements = rawAnnouncements
        .filter(
          (a) =>
            a.targetAudience === "CAPTAINS" || a.targetAudience === "ALL",
        )
        .sort((a, b) => Number(b.isPinned) - Number(a.isPinned));

      setTeams(teamList);
      setAnnouncements(relevantAnnouncements);
      setHowToData(guideRaw ? normalizeHowToRegisterData(guideRaw) : null);
    } catch (err) {
      setLoadError(
        mapPortalApiError(err, "Unable to load your dashboard data.").message,
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  async function handleResendVerification() {
    setResendingEmail(true);
    setResendStatus(null);
    try {
      await apiFetch<void>("/api/v1/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify({}),
      });
      setResendStatus(
        "Verification link sent! Please check your email inbox and spam folder.",
      );
    } catch (err) {
      setResendStatus(
        mapPortalApiError(err, "Unable to resend verification email.").message,
      );
    } finally {
      setResendingEmail(false);
    }
  }

  async function handleRefreshAuth() {
    setRefreshingUser(true);
    try {
      await refreshAuth();
    } finally {
      setRefreshingUser(false);
    }
  }

  function updateTeamInState(teamId: string, updater: (t: Team) => Team) {
    setTeams((prev) => prev.map((t) => (t.id === teamId ? updater(t) : t)));
  }

  async function handleResubmitTeam(teamId: string) {
    setActionBusyTeamId(teamId);
    setTeamActionFeedback((prev) => {
      const copy = { ...prev };
      delete copy[teamId];
      return copy;
    });
    try {
      const updated = await apiFetch<Team>(`/api/v1/teams/${teamId}/submit`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      updateTeamInState(teamId, (prev) => ({ ...prev, ...updated }));
      setTeamActionFeedback((prev) => ({
        ...prev,
        [teamId]: {
          type: "success",
          text: "Team re-submitted for committee verification.",
        },
      }));
    } catch (err) {
      setTeamActionFeedback((prev) => ({
        ...prev,
        [teamId]: {
          type: "error",
          text: mapPortalApiError(err, "Failed to submit team.").message,
        },
      }));
    } finally {
      setActionBusyTeamId(null);
    }
  }

  async function handleWithdrawTeam(teamId: string) {
    setActionBusyTeamId(teamId);
    setTeamActionFeedback((prev) => {
      const copy = { ...prev };
      delete copy[teamId];
      return copy;
    });
    try {
      const updated = await apiFetch<Team>(
        `/api/v1/teams/${teamId}/withdraw`,
        {
          method: "POST",
          body: JSON.stringify({}),
        },
      );
      updateTeamInState(teamId, (prev) => ({
        ...prev,
        ...updated,
        status: updated?.status ?? "WITHDRAWN",
      }));
      setConfirmWithdrawTeamId(null);
      setTeamActionFeedback((prev) => ({
        ...prev,
        [teamId]: {
          type: "success",
          text: "Team registration has been withdrawn.",
        },
      }));
    } catch (err) {
      setTeamActionFeedback((prev) => ({
        ...prev,
        [teamId]: {
          type: "error",
          text: mapPortalApiError(err, "Unable to withdraw team.").message,
        },
      }));
    } finally {
      setActionBusyTeamId(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* Email verification banner */}
      {user && !user.emailVerifiedAt && (
        <section
          aria-label="Email verification notice"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold">
                Verify your email address ({user.email})
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-900">
                You can draft teams and build squads now, but you must verify
                your email before submitting a registration to the organizing
                committee. Please check your inbox and spam folder for the
                verification link, or resend it below.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={resendingEmail}
                onClick={handleResendVerification}
                className="rounded-lg bg-amber-800 px-4 py-2 text-xs font-bold text-white transition hover:bg-amber-900 disabled:opacity-60"
              >
                {resendingEmail ? "Sending..." : "Resend Verification Email"}
              </button>
              <button
                type="button"
                disabled={refreshingUser}
                onClick={handleRefreshAuth}
                className="rounded-lg border border-amber-400 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
              >
                {refreshingUser ? "Checking..." : "Refresh"}
              </button>
            </div>
          </div>
          {resendStatus && (
            <p className="mt-2.5 text-xs font-semibold text-amber-900">
              {resendStatus}
            </p>
          )}
        </section>
      )}

      {/* Top quick bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-azure/15 bg-white px-5 py-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div>
            <span className="block text-xs text-slate">Squad Lock Deadline</span>
            <strong className="text-night">
              {formatDateTime(howToData?.squadLockAt)}
            </strong>
          </div>
          <div>
            <span className="block text-xs text-slate">Registration Closes</span>
            <strong className="text-night">
              {formatDateTime(howToData?.registrationCloseAt)}
            </strong>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/how-to-register"
            className="inline-flex min-h-[40px] items-center rounded-lg border border-azure/25 bg-white px-4 py-2 text-sm font-semibold text-azure hover:bg-pale"
          >
            Registration Guide
          </Link>
          <Link
            href="/register"
            className="inline-flex min-h-[40px] items-center rounded-lg bg-azure px-5 py-2 text-sm font-bold text-white hover:bg-ocean"
          >
            + Register New Team
          </Link>
        </div>
      </div>

      {/* Announcements Feed */}
      <section aria-labelledby="announcements-heading" className="space-y-3">
        <h2 id="announcements-heading" className="big text-3xl text-night">
          Captain Announcements
        </h2>

        {announcements.length === 0 ? (
          <div className="rounded-2xl border border-azure/15 bg-white px-5 py-4 text-sm text-slate">
            No tournament announcements at the moment.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {announcements.map((item) => (
              <article
                key={item.id}
                className={`rounded-2xl border bg-white p-5 shadow-xs ${
                  item.isPinned ? "border-azure/45" : "border-azure/15"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AnnouncementSeverityBadge severity={item.severity} />
                    {item.isPinned && (
                      <span className="rounded-full bg-pale px-2 py-0.5 text-[11px] font-bold text-azure uppercase">
                        Pinned
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate">
                    {formatDateTime(item.publishedAt ?? item.createdAt, "")}
                  </span>
                </div>
                <h3 className="mt-2.5 text-base font-bold text-night">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm whitespace-pre-line text-text/90">
                  {item.body}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Owned Teams */}
      <section aria-labelledby="my-teams-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="my-teams-heading" className="big text-3xl text-night">
            My Registered Teams ({teams.length})
          </h2>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            disabled={loading}
            className="rounded-lg border border-azure/25 bg-white px-3.5 py-1.5 text-xs font-semibold text-azure hover:bg-pale disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh Teams"}
          </button>
        </div>

        {loading && (
          <div className="rounded-2xl border border-azure/15 bg-white p-10 text-center">
            <div className="mx-auto mb-3 size-8 animate-spin rounded-full border-4 border-pale border-t-azure" />
            <p className="text-sm font-semibold text-night">
              Loading your teams...
            </p>
          </div>
        )}

        {!loading && loadError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800">
            <p className="font-semibold">{loadError}</p>
            <button
              type="button"
              onClick={() => void loadDashboard()}
              className="mt-3 rounded-lg bg-azure px-4 py-2 text-xs font-bold text-white hover:bg-ocean"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !loadError && teams.length === 0 && (
          <div className="rounded-2xl border border-azure/15 bg-white p-10 text-center shadow-xs">
            <h3 className="big text-3xl text-night">No Teams Registered Yet</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate">
              Register your squad in a few minutes, save your roster draft, and
              upload your bank payment slip for verification.
            </p>
            <Link
              href="/register"
              className="mt-5 inline-flex min-h-[44px] items-center rounded-lg bg-azure px-6 py-2.5 text-sm font-bold text-white hover:bg-ocean"
            >
              Register Your First Team
            </Link>
          </div>
        )}

        {!loading &&
          !loadError &&
          teams.map((team) => {
            const currentPlan = howToData?.registrationPlans?.find(
              (p) => p.code === team.registrationPlan,
            );
            const groupTeams = team.registrationGroupId
              ? teams.filter(
                  (t) =>
                    t.registrationGroupId === team.registrationGroupId &&
                    t.status !== "WITHDRAWN" &&
                    t.status !== "REJECTED",
                )
              : [];
            // One set of plan links per plan: show them on the group's first active card.
            const isPlanLead =
              Boolean(currentPlan) && groupTeams[0]?.id === team.id;
            const canUpgrade =
              isPlanLead &&
              filterUpgradePlans(howToData?.registrationPlans ?? [], currentPlan, {
                mens: currentPlan?.mensTeams ?? 0,
                womens: currentPlan?.womensTeams ?? 0,
              }).length > 0;
            // Any plan, until a team of the registration is approved.
            const canChangePlan =
              isPlanLead && !groupTeams.some((t) => t.status === "APPROVED");
            const slips = getTeamSlips(team);
            const players = team.players ?? [];
            const squadUnlocked = isSquadEditable(
              team.status,
              howToData?.squadLockAt,
            );
            const canEditMetadata =
              team.status === "DRAFT" || team.status === "CHANGES_REQUESTED";
            const canUploadSlip =
              team.status === "DRAFT" || team.status === "CHANGES_REQUESTED";
            const canWithdraw =
              team.status !== "WITHDRAWN" && team.status !== "REJECTED";
            const isEditingInfo = editingTeamInfoId === team.id;
            const isEditingSquad = editingSquadTeamId === team.id;
            const isUploadingSlip = uploadingSlipTeamId === team.id;
            const feedback = teamActionFeedback[team.id];

            return (
              <article
                key={team.id}
                className="space-y-5 rounded-2xl border border-azure/15 bg-white p-6 shadow-xs"
              >
                {/* Team Card Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-azure/10 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="font-display text-3xl font-black text-night uppercase">
                        {team.teamName}
                      </h3>
                      <TeamStatusBadge status={team.status} />
                      {team.registrationCode && (
                        <span className="rounded-md bg-pale px-2.5 py-0.5 font-mono text-xs font-bold text-azure">
                          {team.registrationCode}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-slate">
                      {getDivisionLabel(
                        team.division,
                        howToData?.divisionsConfig,
                      )}{" "}
                      · {team.organizationName} ·{" "}
                      {team.planTotalLkr != null ? "Plan Total" : "Entry Fee"}:{" "}
                      <strong className="text-night">
                        {formatLkr(team.planTotalLkr ?? team.feeAmountLkr)}
                      </strong>
                      {team.registrationPlan && (
                        <span className="ml-2 rounded-md bg-pale px-2 py-0.5 font-mono text-[11px] font-bold text-azure">
                          {team.registrationPlan}
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    {canUpgrade && (
                      <Link
                        href={`/register?upgradeFrom=${encodeURIComponent(team.id)}`}
                        className="rounded-lg border border-azure/25 bg-white px-4 py-2 text-xs font-bold text-azure hover:bg-pale"
                      >
                        Upgrade Plan
                      </Link>
                    )}
                    {canChangePlan && (
                      <Link
                        href={`/register?changeFrom=${encodeURIComponent(team.id)}`}
                        className="rounded-lg border border-azure/25 bg-white px-4 py-2 text-xs font-bold text-azure hover:bg-pale"
                      >
                        Change Plan
                      </Link>
                    )}
                    {team.status === "DRAFT" && (
                      <Link
                        href={`/register?teamId=${encodeURIComponent(team.id)}`}
                        className="rounded-lg bg-azure px-4 py-2 text-xs font-bold text-white hover:bg-ocean"
                      >
                        Resume Draft
                      </Link>
                    )}

                    {team.status === "CHANGES_REQUESTED" && (
                      <button
                        type="button"
                        disabled={actionBusyTeamId === team.id}
                        onClick={() => handleResubmitTeam(team.id)}
                        className="rounded-lg bg-azure px-4 py-2 text-xs font-bold text-white hover:bg-ocean disabled:opacity-60"
                      >
                        {actionBusyTeamId === team.id
                          ? "Submitting..."
                          : "Re-submit for Verification"}
                      </button>
                    )}

                    {canEditMetadata && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingTeamInfoId(isEditingInfo ? null : team.id)
                        }
                        className="rounded-lg border border-azure/25 px-3.5 py-2 text-xs font-semibold text-azure hover:bg-pale"
                      >
                        {isEditingInfo ? "Close Info Editor" : "Edit Team Info"}
                      </button>
                    )}

                    {squadUnlocked && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingSquadTeamId(isEditingSquad ? null : team.id)
                        }
                        className="rounded-lg border border-azure/25 px-3.5 py-2 text-xs font-semibold text-azure hover:bg-pale"
                      >
                        {isEditingSquad ? "Close Squad Editor" : "Edit Squad"}
                      </button>
                    )}

                    {canUploadSlip && (
                      <button
                        type="button"
                        onClick={() =>
                          setUploadingSlipTeamId(
                            isUploadingSlip ? null : team.id,
                          )
                        }
                        className="rounded-lg border border-azure/25 px-3.5 py-2 text-xs font-semibold text-azure hover:bg-pale"
                      >
                        {isUploadingSlip
                          ? "Cancel Upload"
                          : team.status === "CHANGES_REQUESTED"
                            ? "Re-upload Payment Slip"
                            : "Upload Payment Slip"}
                      </button>
                    )}

                    {canWithdraw && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmWithdrawTeamId(
                            confirmWithdrawTeamId === team.id ? null : team.id,
                          )
                        }
                        className="rounded-lg border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        Withdraw
                      </button>
                    )}
                  </div>
                </div>

                {/* Review Notes */}
                {team.reviewNotes && (
                  <div
                    className={`rounded-xl border px-4 py-3 text-sm ${
                      team.status === "CHANGES_REQUESTED" ||
                      team.status === "REJECTED"
                        ? "border-orange-300 bg-orange-50 text-orange-950"
                        : "border-azure/20 bg-pale/60 text-deep"
                    }`}
                  >
                    <p className="text-xs font-bold tracking-wide uppercase">
                      Committee Review Notes
                    </p>
                    <p className="mt-1">{team.reviewNotes}</p>
                  </div>
                )}

                {/* Action feedback */}
                {feedback && (
                  <div
                    role="status"
                    className={`rounded-xl border px-4 py-3 text-sm font-medium ${
                      feedback.type === "error"
                        ? "border-rose-200 bg-rose-50 text-rose-800"
                        : "border-emerald-200 bg-emerald-50 text-emerald-800"
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                {/* Withdraw confirmation bar */}
                {confirmWithdrawTeamId === team.id && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900">
                    <p>
                      Withdraw <strong>{team.teamName}</strong>? This releases
                      your team slot and marks the registration as{" "}
                      <strong>WITHDRAWN</strong>.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmWithdrawTeamId(null)}
                        className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-900"
                      >
                        Keep Team
                      </button>
                      <button
                        type="button"
                        disabled={actionBusyTeamId === team.id}
                        onClick={() => handleWithdrawTeam(team.id)}
                        className="rounded-lg bg-rose-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-rose-800 disabled:opacity-60"
                      >
                        {actionBusyTeamId === team.id
                          ? "Withdrawing..."
                          : "Confirm Withdraw"}
                      </button>
                    </div>
                  </div>
                )}

                {/* Inline Team Metadata Editor */}
                {isEditingInfo && (
                  <TeamMetadataEditor
                    team={team}
                    divisionsConfig={howToData?.divisionsConfig}
                    onCancel={() => setEditingTeamInfoId(null)}
                    onSaved={(updated) => {
                      updateTeamInState(team.id, (prev) => ({
                        ...prev,
                        ...updated,
                      }));
                      setEditingTeamInfoId(null);
                      setTeamActionFeedback((prev) => ({
                        ...prev,
                        [team.id]: {
                          type: "success",
                          text: "Team contact details updated.",
                        },
                      }));
                    }}
                  />
                )}

                {/* Inline Slip Re-upload Form */}
                {isUploadingSlip && (
                  <div className="rounded-xl border border-azure/20 bg-pale/35 p-5">
                    <h4 className="mb-4 text-sm font-bold text-night">
                      Upload New Payment Slip
                    </h4>
                    <PaymentSlipUploadForm
                      teamId={team.id}
                      defaultAmountLkr={
                        team.planTotalLkr ?? team.feeAmountLkr
                      }
                      submitLabel="Upload Payment Slip"
                      onUploaded={(slip) => {
                        updateTeamInState(team.id, (prev) => ({
                          ...prev,
                          latestSlip: slip,
                          paymentSlips: [
                            slip,
                            ...(prev.paymentSlips ?? []).filter(
                              (s) => s.id !== slip.id,
                            ),
                          ],
                        }));
                        setUploadingSlipTeamId(null);
                        setTeamActionFeedback((prev) => ({
                          ...prev,
                          [team.id]: {
                            type: "success",
                            text: "New payment slip uploaded. Remember to re-submit your team if changes were requested.",
                          },
                        }));
                      }}
                    />
                  </div>
                )}

                {/* Inline Squad Editor */}
                {isEditingSquad ? (
                  <div className="rounded-xl border border-azure/20 bg-pale/25 p-5">
                    <h4 className="mb-4 text-sm font-bold text-night">
                      Edit Squad Roster
                    </h4>
                    <SquadEditor
                      teamId={team.id}
                      division={team.division}
                      divisionsConfig={howToData?.divisionsConfig}
                      initialPlayers={players}
                      captainName={team.captainName}
                      disabled={!squadUnlocked}
                      submitLabel="Save Squad Changes"
                      onSaved={(savedPlayers: Player[]) => {
                        updateTeamInState(team.id, (prev) => ({
                          ...prev,
                          players: savedPlayers,
                        }));
                        setEditingSquadTeamId(null);
                        setTeamActionFeedback((prev) => ({
                          ...prev,
                          [team.id]: {
                            type: "success",
                            text: "Squad roster updated.",
                          },
                        }));
                      }}
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    {/* Squad Summary */}
                    <div className="rounded-xl border border-azure/10 bg-pale/30 p-4">
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <h4 className="text-xs font-bold tracking-wider text-deep uppercase">
                          Squad ({players.length} Players)
                        </h4>
                        <span className="text-[11px] font-semibold text-slate">
                          {squadUnlocked
                            ? "Squad unlocked for edits"
                            : "Squad locked"}
                        </span>
                      </div>
                      {players.length === 0 ? (
                        <p className="text-xs text-slate">
                          No players added yet.
                        </p>
                      ) : (
                        <ul className="divide-y divide-azure/10 text-xs">
                          {players.map((p, idx) => (
                            <li
                              key={p.id || idx}
                              className="flex flex-wrap items-center justify-between gap-2 py-1.5"
                            >
                              <span className="font-semibold text-night">
                                {p.fullName}
                                {p.isCaptain && (
                                  <span className="ml-1.5 rounded bg-azure px-1.5 py-0.5 text-[10px] font-bold text-white uppercase">
                                    C
                                  </span>
                                )}
                                {p.isSubstitute && (
                                  <span className="ml-1.5 rounded bg-pale px-1.5 py-0.5 text-[10px] font-semibold text-slate uppercase">
                                    Sub
                                  </span>
                                )}
                              </span>
                              <span className="text-slate">
                                {p.role.replace("_", " ")} ·{" "}
                                {p.identifierNumber}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Payment Slips Summary */}
                    <div className="rounded-xl border border-azure/10 bg-pale/30 p-4">
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <h4 className="text-xs font-bold tracking-wider text-deep uppercase">
                          Payment Slips ({slips.length})
                        </h4>
                        <span className="text-[11px] text-slate">
                          Submitted:{" "}
                          {formatDateTime(team.submittedAt, "Not submitted")}
                        </span>
                      </div>

                      {slips.length === 0 ? (
                        <p className="text-xs text-slate">
                          No payment slip uploaded yet.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {slips.map((slip) => (
                            <div
                              key={slip.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-azure/10 bg-white px-3 py-2 text-xs"
                            >
                              <div>
                                <div className="flex items-center gap-2">
                                  <PaymentSlipStatusBadge status={slip.status} />
                                  <span className="font-bold text-night">
                                    {slip.bankName}
                                  </span>
                                </div>
                                <p className="mt-1 text-slate">
                                  Ref: {slip.referenceNumber} ·{" "}
                                  {formatLkr(slip.paidAmountLkr)}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setPreviewSlip(slip)}
                                className="rounded-md border border-azure/25 px-3 py-1.5 font-semibold text-azure hover:bg-pale"
                              >
                                View Slip
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
      </section>

      <SlipPreviewModal
        slip={previewSlip}
        onClose={() => setPreviewSlip(null)}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AuthGuard nextPath="/dashboard" allowedRoles={["CAPTAIN", "ADMIN"]}>
      <PortalShell
        title="Captain Dashboard"
        subtitle="Track your team registrations, read committee announcements, update squads before the lock deadline, and manage payment slips."
      >
        <DashboardContent />
      </PortalShell>
    </AuthGuard>
  );
}
