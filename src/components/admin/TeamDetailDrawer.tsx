"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { PaymentSlip, Team } from "@/lib/types";
import { PaymentSlipUploadForm } from "@/components/portal/PaymentSlipUploadForm";
import { PendingChangesSummary } from "@/components/portal/PendingChangesSummary";
import { getMissingDetails } from "@/components/portal/portalUtils";
import { SquadEditor } from "@/components/portal/SquadEditor";
import { TeamMetadataEditor } from "@/components/portal/TeamMetadataEditor";
import {
  ErrorBanner,
  LoadingState,
  ModalDrawer,
  StatusBadge,
  SuccessBanner,
  adminInputClass,
  adminLabelClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
} from "./AdminUi";
import {
  SLIP_STATUS_BADGES,
  TEAM_STATUS_BADGES,
  formatCurrencyLkr,
  formatDateTime,
  formatDivisionLabel,
  formatFileSize,
  getErrorMessage,
} from "./admin-utils";

type DraftEditor = "info" | "squad" | "slip";

type ReviewDecision = "APPROVE" | "REQUEST_CHANGES" | "REJECT" | "WAITLIST";

interface SignedDownloadUrlResponse {
  url?: string;
  downloadUrl?: string;
  signedUrl?: string;
  expiresInSeconds?: number;
  mimeType?: string;
}

interface ReviewResponse {
  teamId?: string;
  registrationCode?: string | null;
  status?: Team["status"];
  slipStatus?: string;
  reviewedAt?: string;
}

export function TeamDetailDrawer({
  teamId,
  onClose,
  onReviewed,
}: {
  teamId: string | null;
  onClose: () => void;
  onReviewed: () => void;
}) {
  const { user } = useAuth();
  const [team, setTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedSlip, setSelectedSlip] = useState<PaymentSlip | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewMime, setPreviewMime] = useState<string>("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewRemainingSec, setPreviewRemainingSec] = useState<number>(0);

  const [decision, setDecision] = useState<ReviewDecision>("APPROVE");
  const [slipId, setSlipId] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  // Completing a captain's draft on their behalf
  const [editor, setEditor] = useState<DraftEditor | null>(null);
  const [submittingDraft, setSubmittingDraft] = useState(false);

  // Accepting or declining a captain's edits
  const [changeNotes, setChangeNotes] = useState("");
  const [reviewingChanges, setReviewingChanges] = useState(false);

  const loadTeam = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Team>(`/api/v1/admin/teams/${id}`, {
        method: "GET",
      });
      setTeam(data);
      const slips = data.paymentSlips ?? (data.latestSlip ? [data.latestSlip] : []);
      const defaultSlip = slips[0]?.id ?? "";
      setSlipId(defaultSlip);
      setNotes(data.reviewNotes ?? "");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load team details."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setEditor(null);
    setChangeNotes("");
    if (!teamId) {
      setTeam(null);
      setSelectedSlip(null);
      setPreviewUrl(null);
      setPreviewRemainingSec(0);
      setSubmitError(null);
      setSubmitSuccess(null);
      return;
    }
    setSelectedSlip(null);
    setPreviewUrl(null);
    setPreviewError(null);
    setPreviewRemainingSec(0);
    setDecision("APPROVE");
    setSubmitError(null);
    setSubmitSuccess(null);
    void loadTeam(teamId);
  }, [teamId, loadTeam]);

  useEffect(() => {
    if (previewRemainingSec <= 0) return;
    const timer = window.setInterval(() => {
      setPreviewRemainingSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [previewRemainingSec]);

  const handleLoadSlipPreview = async (slip: PaymentSlip) => {
    setSelectedSlip(slip);
    setPreviewLoading(true);
    setPreviewError(null);
    setPreviewUrl(null);
    try {
      const res = await apiFetch<SignedDownloadUrlResponse>(
        `/api/v1/payment-slips/${slip.id}/download-url`,
        { method: "GET" },
      );
      const url = res.url || res.downloadUrl || res.signedUrl;
      if (!url) {
        throw new Error("Signed URL was missing in server response.");
      }
      setPreviewUrl(url);
      setPreviewMime(res.mimeType || slip.fileMimeType || "");
      setPreviewRemainingSec(res.expiresInSeconds ?? 60);
    } catch (err) {
      setPreviewError(getErrorMessage(err, "Could not generate signed slip URL."));
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleEdited = async (message: string) => {
    if (!team) return;
    setEditor(null);
    setSubmitError(null);
    setSubmitSuccess(message);
    await loadTeam(team.id);
    onReviewed();
  };

  const handleReviewChanges = async (choice: "ACCEPT" | "DECLINE") => {
    if (!team?.pendingChanges) return;
    const trimmed = changeNotes.trim();
    if (choice === "DECLINE" && !trimmed) {
      setSubmitSuccess(null);
      setSubmitError("Write a note telling the captain why, then decline.");
      return;
    }
    setReviewingChanges(true);
    setSubmitError(null);
    setSubmitSuccess(null);
    try {
      await apiFetch<Team>(`/api/v1/admin/teams/${team.id}/changes/review`, {
        method: "POST",
        body: JSON.stringify({
          decision: choice,
          requestedAt: team.pendingChanges.requestedAt,
          ...(trimmed ? { notes: trimmed } : {}),
        }),
      });
      setChangeNotes("");
      setSubmitSuccess(
        choice === "ACCEPT"
          ? "Changes accepted and applied to the team."
          : "Changes declined. The captain sees your note on their dashboard.",
      );
    } catch (err) {
      setSubmitError(getErrorMessage(err, "Failed to review the changes."));
    } finally {
      // Also after an error: the captain may have sent newer changes.
      await loadTeam(team.id);
      onReviewed();
      setReviewingChanges(false);
    }
  };

  const handleSubmitDraft = async () => {
    if (!team) return;
    if (
      !window.confirm(
        `Submit "${team.teamName}" on behalf of the captain?${
          missing.length > 0 ? ` Still missing: ${missing.join(", ")}.` : ""
        } The captain will be emailed that the team was submitted.`,
      )
    ) {
      return;
    }
    setSubmittingDraft(true);
    setSubmitError(null);
    setSubmitSuccess(null);
    try {
      const updated = await apiFetch<Team>(`/api/v1/teams/${team.id}/submit`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      setEditor(null);
      setSubmitSuccess(
        updated.status === "WAITLISTED"
          ? "Team submitted, but the division is full, so it was waitlisted."
          : "Team submitted. Check the payment slip, then approve it below.",
      );
      await loadTeam(team.id);
      onReviewed();
    } catch (err) {
      setSubmitError(getErrorMessage(err, "Failed to submit this team."));
    } finally {
      setSubmittingDraft(false);
    }
  };

  const requiresNotes = decision === "REQUEST_CHANGES" || decision === "REJECT";

  const handleSubmitReview = async (event: FormEvent) => {
    event.preventDefault();
    if (!team) return;

    const trimmedNotes = notes.trim();
    if (requiresNotes && !trimmedNotes) {
      setSubmitError(
        "Reviewer notes are required when requesting changes or rejecting a team.",
      );
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      const payload: {
        decision: ReviewDecision;
        slipId?: string;
        notes?: string;
      } = { decision };

      if (slipId) {
        payload.slipId = slipId;
      }
      if (trimmedNotes) {
        payload.notes = trimmedNotes;
      }

      const result = await apiFetch<ReviewResponse>(
        `/api/v1/admin/teams/${team.id}/review`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
      );

      setSubmitSuccess(
        `Decision recorded: ${result?.status ?? decision}${
          result?.registrationCode ? ` (${result.registrationCode})` : ""
        }.`,
      );
      await loadTeam(team.id);
      onReviewed();
    } catch (err) {
      setSubmitError(getErrorMessage(err, "Failed to submit team review."));
    } finally {
      setSubmitting(false);
    }
  };

  const slips = team
    ? team.paymentSlips && team.paymentSlips.length > 0
      ? team.paymentSlips
      : team.latestSlip
        ? [team.latestSlip]
        : []
    : [];

  const players = team?.players ?? [];
  const isDraft = team?.status === "DRAFT";
  // Reviewers can record decisions, but only admins can edit or submit a team.
  const isAdmin = user?.role === "ADMIN";
  const isOpen = team?.status !== "WITHDRAWN" && team?.status !== "REJECTED";
  const canSubmit = isDraft || team?.status === "CHANGES_REQUESTED";
  const missing = team && isOpen ? getMissingDetails(team) : [];
  const isPdfPreview =
    previewMime.toLowerCase().includes("pdf") ||
    selectedSlip?.fileMimeType?.toLowerCase().includes("pdf") ||
    previewUrl?.toLowerCase().includes(".pdf");

  return (
    <ModalDrawer
      open={Boolean(teamId)}
      onClose={onClose}
      wide
      title={team ? team.teamName : "Team Review"}
      subtitle={
        team
          ? `${formatDivisionLabel(team.division)} · ${team.organizationName}${
              team.registrationCode ? ` · ${team.registrationCode}` : ""
            }`
          : "Loading registration details..."
      }
    >
      {loading && <LoadingState label="Loading team registration..." />}
      {!loading && error && <ErrorBanner message={error} />}

      {!loading && team && (
        <div className="space-y-6">
          {/* Team Summary */}
          <section className="rounded-xl border border-azure/15 bg-pale/40 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge
                    label={
                      TEAM_STATUS_BADGES[team.status]?.label ?? team.status
                    }
                    className={
                      TEAM_STATUS_BADGES[team.status]?.className ??
                      "border-slate/30 bg-white text-slate"
                    }
                  />
                  {team.registrationCode && (
                    <span className="rounded-md bg-night px-2 py-0.5 font-mono text-xs font-semibold text-ice">
                      {team.registrationCode}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm text-slate">
                  {team.planTotalLkr != null ? "Plan total" : "Fee"}:{" "}
                  <strong className="text-text">{formatCurrencyLkr(team.planTotalLkr ?? team.feeAmountLkr)}</strong>
                  {team.registrationPlan ? ` (${team.registrationPlan})` : ""}{" "}
                  · Submitted:{" "}
                  <strong className="text-text">
                    {formatDateTime(team.submittedAt)}
                  </strong>
                </p>
              </div>
              {team.reviewedAt && (
                <p className="text-xs text-slate">
                  Last reviewed {formatDateTime(team.reviewedAt)}
                </p>
              )}
            </div>

            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
              <div className="rounded-lg bg-white p-3">
                <p className="text-xs font-semibold text-slate uppercase">
                  Captain
                </p>
                <p className="mt-1 font-semibold text-text">{team.captainName}</p>
                <p className="text-xs text-slate">{team.captainEmail}</p>
                <p className="text-xs text-slate">{team.captainPhone}</p>
              </div>
              <div className="rounded-lg bg-white p-3">
                <p className="text-xs font-semibold text-slate uppercase">
                  Organization
                </p>
                <p className="mt-1 font-semibold text-text">
                  {team.organizationName}
                </p>
                <p className="text-xs text-slate">
                  {formatDivisionLabel(team.division)}
                </p>
              </div>
              <div className="rounded-lg bg-white p-3">
                <p className="text-xs font-semibold text-slate uppercase">
                  Vice Captain / Notes
                </p>
                <p className="mt-1 text-xs text-text">
                  Vice Captain: {team.viceCaptainPhone || "—"}
                </p>
                {team.reviewNotes && (
                  <p className="mt-1 text-xs text-amber-800">
                    Notes: {team.reviewNotes}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Squad Roster */}
          <section className="rounded-xl border border-azure/15 bg-white">
            <div className="flex items-center justify-between border-b border-azure/15 px-4 py-3">
              <h3 className="font-display text-lg font-extrabold tracking-wide text-text uppercase">
                Squad Roster ({players.length})
              </h3>
            </div>
            {players.length === 0 ? (
              <p className="p-4 text-sm text-slate">
                No players have been added to this team yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-pale/60 text-xs font-semibold text-slate uppercase">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Player</th>
                      <th className="px-3 py-2">Role</th>
                      <th className="px-3 py-2">Tag</th>
                      <th className="px-3 py-2">Identifier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-azure/10">
                    {players.map((player, index) => (
                      <tr key={player.id} className="hover:bg-pale/30">
                        <td className="px-3 py-2 text-xs text-slate">
                          {index + 1}
                        </td>
                        <td className="px-3 py-2 font-medium text-text">
                          {player.fullName}
                        </td>
                        <td className="px-3 py-2 text-xs text-slate">
                          {player.role.replace(/_/g, " ")}
                        </td>
                        <td className="px-3 py-2 text-xs">
                          {player.isCaptain ? (
                            <span className="rounded bg-azure/15 px-2 py-0.5 font-semibold text-azure">
                              Captain
                            </span>
                          ) : player.isSubstitute ? (
                            <span className="rounded bg-slate/10 px-2 py-0.5 font-medium text-slate">
                              Sub
                            </span>
                          ) : (
                            <span className="text-slate">Playing VI</span>
                          )}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs text-text">
                          {player.identifierType}: {player.identifierNumber || "missing"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Payment Slips + 60s Signed URL Preview */}
          <section className="rounded-xl border border-azure/15 bg-white p-4">
            <h3 className="font-display text-lg font-extrabold tracking-wide text-text uppercase">
              Payment Slips ({slips.length})
            </h3>
            {slips.length === 0 ? (
              <p className="mt-2 text-sm text-slate">
                No payment slips uploaded for this team yet.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {slips.map((slip) => {
                  const badge = SLIP_STATUS_BADGES[slip.status];
                  const isActivePreview = selectedSlip?.id === slip.id;
                  return (
                    <div
                      key={slip.id}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${
                        isActivePreview
                          ? "border-azure bg-pale/50"
                          : "border-azure/15 bg-white"
                      }`}
                    >
                      <div className="space-y-0.5 text-sm">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-text">
                            {slip.bankName}
                          </span>
                          <span className="text-xs text-slate">
                            ({slip.paymentMethod.replace(/_/g, " ")})
                          </span>
                          <StatusBadge
                            label={badge?.label ?? slip.status}
                            className={
                              badge?.className ??
                              "border-slate/30 bg-white text-slate"
                            }
                          />
                        </div>
                        <p className="text-xs text-slate">
                          Ref:{" "}
                          <strong className="font-mono text-text">
                            {slip.referenceNumber}
                          </strong>{" "}
                          · Amount:{" "}
                          <strong className="text-text">
                            {formatCurrencyLkr(slip.paidAmountLkr)}
                          </strong>{" "}
                          · Paid: {formatDateTime(slip.paidAt)}
                        </p>
                        <p className="text-xs text-slate">
                          {slip.fileMimeType} ·{" "}
                          {formatFileSize(slip.fileSizeBytes)}
                          {slip.reviewerNotes
                            ? ` · Note: ${slip.reviewerNotes}`
                            : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleLoadSlipPreview(slip)}
                        className={adminSecondaryBtnClass}
                      >
                        {previewLoading && isActivePreview
                          ? "Loading URL..."
                          : "Preview Slip (60s)"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {previewError && (
              <div className="mt-3">
                <ErrorBanner message={previewError} />
              </div>
            )}

            {selectedSlip && (
              <div className="mt-4 rounded-xl border border-azure/25 bg-pale/30 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-text">
                      Signed Slip Preview — Ref {selectedSlip.referenceNumber}
                    </p>
                    <p className="text-xs text-slate">
                      {previewRemainingSec > 0
                        ? `Signed URL expires in ${previewRemainingSec}s`
                        : "Signed URL expired — refresh to view again"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {previewUrl && (
                      <a
                        href={previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-azure/25 bg-white px-3 py-1.5 text-xs font-semibold text-azure hover:bg-pale"
                      >
                        Open in New Tab
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleLoadSlipPreview(selectedSlip)}
                      className="rounded-lg bg-azure px-3 py-1.5 text-xs font-semibold text-white hover:bg-ocean"
                    >
                      Refresh Link
                    </button>
                  </div>
                </div>

                {previewLoading ? (
                  <LoadingState label="Generating 60s signed slip URL..." />
                ) : previewUrl ? (
                  isPdfPreview ? (
                    <iframe
                      src={previewUrl}
                      title={`Payment slip ${selectedSlip.referenceNumber}`}
                      className="h-[460px] w-full rounded-lg border border-azure/20 bg-white"
                    />
                  ) : (
                    <div className="overflow-hidden rounded-lg border border-azure/20 bg-white p-2 text-center">
                      <img
                        src={previewUrl}
                        alt={`Payment slip ${selectedSlip.referenceNumber}`}
                        className="mx-auto max-h-[460px] w-auto object-contain"
                      />
                    </div>
                  )
                ) : null}
              </div>
            )}
          </section>

          {submitError && (
            <ErrorBanner
              message={submitError}
              onDismiss={() => setSubmitError(null)}
            />
          )}
          {submitSuccess && (
            <SuccessBanner
              message={submitSuccess}
              onDismiss={() => setSubmitSuccess(null)}
            />
          )}

          {/* A captain's edits to a submitted team */}
          {team.pendingChanges && isOpen && (
            <section className="space-y-4 rounded-xl border border-amber-300 bg-amber-50/60 p-4">
              <div>
                <h3 className="font-display text-lg font-extrabold tracking-wide text-text uppercase">
                  Captain&apos;s Changes
                </h3>
                <p className="mt-1 text-sm text-slate">
                  Sent {formatDateTime(team.pendingChanges.requestedAt)}. The
                  team stays as it is until an admin accepts them.
                </p>
              </div>
              <PendingChangesSummary team={team} />
              {isAdmin && (
                <>
                  <div>
                    <label htmlFor="change-notes" className={adminLabelClass}>
                      Note to captain (required to decline)
                    </label>
                    <textarea
                      id="change-notes"
                      rows={2}
                      value={changeNotes}
                      onChange={(event) => setChangeNotes(event.target.value)}
                      className={adminInputClass}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={reviewingChanges}
                      onClick={() => void handleReviewChanges("ACCEPT")}
                      className={adminPrimaryBtnClass}
                    >
                      Accept Changes
                    </button>
                    <button
                      type="button"
                      disabled={reviewingChanges}
                      onClick={() => void handleReviewChanges("DECLINE")}
                      className={adminSecondaryBtnClass}
                    >
                      Decline Changes
                    </button>
                  </div>
                </>
              )}
            </section>
          )}

          {/* Edit the team, and submit a draft on the captain's behalf */}
          {isAdmin && isOpen && (
            <section
              className={`space-y-4 rounded-xl border p-4 ${
                canSubmit
                  ? "border-amber-300 bg-amber-50/60"
                  : "border-azure/15 bg-white"
              }`}
            >
              <div>
                <h3 className="font-display text-lg font-extrabold tracking-wide text-text uppercase">
                  {canSubmit ? "Complete for Captain" : "Edit Team"}
                </h3>
                <p className="mt-1 text-sm text-slate">
                  {isDraft
                    ? "The captain has not submitted this team, so it cannot be approved yet. You can fix its details and submit it for them, even after registration closes."
                    : canSubmit
                      ? "Changes were requested from the captain. You can make them here and submit the team again."
                      : "Your edits apply right away, without approval."}
                </p>
                {missing.length > 0 && (
                  <p className="mt-2 text-sm font-semibold text-amber-900">
                    Still missing: {missing.join(", ")}.
                    {canSubmit &&
                      " You can submit without these, but approval needs a payment slip."}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ["info", "Edit Team Info"],
                    ["squad", "Edit Squad"],
                    ["slip", "Upload Payment Slip"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-expanded={editor === key}
                    onClick={() => setEditor(editor === key ? null : key)}
                    className={adminSecondaryBtnClass}
                  >
                    {editor === key ? "Close" : label}
                  </button>
                ))}
                {canSubmit && (
                  <button
                    type="button"
                    disabled={submittingDraft || editor !== null}
                    onClick={() => void handleSubmitDraft()}
                    className={adminPrimaryBtnClass}
                  >
                    {submittingDraft ? "Submitting..." : "Submit for Captain"}
                  </button>
                )}
              </div>

              {editor === "info" && (
                <TeamMetadataEditor
                  team={team}
                  onCancel={() => setEditor(null)}
                  onSaved={() => void handleEdited("Team details saved.")}
                />
              )}
              {editor === "squad" && (
                <div className="rounded-xl border border-azure/20 bg-white p-4">
                  <SquadEditor
                    teamId={team.id}
                    division={team.division}
                    initialPlayers={team.players}
                    captainName={team.captainName}
                    onSaved={() => void handleEdited("Squad saved.")}
                  />
                </div>
              )}
              {editor === "slip" && (
                <div className="rounded-xl border border-azure/20 bg-white p-4">
                  <PaymentSlipUploadForm
                    teamId={team.id}
                    defaultAmountLkr={team.planTotalLkr ?? team.feeAmountLkr}
                    onUploaded={() =>
                      void handleEdited("Payment slip uploaded.")
                    }
                  />
                </div>
              )}
            </section>
          )}

          {isDraft && !isAdmin && (
            <p className="rounded-xl border border-amber-300 bg-amber-50/60 p-4 text-sm text-slate">
              The captain has not submitted this team, so it cannot be reviewed
              yet. An admin can complete and submit it.
            </p>
          )}

          {/* Review Decision Form: a draft must be submitted first */}
          {!isDraft && (
            <section className="rounded-xl border border-azure/25 bg-pale/40 p-4">
              <h3 className="font-display text-lg font-extrabold tracking-wide text-text uppercase">
                Record Review Decision
              </h3>
              <form onSubmit={handleSubmitReview} className="mt-3 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="review-decision" className={adminLabelClass}>
                      Decision
                    </label>
                    <select
                      id="review-decision"
                      value={decision}
                      onChange={(event) =>
                        setDecision(event.target.value as ReviewDecision)
                      }
                      className={adminInputClass}
                    >
                      <option value="APPROVE">Approve Team & Verify Slip</option>
                      <option value="REQUEST_CHANGES">
                        Request Changes (Notes Required)
                      </option>
                      <option value="WAITLIST">Waitlist Team</option>
                      <option value="REJECT">Reject Team (Notes Required)</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="review-slip" className={adminLabelClass}>
                      Payment Slip (Optional)
                    </label>
                    <select
                      id="review-slip"
                      value={slipId}
                      onChange={(event) => setSlipId(event.target.value)}
                      className={adminInputClass}
                    >
                      <option value="">None / Latest Slip</option>
                      {slips.map((slip) => (
                        <option key={slip.id} value={slip.id}>
                          {slip.bankName} · {slip.referenceNumber} (
                          {formatCurrencyLkr(slip.paidAmountLkr)})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="review-notes" className={adminLabelClass}>
                    Reviewer Notes{" "}
                    {requiresNotes ? (
                      <span className="text-rose-700">* Required</span>
                    ) : (
                      "(Optional)"
                    )}
                  </label>
                  <textarea
                    id="review-notes"
                    rows={3}
                    required={requiresNotes}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder={
                      requiresNotes
                        ? "Explain clearly what the captain needs to fix or why the registration was rejected..."
                        : "Optional verification notes (e.g. bank reference verified)..."
                    }
                    className={adminInputClass}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className={adminSecondaryBtnClass}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className={adminPrimaryBtnClass}
                  >
                    {submitting ? "Submitting Decision..." : "Submit Decision"}
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>
      )}
    </ModalDrawer>
  );
}
