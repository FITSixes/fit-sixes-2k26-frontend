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
  RegistrationPlan,
  Team,
} from "@/lib/types";
import { RegistrationDeadlineBanner } from "@/components/RegistrationDeadlineBanner";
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
  filterUpgradePlans,
  formatDateTime,
  formatFreeTeams,
  formatLkr,
  formatTeamCount,
  getDivisionConfig,
  getDivisionLabel,
  getMissingDetails,
  mapPortalApiError,
} from "@/components/portal/portalUtils";

const STEPS = [
  { num: 1, title: "Team Info", desc: "Division & captain details" },
  { num: 2, title: "Squad Roster", desc: "Can be completed later" },
  { num: 3, title: "Payment Slip", desc: "Can be uploaded later" },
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

function inferInitialPlanStep(team: Team, group: Team[]): StepNum {
  const all = group.length > 0 ? group : [team];
  if (all.some((t) => (t.players?.length ?? 0) < 6)) return 2;
  const hasSlip = all.some(
    (t) => (t.paymentSlips?.length ?? 0) + (t.latestSlip ? 1 : 0) > 0,
  );
  return hasSlip ? 4 : 3;
}

function getTeamSlips(team: Team | null): PaymentSlip[] {
  if (!team) return [];
  if (team.paymentSlips && team.paymentSlips.length > 0) {
    return team.paymentSlips;
  }
  return team.latestSlip ? [team.latestSlip] : [];
}

interface PlanTeamForm {
  division: "MENS_INDUSTRY" | "WOMENS_INDUSTRY";
  teamName: string;
  captainName: string;
  captainEmail: string;
  captainPhone: string;
  viceCaptainPhone: string;
}

/** Teams still to create for a plan, after subtracting teams already held. */
function neededTeamCounts(
  plan: RegistrationPlan | undefined,
  base: Team[],
): { mens: number; womens: number } {
  if (!plan) return { mens: 0, womens: 0 };
  const baseMens = base.filter((t) => t.division === "MENS_INDUSTRY").length;
  const baseWomens = base.filter((t) => t.division === "WOMENS_INDUSTRY").length;
  return {
    mens: Math.max(0, plan.mensTeams - baseMens),
    womens: Math.max(0, plan.womensTeams - baseWomens),
  };
}

function buildPlanTeamForms(
  needed: { mens: number; womens: number },
  previous: PlanTeamForm[],
  defaults: Pick<PlanTeamForm, "captainName" | "captainEmail" | "captainPhone">,
): PlanTeamForm[] {
  const divisions: PlanTeamForm["division"][] = [
    ...Array<PlanTeamForm["division"]>(needed.mens).fill("MENS_INDUSTRY"),
    ...Array<PlanTeamForm["division"]>(needed.womens).fill("WOMENS_INDUSTRY"),
  ];
  const used = new Set<number>();
  return divisions.map((division, idx) => {
    // Keep what the user already typed for a team of the same division.
    const prevIdx = previous.findIndex(
      (p, i) => p.division === division && !used.has(i),
    );
    if (prevIdx >= 0) {
      used.add(prevIdx);
      return previous[prevIdx];
    }
    return {
      division,
      teamName: "",
      captainName: idx === 0 ? defaults.captainName : "",
      captainEmail: idx === 0 ? defaults.captainEmail : "",
      captainPhone: idx === 0 ? defaults.captainPhone : "",
      viceCaptainPhone: "",
    };
  });
}

function RegistrationWizardContent() {
  const { user, refreshAuth } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const resumeTeamId = searchParams.get("teamId")?.trim() || null;
  const upgradeFromId = searchParams.get("upgradeFrom")?.trim() || null;
  const changeFromId = searchParams.get("changeFrom")?.trim() || null;
  const dueParam = Number(searchParams.get("due"));
  const amountDueLkr =
    Number.isFinite(dueParam) && dueParam > 0 ? dueParam : null;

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

  // Plan (combo) registration state — companies only
  const [planTeams, setPlanTeams] = useState<Team[]>([]);
  const [planCode, setPlanCode] = useState<string>("");
  const [planForms, setPlanForms] = useState<PlanTeamForm[]>([]);
  const [submittedPlanTeams, setSubmittedPlanTeams] = useState<Team[]>([]);
  // Teams of the plan being upgraded or changed (company upgrade flow).
  const [upgradeBase, setUpgradeBase] = useState<Team[]>([]);
  // Plan change: current teams that stay; the rest are withdrawn.
  const [keepIds, setKeepIds] = useState<string[]>([]);
  const [planChangeResult, setPlanChangeResult] = useState<{
    plan: string;
    creditLkr: number;
    draftTeamId: string | null;
  } | null>(null);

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
      let planTeamsForStep: Team[] = [];
      let redirecting = false;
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
          if (existingTeam.registrationGroupId) {
            const mine = await apiFetch<Team[] | { teams?: Team[] }>(
              "/api/v1/teams/my",
              { method: "GET" },
            );
            const list = Array.isArray(mine) ? mine : (mine.teams ?? []);
            const groupIds = list
              .filter(
                (t) => t.registrationGroupId === existingTeam.registrationGroupId,
              )
              .map((t) => t.id);
            const full = await Promise.all(
              groupIds.map((id) =>
                id === existingTeam.id
                  ? Promise.resolve(existingTeam)
                  : apiFetch<Team>(`/api/v1/teams/${id}`, { method: "GET" }),
              ),
            );
            if (!active) return;
            planTeamsForStep = full;
            setPlanTeams(full);
            setPlanCode(existingTeam.registrationPlan ?? "");
          }
          setTeam(existingTeam);
          setDivision(existingTeam.division);
          setTeamName(existingTeam.teamName);
          setOrganizationName(existingTeam.organizationName);
          setCaptainName(existingTeam.captainName);
          setCaptainEmail(existingTeam.captainEmail);
          setCaptainPhone(existingTeam.captainPhone);
          setViceCaptainPhone(existingTeam.viceCaptainPhone ?? "");
          setStep(
            existingTeam.registrationGroupId
              ? // With money still due, open the payment step rather than review.
                amountDueLkr &&
                inferInitialPlanStep(existingTeam, planTeamsForStep) === 4
                ? 3
                : inferInitialPlanStep(existingTeam, planTeamsForStep)
              : inferInitialStep(existingTeam),
          );
        } else if (user) {
          const baseFromId = upgradeFromId ?? changeFromId;
          if (
            !baseFromId &&
            user.organizationType === "INDUSTRY" &&
            !user.isPartner
          ) {
            // A company that already registered adds teams by upgrading its
            // plan. A fresh plan here would count its current teams too and fail.
            const mine = await apiFetch<Team[] | { teams?: Team[] }>(
              "/api/v1/teams/my",
              { method: "GET" },
            );
            const list = Array.isArray(mine) ? mine : (mine.teams ?? []);
            const current = list.find(
              (t) =>
                t.registrationGroupId &&
                t.status !== "WITHDRAWN" &&
                t.status !== "REJECTED",
            );
            if (!active) return;
            if (current) {
              redirecting = true;
              router.replace(
                `/register?upgradeFrom=${encodeURIComponent(current.id)}`,
              );
              return;
            }
          }
          if (baseFromId) {
            const mine = await apiFetch<Team[] | { teams?: Team[] }>(
              "/api/v1/teams/my",
              { method: "GET" },
            );
            const list = Array.isArray(mine) ? mine : (mine.teams ?? []);
            const src = list.find((t) => t.id === baseFromId);
            const base = src?.registrationGroupId
              ? list.filter(
                  (t) =>
                    t.registrationGroupId === src.registrationGroupId &&
                    t.status !== "WITHDRAWN" &&
                    t.status !== "REJECTED",
                )
              : [];
            if (!active) return;
            setUpgradeBase(base);
            setKeepIds(base.map((t) => t.id));
            if (base[0]) setOrganizationName(base[0].organizationName);
          }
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
        if (active && !redirecting) setLoadingInit(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [resumeTeamId, upgradeFromId, changeFromId, amountDueLkr, user, router]);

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

  const plans = useMemo(() => howToData?.registrationPlans ?? [], [howToData]);
  const isPlanTeam = planTeams.length > 0;
  // Companies creating a new registration choose a plan first.
  // Normal companies must use plans; partners and universities use POST /teams.
  const isPlanCreate =
    !team &&
    user?.organizationType === "INDUSTRY" &&
    !user.isPartner &&
    plans.length > 0;
  const isChange =
    isPlanCreate && changeFromId !== null && upgradeBase.length > 0;
  const isUpgrade = isPlanCreate && !isChange && upgradeBase.length > 0;
  // Teams the chosen plan builds on: all current teams, or on a change the kept ones.
  const planBase = isChange
    ? upgradeBase.filter((t) => keepIds.includes(t.id))
    : upgradeBase;
  const emailUnverified = !user?.emailVerifiedAt;
  const selectedPlan = plans.find((p) => p.code === planCode);
  const planTotal = team?.planTotalLkr ?? selectedPlan?.totalFeeLkr ?? 0;
  // Teams still being edited. On an upgrade, earlier teams are already submitted.
  const editablePlanTeams = planTeams.filter(
    (t) => t.status === "DRAFT" || t.status === "CHANGES_REQUESTED",
  );
  // The slip goes on one editable team; the server copies it to the others.
  const slipTeam = isPlanTeam
    ? (editablePlanTeams[0] ?? planTeams[0])
    : team;
  const planSlips = useMemo(
    () => (isPlanTeam ? getTeamSlips(slipTeam ?? null) : []),
    [isPlanTeam, slipTeam],
  );
  // For an upgrade only the difference is due; otherwise the full plan total.
  const slipAmountDue = isPlanTeam ? (amountDueLkr ?? planTotal) : 0;
  const allSquadsReady = isPlanTeam
    ? editablePlanTeams.every((t) => (t.players?.length ?? 0) >= 6)
    : players.length >= 6;
  const hasAnySlip = isPlanTeam
    ? editablePlanTeams.some((t) => getTeamSlips(t).length > 0)
    : slips.length > 0;

  const shownSlips = isPlanTeam ? planSlips : slips;

  // The next plan team without a full squad. Only looks ahead, so skipped teams do not come back.
  const nextSquadTeam = isPlanTeam
    ? editablePlanTeams
        .slice(editablePlanTeams.findIndex((t) => t.id === team?.id) + 1)
        .find((t) => (t.players?.length ?? 0) < 6)
    : undefined;
  const missingByTeam = (isPlanTeam ? editablePlanTeams : team ? [team] : [])
    .map((t) => ({ name: t.teamName, missing: getMissingDetails(t) }))
    .filter(({ missing }) => missing.length > 0);

  // Plans offered: on an upgrade, only larger plans that keep every current team.
  // A plan change may move to any plan.
  const planOptions = useMemo(() => {
    if (upgradeBase.length === 0 || changeFromId) return plans;
    const mens = upgradeBase.filter((t) => t.division === "MENS_INDUSTRY").length;
    const womens = upgradeBase.filter(
      (t) => t.division === "WOMENS_INDUSTRY",
    ).length;
    const current = plans.find((p) => p.code === upgradeBase[0]?.registrationPlan);
    return filterUpgradePlans(plans, current, { mens, womens });
  }, [plans, upgradeBase, changeFromId]);

  function applyTeamUpdate(id: string, updater: (t: Team) => Team) {
    setPlanTeams((prev) => prev.map((t) => (t.id === id ? updater(t) : t)));
    setTeam((prev) => (prev && prev.id === id ? updater(prev) : prev));
  }

  function rebuildPlanForms(plan: RegistrationPlan | undefined, base: Team[]) {
    setPlanForms((prev) =>
      buildPlanTeamForms(neededTeamCounts(plan, base), prev, {
        captainName: user?.fullName ?? "",
        captainEmail: user?.email ?? "",
        captainPhone: user?.phone ?? "",
      }),
    );
  }

  function handlePlanChange(code: string) {
    setPlanCode(code);
    const plan = plans.find((p) => p.code === code);
    if (!isChange) {
      rebuildPlanForms(plan, upgradeBase);
      return;
    }
    // Keep as many current teams as the new plan has room for, in order.
    const room = { mens: plan?.mensTeams ?? 0, womens: plan?.womensTeams ?? 0 };
    const kept = upgradeBase.filter((t) => {
      const key = t.division === "MENS_INDUSTRY" ? "mens" : "womens";
      if (room[key] === 0) return false;
      room[key] -= 1;
      return true;
    });
    setKeepIds(kept.map((t) => t.id));
    rebuildPlanForms(plan, kept);
  }

  function canKeepTeam(t: Team): boolean {
    if (keepIds.includes(t.id)) return true;
    if (!selectedPlan) return false;
    const limit =
      t.division === "MENS_INDUSTRY"
        ? selectedPlan.mensTeams
        : selectedPlan.womensTeams;
    return planBase.filter((k) => k.division === t.division).length < limit;
  }

  function toggleKeepTeam(t: Team) {
    const next = keepIds.includes(t.id)
      ? keepIds.filter((id) => id !== t.id)
      : [...keepIds, t.id];
    setKeepIds(next);
    rebuildPlanForms(
      selectedPlan,
      upgradeBase.filter((b) => next.includes(b.id)),
    );
  }

  function updatePlanForm(idx: number, patch: Partial<PlanTeamForm>) {
    setPlanForms((prev) =>
      prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)),
    );
  }

  async function handlePlanSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStep1Error(null);

    if (!selectedPlan) {
      setStep1Error("Please choose a registration plan.");
      return;
    }
    const org = organizationName.trim();
    const teams = planForms.map((f) => ({
      division: f.division,
      teamName: f.teamName.trim(),
      captainName: f.captainName.trim(),
      captainEmail: f.captainEmail.trim(),
      captainPhone: f.captainPhone.trim(),
      viceCaptainPhone: f.viceCaptainPhone.trim() || null,
    }));
    if (
      !org ||
      (teams.length === 0 && !isChange) ||
      teams.some(
        (t) =>
          !t.teamName || !t.captainName || !t.captainEmail || !t.captainPhone,
      )
    ) {
      setStep1Error("Please complete all required fields for every team.");
      return;
    }

    if (isChange) {
      await submitPlanChange(teams);
      return;
    }

    setSavingStep1(true);
    try {
      const result = await apiFetch<{
        registrationGroupId: string;
        amountDueLkr?: number;
        teams: Team[];
      }>("/api/v1/teams/plans", {
        method: "POST",
        body: JSON.stringify({
          plan: selectedPlan.code,
          organizationName: org,
          teams,
        }),
      });
      const first = result.teams?.[0];
      if (!first) {
        setStep1Error("Plan created, but no teams were returned.");
        return;
      }
      // The wizard reload (keyed on teamId) loads the whole plan.
      const due = result.amountDueLkr ?? selectedPlan.totalFeeLkr;
      router.replace(
        `/register?teamId=${encodeURIComponent(first.id)}&due=${due}`,
      );
    } catch (err) {
      setStep1Error(
        mapPortalApiError(err, "Unable to create your registration plan.")
          .message,
      );
    } finally {
      setSavingStep1(false);
    }
  }

  async function submitPlanChange(
    teams: {
      division: PlanTeamForm["division"];
      teamName: string;
      captainName: string;
      captainEmail: string;
      captainPhone: string;
      viceCaptainPhone: string | null;
    }[],
  ) {
    if (!selectedPlan) return;
    const dropped = upgradeBase.filter((t) => !keepIds.includes(t.id));
    const currentTotal = upgradeBase[0]?.planTotalLkr ?? 0;
    // More to pay with no new team to pay on: submitted teams go back to draft.
    const reopensSubmitted =
      teams.length === 0 &&
      selectedPlan.totalFeeLkr > currentTotal &&
      planBase.some(
        (t) => t.status === "PENDING_VERIFICATION" || t.status === "WAITLISTED",
      );
    const warnings = [
      dropped.length > 0
        ? `These teams will be withdrawn: ${dropped
            .map((t) => t.teamName)
            .join(", ")}. Payments you have made still count toward the new plan.`
        : "",
      reopensSubmitted
        ? "Your submitted teams will go back to draft so you can pay the difference and submit them again. If a division is full by then, they may be waitlisted."
        : "",
    ].filter(Boolean);
    if (
      warnings.length > 0 &&
      !window.confirm(`${warnings.join("\n\n")}\n\nContinue?`)
    ) {
      return;
    }

    setSavingStep1(true);
    try {
      const result = await apiFetch<{
        plan: string;
        amountDueLkr: number;
        creditLkr: number;
        teams: Team[];
      }>("/api/v1/teams/plans/change", {
        method: "POST",
        body: JSON.stringify({
          plan: selectedPlan.code,
          keepTeamIds: keepIds,
          teams,
        }),
      });
      const draft = result.teams.find(
        (t) => t.status === "DRAFT" || t.status === "CHANGES_REQUESTED",
      );
      if (result.amountDueLkr > 0 && draft) {
        // The wizard reload (keyed on teamId) loads the whole plan.
        router.replace(
          `/register?teamId=${encodeURIComponent(draft.id)}&due=${result.amountDueLkr}`,
        );
        return;
      }
      setPlanChangeResult({
        plan: selectedPlan.label,
        creditLkr: result.creditLkr,
        draftTeamId: draft?.id ?? null,
      });
    } catch (err) {
      setStep1Error(
        mapPortalApiError(err, "Unable to change your registration plan.")
          .message,
      );
    } finally {
      setSavingStep1(false);
    }
  }

  async function reloadPlanTeams() {
    const refreshed = await Promise.all(
      planTeams.map((t) =>
        apiFetch<Team>(`/api/v1/teams/${t.id}`, { method: "GET" }),
      ),
    );
    setPlanTeams(refreshed);
    setTeam((prev) => refreshed.find((t) => t.id === prev?.id) ?? prev);
  }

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
    if (!team) return;
    applyTeamUpdate(team.id, (t) => ({ ...t, players: savedPlayers }));
    leaveSquadStep();
  }

  function leaveSquadStep() {
    if (nextSquadTeam) setTeam(nextSquadTeam);
    else setStep(3);
  }

  async function handleSlipUploaded(slip: PaymentSlip) {
    if (isPlanTeam) {
      // The server copies the slip onto every plan team; refetch to see them.
      try {
        await reloadPlanTeams();
      } catch {
        // Fall through; the uploading team is updated below.
      }
      setStep(4);
      return;
    }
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

  async function handlePlanFinalSubmit() {
    setSubmitError(null);
    setSubmitting(true);
    const done: Team[] = [];
    let current: Team | null = null;
    try {
      for (const t of planTeams) {
        if (t.status !== "DRAFT" && t.status !== "CHANGES_REQUESTED") {
          done.push(t);
          continue;
        }
        current = t;
        const submitted = await apiFetch<Team>(
          `/api/v1/teams/${t.id}/submit`,
          { method: "POST", body: JSON.stringify({}) },
        );
        done.push({ ...t, ...submitted });
      }
      setPlanTeams(done);
      setSubmittedPlanTeams(done);
      setSubmittedTeam(done[0] ?? null);
    } catch (err) {
      const mapped = mapPortalApiError(
        err,
        "Unable to submit team registration. Please review your details.",
      );
      // Keep teams already submitted in sync so a retry only sends the rest.
      setPlanTeams((prev) =>
        prev.map((t) => done.find((d) => d.id === t.id) ?? t),
      );
      setSubmitError({
        ...mapped,
        message: current
          ? `${current.teamName}: ${mapped.message}`
          : mapped.message,
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFinalSubmit() {
    if (isPlanTeam) return handlePlanFinalSubmit();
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
        {submittedPlanTeams.length > 0 ? (
          <div className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate">
            <p>
              Your {submittedTeam.registrationPlan ?? "plan"} registration (
              {formatLkr(submittedTeam.planTotalLkr)}) has been submitted. Our
              committee will verify your payment slip and squad details and
              notify you by email (check your inbox and spam folder for
              updates).
            </p>
            <ul className="mt-3 space-y-1 text-left">
              {submittedPlanTeams.map((t) => (
                <li
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-azure/15 bg-pale/40 px-4 py-2"
                >
                  <span>
                    <strong className="text-night">{t.teamName}</strong> ·{" "}
                    {getDivisionLabel(t.division, divisionOptions)}
                  </span>
                  <span className="flex items-center gap-2">
                    {t.registrationCode && (
                      <span className="font-mono text-xs font-bold text-azure">
                        {t.registrationCode}
                      </span>
                    )}
                    <TeamStatusBadge status={t.status} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate">
            <strong>{submittedTeam.teamName}</strong> has been submitted for{" "}
            <strong>
              {getDivisionLabel(submittedTeam.division, divisionOptions)}
            </strong>
            . Our committee will verify your payment slip and squad details and
            notify you by email (check your inbox and spam folder for
            updates).
          </p>
        )}
        {submittedPlanTeams.length === 0 && submittedTeam.registrationCode && (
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
      <RegistrationDeadlineBanner closeAt={howToData?.registrationCloseAt} />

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
            (s.num === 2 && allSquadsReady) ||
            (s.num === 3 && hasAnySlip);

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

      {/* Step 1 (companies): choose a plan and create all its teams */}
      {step === 1 && isPlanCreate && (
        <section className="rounded-2xl border border-azure/15 bg-white p-6 shadow-xs sm:p-8">
          <div className="mb-6 border-b border-azure/10 pb-4">
            <h2 className="big text-3xl text-night">
              {isChange
                ? "Step 1: Change Your Plan"
                : isUpgrade
                  ? "Step 1: Upgrade Your Plan"
                  : "Step 1: Choose Plan & Create Teams"}
            </h2>
            <p className="mt-1 text-sm text-slate">
              {isChange
                ? "Choose any plan, pick which current teams to keep, and enter details for any new teams. Payments you have made count toward the new plan, so you pay only the difference."
                : isUpgrade
                  ? "Choose a larger plan and enter details for the new teams only. You pay just the difference."
                  : "Pick one plan, enter details for every team in it, and pay once."}
            </p>
          </div>

          {emailUnverified && (
            <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold">Email Verification Required</p>
                  <p className="mt-0.5 text-xs text-amber-900">
                    Verify your email ({user?.email}) before creating a plan.
                    Check your inbox and spam folder for the link, or resend it.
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

          {planChangeResult ? (
            <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-950">
              <p className="font-bold">
                Your registration is now on: {planChangeResult.plan}
              </p>
              <p>Nothing more is due for the new plan.</p>
              {planChangeResult.creditLkr > 0 && (
                <p>
                  You have paid {formatLkr(planChangeResult.creditLkr)} more
                  than the new plan costs. Please contact the organizing
                  committee about this amount.
                </p>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                {planChangeResult.draftTeamId && (
                  <Link
                    href={`/register?teamId=${encodeURIComponent(planChangeResult.draftTeamId)}`}
                    className="rounded-lg bg-azure px-4 py-2 text-xs font-bold text-white hover:bg-ocean"
                  >
                    Continue Registration
                  </Link>
                )}
                <Link
                  href="/dashboard"
                  className="rounded-lg border border-azure/25 bg-white px-4 py-2 text-xs font-bold text-azure hover:bg-pale"
                >
                  Back to Dashboard
                </Link>
              </div>
            </div>
          ) : (
          <form onSubmit={handlePlanSubmit} className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate">
                  Registration Plan *
                </label>
                <select
                  value={planCode}
                  onChange={(e) => handlePlanChange(e.target.value)}
                  required
                  className={inputClass}
                >
                  <option value="" disabled>
                    Select a plan…
                  </option>
                  {[false, true].map((bronze) => {
                    const group = planOptions.filter(
                      (p) => Boolean(p.includesBronzePartnership) === bronze,
                    );
                    if (group.length === 0) return null;
                    return (
                      <optgroup
                        key={String(bronze)}
                        label={
                          bronze ? "Bronze Partnership plans" : "Standard plans"
                        }
                      >
                        {group.map((p) => {
                    const needed = neededTeamCounts(p, upgradeBase);
                    const full =
                      (needed.mens > 0 &&
                        howToData?.teamCounts?.MENS_INDUSTRY?.isFull) ||
                      (needed.womens > 0 &&
                        howToData?.teamCounts?.WOMENS_INDUSTRY?.isFull);
                    return (
                      <option key={p.code} value={p.code}>
                        {p.label} — {formatLkr(p.totalFeeLkr)}
                        {p.includesBronzePartnership && p.freeTeams
                          ? ` · ${formatFreeTeams(p.freeTeams)}`
                          : ""}
                        {full ? " (Full)" : ""}
                      </option>
                    );
                        })}
                      </optgroup>
                    );
                  })}
                </select>
                <ul className="mt-1.5 space-y-0.5 text-xs text-slate">
                  {["MENS_INDUSTRY", "WOMENS_INDUSTRY"].map((code) => {
                    const count = howToData?.teamCounts?.[code];
                    return count ? (
                      <li key={code}>
                        <strong>
                          {getDivisionLabel(code, divisionOptions)}:
                        </strong>{" "}
                        {formatTeamCount(count)}
                      </li>
                    ) : null;
                  })}
                </ul>
                {isUpgrade && planOptions.length === 0 && (
                  <p className="mt-1.5 text-xs font-semibold text-rose-700">
                    Your company is already on the largest plan. To add more
                    teams, contact the organizing committee.
                  </p>
                )}
                {selectedPlan && (
                  <p className="mt-1.5 text-xs font-semibold text-azure">
                    {selectedPlan.mensTeams} men&apos;s +{" "}
                    {selectedPlan.womensTeams} women&apos;s team(s) · Total{" "}
                    {formatLkr(selectedPlan.totalFeeLkr)}
                    {(isUpgrade || isChange) &&
                      ` · New teams: ${planForms.length}`}
                    {selectedPlan.includesBronzePartnership &&
                      ` · Bronze Partnership included${
                        selectedPlan.freeTeams
                          ? ` · ${formatFreeTeams(selectedPlan.freeTeams)}`
                          : ""
                      }`}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate">
                  Company Name *
                </label>
                <input
                  type="text"
                  required
                  value={organizationName}
                  readOnly={isUpgrade || isChange}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="e.g. Acme Tech"
                  className={inputClass}
                />
              </div>
            </div>

            {isChange && selectedPlan && (
              <fieldset className="rounded-xl border border-azure/15 bg-pale/30 p-4">
                <legend className="px-2 text-sm font-bold text-deep">
                  Your current teams
                </legend>
                <p className="mb-3 text-xs text-slate">
                  Tick the teams to keep in the new plan. Teams you untick are
                  withdrawn.
                </p>
                <ul className="space-y-2">
                  {upgradeBase.map((t) => {
                    const kept = keepIds.includes(t.id);
                    return (
                      <li key={t.id}>
                        <label className="flex items-center gap-3 text-sm text-night">
                          <input
                            type="checkbox"
                            checked={kept}
                            disabled={!canKeepTeam(t)}
                            onChange={() => toggleKeepTeam(t)}
                            className="h-4 w-4 accent-azure"
                          />
                          <span className="font-semibold">{t.teamName}</span>
                          <span className="text-xs text-slate">
                            {getDivisionLabel(t.division, divisionOptions)}
                          </span>
                          {!kept && (
                            <span className="text-xs font-semibold text-rose-700">
                              Will be withdrawn
                            </span>
                          )}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            )}

            {planForms.map((f, idx) => (
              <fieldset
                key={`${f.division}-${idx}`}
                className="rounded-xl border border-azure/15 bg-pale/30 p-4"
              >
                <legend className="px-2 text-sm font-bold text-deep">
                  Team {idx + 1} · {getDivisionLabel(f.division, divisionOptions)}
                </legend>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate">
                      Team Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={f.teamName}
                      onChange={(e) =>
                        updatePlanForm(idx, { teamName: e.target.value })
                      }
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
                      value={f.captainName}
                      onChange={(e) =>
                        updatePlanForm(idx, { captainName: e.target.value })
                      }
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
                      value={f.captainEmail}
                      onChange={(e) =>
                        updatePlanForm(idx, { captainEmail: e.target.value })
                      }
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
                      value={f.captainPhone}
                      onChange={(e) =>
                        updatePlanForm(idx, { captainPhone: e.target.value })
                      }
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
                      value={f.viceCaptainPhone}
                      onChange={(e) =>
                        updatePlanForm(idx, {
                          viceCaptainPhone: e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
              </fieldset>
            ))}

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
                disabled={savingStep1 || !selectedPlan || emailUnverified}
                className="inline-flex min-h-[44px] items-center rounded-lg bg-azure px-6 py-2.5 text-sm font-bold text-white transition hover:bg-ocean disabled:opacity-60"
              >
                {savingStep1
                  ? isChange
                    ? "Changing Plan..."
                    : "Creating Teams..."
                  : isChange
                    ? "Change Plan"
                    : "Create Teams & Continue"}
              </button>
            </div>
          </form>
          )}
        </section>
      )}

      {/* Step 1: Team Info */}
      {step === 1 && !isPlanCreate && (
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
                  disabled={!canEditDraft || isPlanTeam}
                  onChange={(e) => setDivision(e.target.value as DivisionCode)}
                  className={inputClass}
                >
                  {divisionOptions.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label}
                      {opt.entryFeeLkr > 0
                        ? ` — ${formatLkr(opt.entryFeeLkr)}`
                        : ""}
                      {howToData?.teamCounts?.[opt.code]
                        ? ` (${formatTeamCount(howToData.teamCounts[opt.code])})`
                        : opt.maxTeams > 0
                          ? ` (Max ${opt.maxTeams} teams)`
                          : ""}
                    </option>
                  ))}
                </select>
                {howToData?.teamCounts?.[division] && (
                  <p className="mt-1.5 text-xs font-semibold text-night">
                    {formatTeamCount(howToData.teamCounts[division])}
                  </p>
                )}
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
                Add 6 playing members and up to 2 substitutes, and choose 1
                captain. If you don&apos;t know everyone yet, save what you have
                or skip this step.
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

          {isPlanTeam && (
            <div className="mb-5 flex flex-wrap gap-2">
              {planTeams.map((t) => {
                const ready = (t.players?.length ?? 0) >= 6;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTeam(t)}
                    className={`rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                      t.id === team.id
                        ? "border-azure bg-azure text-white"
                        : "border-azure/25 bg-white text-azure hover:bg-pale"
                    }`}
                  >
                    {ready ? "✓ " : ""}
                    {t.teamName} ·{" "}
                    {getDivisionLabel(t.division, divisionOptions)}
                  </button>
                );
              })}
            </div>
          )}

          <SquadEditor
            key={team.id}
            teamId={team.id}
            division={team.division}
            divisionsConfig={divisionOptions}
            initialPlayers={team.players}
            captainName={team.captainName}
            disabled={!canEditDraft}
            disabledReason="This team can no longer be edited in the registration wizard."
            submitLabel={
              nextSquadTeam
                ? "Save Squad & Continue to Next Team"
                : "Save Squad & Continue to Payment"
            }
            onSaved={handleSquadSaved}
          />
          {canEditDraft && (
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={leaveSquadStep}
                className="rounded-lg border border-azure/25 px-4 py-2 text-xs font-semibold text-azure hover:bg-pale"
              >
                Skip for now &rarr;
              </button>
            </div>
          )}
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
                {isPlanTeam ? (
                  <>
                    your plan. Upload <strong>one</strong> slip for the amount
                    due:{" "}
                    <strong className="text-night">
                      {formatLkr(slipAmountDue)}
                    </strong>
                    {slipAmountDue < planTotal
                      ? ` (upgrade difference; plan total ${formatLkr(planTotal)})`
                      : ""}
                    . Your registration can be approved once the full price is
                    paid. The slip is applied to all{" "}
                    {editablePlanTeams.length} draft team(s).
                  </>
                ) : (
                  <>
                    <strong className="text-night">{team.teamName}</strong>.
                  </>
                )}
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

          {(isPlanTeam ? planSlips : slips).length > 0 && (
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
                {shownSlips.map((slip) => (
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
            teamId={(slipTeam ?? team).id}
            defaultAmountLkr={
              isPlanTeam
                ? slipAmountDue
                : team.feeAmountLkr || selectedDivisionCfg?.entryFeeLkr || 0
            }
            submitLabel={
              shownSlips.length > 0
                ? "Upload Replacement Slip & Continue"
                : "Upload Slip & Continue"
            }
            onUploaded={handleSlipUploaded}
          />
          {shownSlips.length === 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep(4)}
                className="rounded-lg border border-azure/25 px-4 py-2 text-xs font-semibold text-azure hover:bg-pale"
              >
                Skip for now &rarr;
              </button>
            </div>
          )}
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

          {isPlanTeam && (
            <div className="rounded-xl border border-azure/20 bg-pale/60 p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold tracking-wider text-deep uppercase">
                  Plan {team.registrationPlan ?? planCode} · All Teams
                </h3>
                <span className="text-sm font-bold text-azure">
                  Plan Total: {formatLkr(planTotal)}
                </span>
              </div>
              <ul className="space-y-2 text-sm">
                {planTeams.map((t) => {
                  const count = t.players?.length ?? 0;
                  return (
                    <li
                      key={t.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-azure/15 bg-white px-4 py-2.5"
                    >
                      <span>
                        <strong className="text-night">{t.teamName}</strong> ·{" "}
                        {getDivisionLabel(t.division, divisionOptions)}
                      </span>
                      <span className="flex items-center gap-3 text-xs">
                        <span
                          className={
                            count >= 6
                              ? "font-semibold text-emerald-700"
                              : "font-semibold text-rose-700"
                          }
                        >
                          {count} players
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setTeam(t);
                            setStep(2);
                          }}
                          className="font-semibold text-azure hover:underline"
                        >
                          Edit Squad
                        </button>
                        <TeamStatusBadge status={t.status} />
                      </span>
                    </li>
                  );
                })}
              </ul>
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
                <dt className="text-xs text-slate">
                  {isPlanTeam ? "Plan Total" : "Division Fee"}
                </dt>
                <dd className="font-bold text-azure">
                  {formatLkr(
                    isPlanTeam
                      ? planTotal
                      : team.feeAmountLkr || selectedDivisionCfg?.entryFeeLkr,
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
                No players saved yet.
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
                          {p.identifierType}: {p.identifierNumber || "missing"}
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
                Payment Slip ({shownSlips.length})
              </h3>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="text-xs font-semibold text-azure hover:underline"
              >
                Upload / Change Slip
              </button>
            </div>
            {shownSlips.length === 0 ? (
              <p className="text-sm text-rose-700">
                No payment slip uploaded yet.
              </p>
            ) : (
              <div className="space-y-2">
                {shownSlips.map((slip) => (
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

          {missingByTeam.length > 0 && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              <p className="font-bold">
                You can submit now and add these later from your dashboard:
              </p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
                {missingByTeam.map(({ name, missing }) => (
                  <li key={name}>
                    {isPlanTeam ? <strong>{name}: </strong> : null}
                    {missing.join(", ")}
                  </li>
                ))}
              </ul>
              <p className="mt-1.5 text-xs">
                The committee can only approve your registration after the
                payment slip is uploaded.
              </p>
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
              disabled={submitting || !canEditDraft}
              onClick={handleFinalSubmit}
              className="inline-flex min-h-[48px] items-center rounded-lg bg-azure px-7 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-ocean disabled:opacity-60"
            >
              {submitting
                ? "Submitting Registration..."
                : isPlanTeam
                  ? `Submit All ${planTeams.length} Teams`
                  : "Submit Registration"}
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
