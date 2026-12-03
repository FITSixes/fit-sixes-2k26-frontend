"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { apiFetch, normalizeHowToRegisterData } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type {
  DivisionCode,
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
  PaymentSlipStatusBadge,
  TeamStatusBadge,
} from "@/components/portal/StatusBadge";
import {
  DIVISION_LABELS,
  formatDateTime,
  formatLkr,
  getDivisionConfig,
  getDivisionLabel,
  mapPortalApiError,
} from "@/components/portal/portalUtils";

const STEPS = [
  { num: 1, title: "Team Info", desc: "Division & captain details" },
  { num: 2, title: "Squad Roster", desc: "6–8 players & captain" },
  { num: 3, title: "Payment Slip", desc: "Upload bank slip (<= 5 MB)" },
  { num: 4, title: "Review & Submit", desc: "Confirm & send for review" },
] as const;

type StepNum = 1 | 2 | 3 | 4;

const FALLBACK_DIVISIONS: { code: DivisionCode; label: string }[] = [
  { code: "MENS_INDUSTRY", label: DIVISION_LABELS.MENS_INDUSTRY },
  { code: "WOMENS_INDUSTRY", label: DIVISION_LABELS.WOMENS_INDUSTRY },
  { code: "MENS_UNIVERSITY", label: DIVISION_LABELS.MENS_UNIVERSITY },
  { code: "WOMENS_UNIVERSITY", label: DIVISION_LABELS.WOMENS_UNIVERSITY },
];

function inferInitialStep(team: Team): StepNum {
  const playerCount = team.players?.length ?? 0;
  const slipCount =
    (team.paymentSlips?.length ?? 0) + (team.latestSlip ? 1 : 0);
  if (playerCount < 6) return 2;
  if (slipCount === 0) return 3;
  return 4;
}

function getTeamSlips(team: Team | null): PaymentSlip[] {
  if (!team) return [];
  if (team.paymentSlips && team.paymentSlips.length > 0) {
    return team.paymentSlips;
  }
  return team.latestSlip ? [team.latestSlip] : [];
}

function RegistrationWizardContent() {
  const { user, refreshAuth } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const resumeTeamId = searchParams.get("teamId")?.trim() || null;

  const [step, setStep] = useState<StepNum>(1);
  const [team, setTeam] = useState<Team | null>(null);
  const [howToData, setHowToData] = useState<HowToRegisterData | null>(null);
  const [loadingInit, setLoadingInit] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);

  // Step 1 form state
  const [division, setDivision] = useState<DivisionCode>("MENS_INDUSTRY");
  const [teamName, setTeamName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [captainName, setCaptainName] = useState("");
  const [captainEmail, setCaptainEmail] = useState("");
  const [captainPhone, setCaptainPhone] = useState("");
  const [viceCaptainPhone, setViceCaptainPhone] = useState("");
  const [savingStep1, setSavingStep1] = useState(false);
  const [step1Error, setStep1Error] = useState<string | null>(null);

  // Slip preview modal
  const [previewSlip, setPreviewSlip] = useState<PaymentSlip | null>(null);

  // Step 4 submit state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<{
    code: string;
    message: string;
    details: string[];
  } | null>(null);
  const [submittedTeam, setSubmittedTeam] = useState<Team | null>(null);
  const [resendingVerification, setResendingVerification] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [checkingVerification, setCheckingVerification] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoadingInit(true);
      setInitError(null);
      try {
        const [guide, existingTeam] = await Promise.all([
          apiFetch<HowToRegisterData>("/api/v1/public/how-to-register", {
            method: "GET",
          }).catch(() => null),
          resumeTeamId
            ? apiFetch<Team>(`/api/v1/teams/${resumeTeamId}`, {
                method: "GET",
              })
            : Promise.resolve(null),
        ]);

        if (!active) return;
        setHowToData(guide ? normalizeHowToRegisterData(guide) : null);

        if (existingTeam) {
          setTeam(existingTeam);
          setDivision(existingTeam.division);
          setTeamName(existingTeam.teamName);
          setOrganizationName(existingTeam.organizationName);
          setCaptainName(existingTeam.captainName);
          setCaptainEmail(existingTeam.captainEmail);
          setCaptainPhone(existingTeam.captainPhone);
          setViceCaptainPhone(existingTeam.viceCaptainPhone ?? "");
          setStep(inferInitialStep(existingTeam));
        } else if (user) {
          setOrganizationName((prev) => prev || user.organizationName || "");
          setCaptainName((prev) => prev || user.fullName || "");
          setCaptainEmail((prev) => prev || user.email || "");
          setCaptainPhone((prev) => prev || user.phone || "");
          if (user.organizationType === "UNIVERSITY") {
            setDivision("MENS_UNIVERSITY");
          }
        }
      } catch (err) {
        if (!active) return;
        setInitError(
          mapPortalApiError(err, "Unable to load draft team registration.")
            .message,
        );
      } finally {
        if (active) setLoadingInit(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [resumeTeamId, user]);

  const divisionOptions = useMemo(() => {
    if (howToData?.divisionsConfig && howToData.divisionsConfig.length > 0) {
      return howToData.divisionsConfig;
    }
    return FALLBACK_DIVISIONS.map((d) => ({
      code: d.code,
      label: d.label,
      entryFeeLkr: 0,
      maxTeams: 0,
      minPlayers: 6,
      maxPlayers: 8,
      playingCount: 6,
      maxSubstitutes: 2,
    }));
  }, [howToData]);

  const selectedDivisionCfg = useMemo(
    () => getDivisionConfig(division, divisionOptions),
    [division, divisionOptions],
  );

  const slips = useMemo(() => getTeamSlips(team), [team]);
  const players = team?.players ?? [];
  const canEditDraft =
    !team || team.status === "DRAFT" || team.status === "CHANGES_REQUESTED";

  async function handleStep1Submit(e: React.FormEvent) {
    e.preventDefault();
    setStep1Error(null);

    const payload = {
      division,
      teamName: teamName.trim(),
      organizationName: organizationName.trim(),
      captainName: captainName.trim(),
      captainEmail: captainEmail.trim(),
      captainPhone: captainPhone.trim(),
      ...(viceCaptainPhone.trim()
        ? { viceCaptainPhone: viceCaptainPhone.trim() }
        : { viceCaptainPhone: null }),
    };

    if (
      !payload.teamName ||
      !payload.organizationName ||
      !payload.captainName ||
      !payload.captainEmail ||
      !payload.captainPhone
    ) {
      setStep1Error("Please complete all required team and captain fields.");
      return;
    }

    setSavingStep1(true);
    try {
      let saved: Team;
      if (team?.id) {
        saved = await apiFetch<Team>(`/api/v1/teams/${team.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        saved = await apiFetch<Team>("/api/v1/teams", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        router.replace(`/register?teamId=${encodeURIComponent(saved.id)}`);
      }

      setTeam((prev) => ({
        ...saved,
        players: saved.players ?? prev?.players,
        paymentSlips: saved.paymentSlips ?? prev?.paymentSlips,
        latestSlip: saved.latestSlip ?? prev?.latestSlip,
      }));
      setStep(2);
    } catch (err) {
      const mapped = mapPortalApiError(
        err,
        "Unable to save team details. Please check your inputs.",
      );
      setStep1Error(mapped.message);
    } finally {
      setSavingStep1(false);
    }
  }

  function handleSquadSaved(savedPlayers: Player[]) {
    setTeam((prev) => (prev ? { ...prev, players: savedPlayers } : prev));
    setStep(3);
  }

  function handleSlipUploaded(slip: PaymentSlip) {
    setTeam((prev) => {
      if (!prev) return prev;
      const existing = prev.paymentSlips ?? [];
      return {
        ...prev,
        latestSlip: slip,
        paymentSlips: [slip, ...existing.filter((s) => s.id !== slip.id)],
      };
    });
    setStep(4);
  }

  async function handleResendVerification() {
    setResendingVerification(true);
    setResendMessage(null);
    try {
      await apiFetch<void>("/api/v1/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify({}),
      });
      setResendMessage(
        "Verification email sent. Please check your inbox and spam folder.",
      );
    } catch (err) {
      setResendMessage(
        mapPortalApiError(err, "Unable to resend verification email.").message,
      );
    } finally {
      setResendingVerification(false);
    }
  }

  async function handleRefreshVerification() {
    setCheckingVerification(true);
    try {
      const updated = await refreshAuth();
      if (updated?.emailVerifiedAt) {
        setSubmitError((prev) =>
          prev?.code === "EMAIL_NOT_VERIFIED" ? null : prev,
        );
      }
    } finally {
      setCheckingVerification(false);
    }
  }

  async function handleFinalSubmit() {
    if (!team) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      const submitted = await apiFetch<Team>(
        `/api/v1/teams/${team.id}/submit`,
        {
          method: "POST",
          body: JSON.stringify({}),
        },
      );
      setTeam(submitted);
      setSubmittedTeam(submitted);
    } catch (err) {
      setSubmitError(
        mapPortalApiError(
          err,
          "Unable to submit team registration. Please review your details.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingInit) {
    return (
      <div className="rounded-2xl border border-azure/15 bg-white p-10 text-center shadow-xs">
        <div className="mx-auto mb-3 size-8 animate-spin rounded-full border-4 border-pale border-t-azure" />
        <p className="text-sm font-semibold text-night">
          Loading registration wizard...
        </p>
      </div>
    );
  }

  if (initError) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <h2 className="font-display text-3xl font-black text-rose-900 uppercase">
          Could Not Load Team Draft
        </h2>
        <p className="mt-2 text-sm text-rose-800">{initError}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            href="/dashboard"
            className="rounded-lg bg-azure px-5 py-2.5 text-sm font-bold text-white hover:bg-ocean"
          >
            Back to Dashboard
          </Link>
          <Link
            href="/register"
            className="rounded-lg border border-azure/25 bg-white px-5 py-2.5 text-sm font-semibold text-azure hover:bg-pale"
          >
            Start New Registration
          </Link>
        </div>
      </div>
    );
  }

  if (submittedTeam) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto inline-flex size-14 items-center justify-center rounded-full bg-emerald-100 text-2xl font-black text-emerald-700">
          ✓
        </div>
        <h2 className="big mt-4 text-4xl text-night">
          Registration Submitted!
        </h2>
        <div className="mt-3 flex justify-center">
          <TeamStatusBadge status={submittedTeam.status} />
        </div>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate">
          <strong>{submittedTeam.teamName}</strong> has been submitted for{" "}
          <strong>
            {getDivisionLabel(submittedTeam.division, divisionOptions)}
          </strong>
          . Our committee will verify your payment slip and squad details and
          notify you by email (check your inbox and spam folder for updates).
        </p>
        {submittedTeam.registrationCode && (
          <p className="mt-3 font-mono text-sm font-bold text-azure">
            Registration Code: {submittedTeam.registrationCode}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-azure px-6 py-2.5 text-sm font-bold text-white hover:bg-ocean"
          >
            Go to Captain Dashboard
          </Link>
          <Link
            href="/how-to-register"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-azure/25 bg-white px-5 py-2.5 text-sm font-semibold text-azure hover:bg-pale"
          >
            View Tournament Guide
          </Link>
        </div>
      </div>
    );
  }

  const inputClass =
    "w-full rounded-lg border border-azure/25 bg-white px-3.5 py-2.5 text-sm text-night placeholder:text-slate/60 focus:border-azure focus:outline-none disabled:bg-pale/50 disabled:text-slate";

  return (
    <div className="space-y-6">
      {howToData && howToData.registrationOpen === false && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-900">
          <strong>Registration Window Notice:</strong> Public registration is
          currently marked closed
          {howToData.registrationOpenAt
            ? ` (opens ${formatDateTime(howToData.registrationOpenAt)})`
            : ""}
          . You may prepare a draft if permitted by the server, or check{" "}
          <Link href="/how-to-register" className="font-bold underline">
            How to Register
          </Link>
          .
        </div>
      )}

      {team && !canEditDraft && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-azure/25 bg-pale px-5 py-4 text-sm text-deep">
          <div>
            <strong>{team.teamName}</strong> is currently{" "}
            <TeamStatusBadge status={team.status} /> and cannot be modified in
            the registration wizard.
          </div>
          <Link
            href="/dashboard"
            className="rounded-lg bg-azure px-4 py-2 text-xs font-bold text-white hover:bg-ocean"
          >
            Manage in Dashboard
          </Link>
        </div>
      )}

      {/* Stepper */}
      <nav
        aria-label="Registration steps"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {STEPS.map((s) => {
          const isCurrent = step === s.num;
          const isReachable =
            s.num === 1 ||
            (s.num === 2 && Boolean(team?.id)) ||
            (s.num === 3 && Boolean(team?.id)) ||
            (s.num === 4 && Boolean(team?.id));
          const isComplete =
            (s.num === 1 && Boolean(team?.id)) ||
            (s.num === 2 && players.length >= 6) ||
            (s.num === 3 && slips.length > 0);

          return (
            <button
              key={s.num}
              type="button"
              disabled={!isReachable}
              onClick={() => isReachable && setStep(s.num)}
              className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                isCurrent
                  ? "border-azure bg-white shadow-sm ring-2 ring-azure/20"
                  : isReachable
                    ? "border-azure/15 bg-white/80 hover:border-azure/40 hover:bg-white"
                    : "cursor-not-allowed border-azure/10 bg-white/40 opacity-55"
              }`}
            >
              <span
                className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg font-display text-lg font-black ${
                  isCurrent
                    ? "bg-azure text-white"
                    : isComplete
                      ? "bg-emerald-600 text-white"
                      : "bg-pale text-azure"
                }`}
              >
                {isComplete && !isCurrent ? "✓" : s.num}
              </span>
              <div>
                <p className="text-sm font-bold text-night">{s.title}</p>
                <p className="text-xs text-slate">{s.desc}</p>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Step 1: Team Info */}
      {step === 1 && (
        <section className="rounded-2xl border border-azure/15 bg-white p-6 shadow-xs sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-azure/10 pb-4">
            <div>
              <h2 className="big text-3xl text-night">
                Step 1: Team &amp; Captain Information
              </h2>
              <p className="mt-1 text-sm text-slate">
                Choose your division and provide primary contact information.
              </p>
            </div>
            {team && <TeamStatusBadge status={team.status} />}
          </div>

          <form onSubmit={handleStep1Submit} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-slate">
                  Division *
                </label>
                <select
                  value={division}
                  disabled={!canEditDraft}
                  onChange={(e) => setDivision(e.target.value as DivisionCode)}
                  className={inputClass}
                >
                  {divisionOptions.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label}
                      {opt.entryFeeLkr > 0
                        ? ` — ${formatLkr(opt.entryFeeLkr)}`
                        : ""}
                      {opt.maxTeams > 0 ? ` (Max ${opt.maxTeams} teams)` : ""}
                    </option>
                  ))}
                </select>
                {selectedDivisionCfg && selectedDivisionCfg.entryFeeLkr > 0 && (
                  <p className="mt-1.5 text-xs font-semibold text-azure">
                    Entry Fee: {formatLkr(selectedDivisionCfg.entryFeeLkr)} ·
                    Squad: {selectedDivisionCfg.minPlayers}–
                    {selectedDivisionCfg.maxPlayers} players (
                    {selectedDivisionCfg.playingCount} playing + max{" "}
                    {selectedDivisionCfg.maxSubstitutes} substitutes)
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate">
                  Team Name *
                </label>
                <input
                  type="text"
                  required
                  disabled={!canEditDraft}
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="e.g. Moratuwa Mavericks"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate">
                  University / Company Name *
                </label>
                <input
                  type="text"
                  required
                  disabled={!canEditDraft}
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="e.g. University of Moratuwa / Acme Tech"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate">
                  Captain Full Name *
                </label>
                <input
                  type="text"
                  required
                  disabled={!canEditDraft}
                  value={captainName}
                  onChange={(e) => setCaptainName(e.target.value)}
                  placeholder="Captain full name"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate">
                  Captain Email *
                </label>
                <input
                  type="email"
                  required
                  disabled={!canEditDraft}
                  value={captainEmail}
                  onChange={(e) => setCaptainEmail(e.target.value)}
                  placeholder="captain@example.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate">
                  Captain Phone *
                </label>
                <input
                  type="tel"
                  required
                  disabled={!canEditDraft}
                  value={captainPhone}
                  onChange={(e) => setCaptainPhone(e.target.value)}
                  placeholder="+94 77 123 4567"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate">
                  Vice-Captain Phone (Optional)
                </label>
                <input
                  type="tel"
                  disabled={!canEditDraft}
                  value={viceCaptainPhone}
                  onChange={(e) => setViceCaptainPhone(e.target.value)}
                  placeholder="+94 71 987 6543"
                  className={inputClass}
                />
              </div>
            </div>

            {step1Error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
              >
                {step1Error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Link
                href="/how-to-register"
                className="text-sm font-semibold text-azure hover:underline"
              >
                Review registration rules
              </Link>
              <button
                type="submit"
                disabled={savingStep1 || !canEditDraft}
                className="inline-flex min-h-[44px] items-center rounded-lg bg-azure px-6 py-2.5 text-sm font-bold text-white transition hover:bg-ocean disabled:opacity-60"
              >
                {savingStep1
                  ? "Saving Team..."
                  : team?.id
                    ? "Save & Continue to Squad"
                    : "Create Draft & Continue"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Step 2: Squad Roster */}
      {step === 2 && team && (
        <section className="rounded-2xl border border-azure/15 bg-white p-6 shadow-xs sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-azure/10 pb-4">
            <div>
              <h2 className="big text-3xl text-night">
                Step 2: Squad Roster — {team.teamName}
              </h2>
              <p className="mt-1 text-sm text-slate">
                Add 6 playing members and up to 2 substitutes, and designate
                exactly 1 captain.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="rounded-lg border border-azure/25 px-3.5 py-2 text-xs font-semibold text-azure hover:bg-pale"
            >
              &larr; Back to Team Info
            </button>
          </div>

          <SquadEditor
            teamId={team.id}
            division={team.division}
            divisionsConfig={divisionOptions}
            initialPlayers={team.players}
            captainName={team.captainName}
            disabled={!canEditDraft}
            disabledReason="This team can no longer be edited in the registration wizard."
            submitLabel="Save Squad & Continue to Payment"
            onSaved={handleSquadSaved}
          />
        </section>
      )}

      {/* Step 3: Payment Slip */}
      {step === 3 && team && (
        <section className="space-y-6 rounded-2xl border border-azure/15 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-azure/10 pb-4">
            <div>
              <h2 className="big text-3xl text-night">
                Step 3: Payment Slip Upload
              </h2>
              <p className="mt-1 text-sm text-slate">
                Upload proof of payment (max 5 MB, JPEG/PNG/WebP/PDF) for{" "}
                <strong className="text-night">{team.teamName}</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="rounded-lg border border-azure/25 px-3.5 py-2 text-xs font-semibold text-azure hover:bg-pale"
            >
              &larr; Back to Squad
            </button>
          </div>

          {howToData?.bankDetails && (
            <div className="rounded-xl border border-azure/20 bg-pale/60 p-4 text-sm">
              <p className="font-bold text-night">Official Bank Details</p>
              <p className="mt-1 text-deep">
                {howToData.bankDetails.bankName} ({howToData.bankDetails.branch}
                ) · Acc:{" "}
                <span className="font-mono font-bold">
                  {howToData.bankDetails.accountNumber}
                </span>{" "}
                · {howToData.bankDetails.accountName}
              </p>
            </div>
          )}

          {slips.length > 0 && (
            <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-emerald-900">
                  Uploaded Payment Slip(s)
                </p>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="rounded-lg bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  Continue to Review &amp; Submit &rarr;
                </button>
              </div>
              <div className="space-y-2">
                {slips.map((slip) => (
                  <div
                    key={slip.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-white px-4 py-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <PaymentSlipStatusBadge status={slip.status} />
                      <span className="font-bold text-night">
                        {slip.bankName} · {slip.referenceNumber}
                      </span>
                      <span className="text-slate">
                        {formatLkr(slip.paidAmountLkr)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewSlip(slip)}
                      className="font-semibold text-azure hover:underline"
                    >
                      Preview Slip
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <PaymentSlipUploadForm
            teamId={team.id}
            defaultAmountLkr={
              team.feeAmountLkr || selectedDivisionCfg?.entryFeeLkr || 0
            }
            submitLabel={
              slips.length > 0
                ? "Upload Replacement Slip & Continue"
                : "Upload Slip & Continue"
            }
            onUploaded={handleSlipUploaded}
          />
        </section>
      )}

      {/* Step 4: Review & Submit */}
      {step === 4 && team && (
        <section className="space-y-6 rounded-2xl border border-azure/15 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-azure/10 pb-4">
            <div>
              <h2 className="big text-3xl text-night">
                Step 4: Review &amp; Submit Registration
              </h2>
              <p className="mt-1 text-sm text-slate">
                Verify your team, squad roster, and payment slip before final
                submission.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="rounded-lg border border-azure/25 px-3.5 py-2 text-xs font-semibold text-azure hover:bg-pale"
            >
              &larr; Back to Payment Slip
            </button>
          </div>

          {!user?.emailVerifiedAt && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold">Email Verification Required</p>
                  <p className="mt-0.5 text-xs text-amber-900">
                    Your account ({user?.email}) must be verified before you can
                    submit this team for review. Please check your inbox and
                    spam folder for the verification link, or resend it.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={resendingVerification}
                    onClick={handleResendVerification}
                    className="rounded-lg bg-amber-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-900 disabled:opacity-60"
                  >
                    {resendingVerification
                      ? "Sending..."
                      : "Resend Verification Email"}
                  </button>
                  <button
                    type="button"
                    disabled={checkingVerification}
                    onClick={handleRefreshVerification}
                    className="rounded-lg border border-amber-400 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
                  >
                    {checkingVerification ? "Checking..." : "Refresh Status"}
                  </button>
                </div>
              </div>
              {resendMessage && (
                <p className="mt-2 text-xs font-semibold text-amber-900">
                  {resendMessage}
                </p>
              )}
            </div>
          )}

          {/* Team Summary */}
          <div className="rounded-xl border border-azure/15 bg-pale/40 p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold tracking-wider text-deep uppercase">
                Team Summary
              </h3>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs font-semibold text-azure hover:underline"
              >
                Edit Team Info
              </button>
            </div>
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-slate">Team Name</dt>
                <dd className="font-bold text-night">{team.teamName}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate">Division</dt>
                <dd className="font-bold text-night">
                  {getDivisionLabel(team.division, divisionOptions)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate">Organization</dt>
                <dd className="font-bold text-night">{team.organizationName}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate">Captain</dt>
                <dd className="font-semibold text-night">
                  {team.captainName} ({team.captainEmail})
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate">Captain Phone</dt>
                <dd className="font-semibold text-night">
                  {team.captainPhone}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate">Division Fee</dt>
                <dd className="font-bold text-azure">
                  {formatLkr(
                    team.feeAmountLkr || selectedDivisionCfg?.entryFeeLkr,
                  )}
                </dd>
              </div>
            </dl>
          </div>

          {/* Squad Summary */}
          <div className="rounded-xl border border-azure/15 bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold tracking-wider text-deep uppercase">
                Squad Roster ({players.length} Players)
              </h3>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="text-xs font-semibold text-azure hover:underline"
              >
                Edit Squad
              </button>
            </div>

            {players.length === 0 ? (
              <p className="text-sm text-rose-700">
                No players saved yet. Please complete Step 2 first.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-azure/15 text-slate uppercase">
                      <th className="py-2 pr-3">#</th>
                      <th className="py-2 pr-3">Name</th>
                      <th className="py-2 pr-3">Role</th>
                      <th className="py-2 pr-3">Identifier</th>
                      <th className="py-2 pr-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-azure/10">
                    {players.map((p, idx) => (
                      <tr key={p.id || idx}>
                        <td className="py-2 pr-3 font-semibold text-slate">
                          {idx + 1}
                        </td>
                        <td className="py-2 pr-3 font-bold text-night">
                          {p.fullName}
                          {p.isCaptain && (
                            <span className="ml-2 rounded-full bg-azure px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                              Captain
                            </span>
                          )}
                        </td>
                        <td className="py-2 pr-3 text-text">
                          {p.role.replace("_", " ")}
                        </td>
                        <td className="py-2 pr-3 font-mono text-text">
                          {p.identifierType}: {p.identifierNumber}
                        </td>
                        <td className="py-2 pr-3">
                          {p.isSubstitute ? "Substitute" : "Playing"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Payment Slips Summary */}
          <div className="rounded-xl border border-azure/15 bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold tracking-wider text-deep uppercase">
                Payment Slip ({slips.length})
              </h3>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="text-xs font-semibold text-azure hover:underline"
              >
                Upload / Change Slip
              </button>
            </div>
            {slips.length === 0 ? (
              <p className="text-sm text-rose-700">
                No payment slip uploaded yet. Please complete Step 3 first.
              </p>
            ) : (
              <div className="space-y-2">
                {slips.map((slip) => (
                  <div
                    key={slip.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-azure/15 bg-pale/40 px-4 py-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <PaymentSlipStatusBadge status={slip.status} />
                      <span className="font-bold text-night">
                        {slip.bankName} · Ref {slip.referenceNumber}
                      </span>
                      <span className="text-slate">
                        {formatLkr(slip.paidAmountLkr)} ·{" "}
                        {formatDateTime(slip.paidAt)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewSlip(slip)}
                      className="font-semibold text-azure hover:underline"
                    >
                      Preview Slip
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {submitError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-bold">{submitError.message}</p>
                  {submitError.details.length > 0 && (
                    <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-xs">
                      {submitError.details.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  )}
                </div>

                {submitError.code === "EMAIL_NOT_VERIFIED" && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={resendingVerification}
                      onClick={handleResendVerification}
                      className="rounded-lg bg-rose-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-800 disabled:opacity-60"
                    >
                      {resendingVerification
                        ? "Sending..."
                        : "Resend Verification Email"}
                    </button>
                    <button
                      type="button"
                      disabled={checkingVerification}
                      onClick={handleRefreshVerification}
                      className="rounded-lg border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-60"
                    >
                      Refresh Status
                    </button>
                  </div>
                )}
              </div>
              {submitError.code === "EMAIL_NOT_VERIFIED" && resendMessage && (
                <p className="mt-2 text-xs font-semibold text-rose-900">
                  {resendMessage}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link
              href="/dashboard"
              className="text-sm font-semibold text-slate hover:text-azure"
            >
              Save draft &amp; finish later
            </Link>
            <button
              type="button"
              disabled={
                submitting ||
                !canEditDraft ||
                players.length < 6 ||
                slips.length === 0
              }
              onClick={handleFinalSubmit}
              className="inline-flex min-h-[48px] items-center rounded-lg bg-azure px-7 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-ocean disabled:opacity-60"
            >
              {submitting ? "Submitting Registration..." : "Submit Registration"}
            </button>
          </div>
        </section>
      )}

      <SlipPreviewModal
        slip={previewSlip}
        onClose={() => setPreviewSlip(null)}
      />
    </div>
  );
}

export default function RegisterPage() {
  return (
    <AuthGuard nextPath="/register" allowedRoles={["CAPTAIN", "ADMIN"]}>
      <PortalShell
        title="Team Registration"
        subtitle="Complete all four steps to register your squad for FIT Sixes 2K26. Drafts are saved automatically so you can resume anytime."
      >
        <Suspense
          fallback={
            <div className="rounded-2xl border border-azure/15 bg-white p-10 text-center shadow-xs">
              <div className="mx-auto mb-3 size-8 animate-spin rounded-full border-4 border-pale border-t-azure" />
              <p className="text-sm font-semibold text-night">
                Preparing registration wizard...
              </p>
            </div>
          }
        >
          <RegistrationWizardContent />
        </Suspense>
      </PortalShell>
    </AuthGuard>
  );
}
