"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { prefersReducedMotion } from "@/lib/hooks";
import type {
  DrawMatch,
  DrawState,
  DrawTeam,
  WinnerDivisionCode,
} from "@/lib/types";
import {
  ErrorBanner,
  LoadingState,
  adminInputClass,
  adminLabelClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
} from "@/components/admin/AdminUi";
import { DrawWheel, restingAngle } from "@/components/admin/DrawWheel";
import {
  WINNER_DIVISION_OPTIONS,
  formatDivisionLabel,
  getErrorMessage,
  toWinnerDivision,
} from "@/components/admin/admin-utils";

const SPIN_MS = 6000;
const FULL_TURNS = 6;

export default function AdminDrawPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [draw, setDraw] = useState<DrawState | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Company and university teams are drawn together.
  const [category, setCategory] = useState<WinnerDivisionCode>("MENS");
  const [teamId, setTeamId] = useState("");
  const [busy, setBusy] = useState(false);

  // While a result is on screen the wheel keeps the teams it was spun with.
  const [wheelTeams, setWheelTeams] = useState<DrawTeam[] | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<DrawMatch | null>(null);
  const [rotation, setRotation] = useState(0);
  const [spinMs, setSpinMs] = useState(0);
  const spinTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    try {
      setDraw(await apiFetch<DrawState>("/api/v1/admin/draw"));
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load the draw."));
    }
  }, []);

  useEffect(() => {
    if (isAdmin) void load();
  }, [isAdmin, load]);

  useEffect(
    () => () => {
      if (spinTimer.current) clearTimeout(spinTimer.current);
    },
    [],
  );

  if (!isAdmin) {
    return <ErrorBanner message="Only admins can run the team draw." />;
  }

  const undrawn = (draw?.undrawnTeams ?? []).filter(
    (team) => toWinnerDivision(team.division) === category,
  );
  const matches = (draw?.matches ?? []).filter(
    (match) => toWinnerDivision(match.division) === category,
  );
  const selectedTeam = undrawn.find((team) => team.id === teamId);
  const opponents: DrawTeam[] =
    wheelTeams ??
    (selectedTeam
      ? undrawn.filter((team) => selectedTeam.opponentIds.includes(team.id))
      : undrawn);
  const label = formatDivisionLabel(category).toLowerCase();
  // Also finished when only teams of one company are left.
  const canDraw = undrawn.some((team) => team.opponentIds.length > 0);
  const isFinished = draw !== null && !canDraw && !wheelTeams;

  const clearResult = () => {
    setResult(null);
    setWheelTeams(null);
    setTeamId("");
    setSpinMs(0);
    setRotation(0);
  };

  const handleSpin = async () => {
    if (!selectedTeam || opponents.length === 0 || busy || spinning) return;
    setBusy(true);
    setError(null);
    try {
      const match = await apiFetch<DrawMatch>("/api/v1/admin/draw", {
        method: "POST",
        body: JSON.stringify({ teamId: selectedTeam.id }),
      });

      // A team approved since this page loaded can be picked too, so make sure it is on the wheel.
      const onWheel = opponents.some((team) => team.id === match.teamB.id)
        ? opponents
        : [...opponents, match.teamB];
      const index = onWheel.findIndex((team) => team.id === match.teamB.id);
      const duration = prefersReducedMotion() ? 0 : SPIN_MS;

      setWheelTeams(onWheel);
      setSpinning(true);
      setSpinMs(duration);
      setRotation(FULL_TURNS * 360 + restingAngle(index, onWheel.length));
      spinTimer.current = setTimeout(() => {
        setSpinning(false);
        setResult(match);
        void load();
      }, duration);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to draw an opponent."));
      // Someone else may have drawn this team in the meantime.
      setTeamId("");
      await load();
    } finally {
      setBusy(false);
    }
  };

  const remove = async (path: string, confirmText: string) => {
    if (!window.confirm(confirmText)) return;
    setBusy(true);
    setError(null);
    try {
      await apiFetch<void>(`/api/v1/admin/draw${path}`, { method: "DELETE" });
      clearResult();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to change the draw."));
    } finally {
      await load();
      setBusy(false);
    }
  };

  const undo = (match: DrawMatch) =>
    remove(
      `/${match.id}`,
      `Undo ${match.teamA.teamName} vs ${match.teamB.teamName}? Both teams can be drawn again.`,
    );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="big text-4xl text-text sm:text-5xl">Team Draw</h1>
        <p className="mt-1 text-sm text-slate">
          Choose a team, then spin the wheel to draw its opponent. Approved
          company and university teams are drawn together, but two teams from one
          company never meet. Each result is saved.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError(null)} />

      {!draw && !error && <LoadingState label="Loading teams..." />}

      {draw && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <section className="space-y-5 rounded-2xl border border-azure/15 bg-white p-5 shadow-xs sm:p-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="draw-category" className={adminLabelClass}>
                  Draw
                </label>
                <select
                  id="draw-category"
                  value={category}
                  disabled={busy || spinning}
                  onChange={(event) => {
                    clearResult();
                    setCategory(event.target.value as WinnerDivisionCode);
                  }}
                  className={adminInputClass}
                >
                  {WINNER_DIVISION_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="draw-team" className={adminLabelClass}>
                  Team
                </label>
                <select
                  id="draw-team"
                  value={teamId}
                  disabled={
                    busy || spinning || result !== null || !canDraw
                  }
                  onChange={(event) => setTeamId(event.target.value)}
                  className={adminInputClass}
                >
                  <option value="">Choose a team...</option>
                  {(result ? [result.teamA] : undrawn).map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.teamName} ({team.organizationName})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {isFinished ? (
              <p className="rounded-xl bg-pale px-4 py-10 text-center text-sm text-text">
                {matches.length === 0
                  ? `The ${label} draw needs approved teams from at least two companies or universities.`
                  : undrawn.length > 0
                    ? `The draw is finished. Left without an opponent: ${undrawn.map((team) => team.teamName).join(", ")}.`
                    : "The draw is finished. Every team has an opponent."}
              </p>
            ) : (
              <>
                <div aria-live="polite" className="min-h-28 text-center">
                  {result ? (
                    <div className="space-y-4">
                      <p className="font-display text-3xl font-black text-night uppercase sm:text-4xl">
                        {result.teamA.teamName}{" "}
                        <span className="text-azure">vs</span>{" "}
                        {result.teamB.teamName}
                      </p>
                      <div className="flex flex-wrap justify-center gap-2">
                        <button
                          type="button"
                          onClick={clearResult}
                          disabled={busy}
                          className={adminPrimaryBtnClass}
                        >
                          Next Draw
                        </button>
                        <button
                          type="button"
                          onClick={() => void undo(result)}
                          disabled={busy}
                          className={adminSecondaryBtnClass}
                        >
                          Undo
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() => void handleSpin()}
                        disabled={!selectedTeam || busy || spinning}
                        className={`${adminPrimaryBtnClass} px-10 py-3 text-lg`}
                      >
                        {spinning ? "Spinning..." : "Spin the Wheel"}
                      </button>
                      <p className="text-sm text-slate">
                        {selectedTeam
                          ? `Drawing an opponent for ${selectedTeam.teamName}`
                          : "Choose a team first"}
                      </p>
                    </div>
                  )}
                </div>

                <DrawWheel
                  teams={opponents}
                  rotation={rotation}
                  spinMs={spinMs}
                  winnerId={result?.teamB.id ?? null}
                />
              </>
            )}
          </section>

          <section className="rounded-2xl border border-azure/15 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-extrabold text-text uppercase">
                Drawn Matches ({matches.length})
              </h2>
              {matches.length > 0 && (
                <button
                  type="button"
                  disabled={busy || spinning}
                  onClick={() =>
                    void remove(
                      `?category=${category}`,
                      `Clear all ${matches.length} drawn matches in the ${label} draw? This cannot be undone.`,
                    )
                  }
                  className="text-xs font-semibold text-rose-700 underline hover:text-rose-950 disabled:opacity-50"
                >
                  Clear all
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-slate">
              {formatDivisionLabel(category)} draw · {undrawn.length} team
              {undrawn.length === 1 ? "" : "s"} still to draw
            </p>

            {matches.length === 0 ? (
              <p className="mt-4 text-sm text-slate">No matches drawn yet.</p>
            ) : (
              <ol className="mt-4 divide-y divide-azure/10">
                {matches.map((match, index) => (
                  <li
                    key={match.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm"
                  >
                    <span className="text-text">
                      <span className="mr-2 text-slate">{index + 1}.</span>
                      <strong>{match.teamA.teamName}</strong> vs{" "}
                      <strong>{match.teamB.teamName}</strong>
                    </span>
                    <button
                      type="button"
                      disabled={busy || spinning}
                      onClick={() => void undo(match)}
                      aria-label={`Undo ${match.teamA.teamName} vs ${match.teamB.teamName}`}
                      className="text-xs font-semibold text-azure underline hover:text-ocean disabled:opacity-50"
                    >
                      Undo
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
