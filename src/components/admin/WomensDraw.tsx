"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { DrawMatch, DrawState, DrawTeam } from "@/lib/types";
import {
  ErrorBanner,
  LoadingState,
  adminInputClass,
  adminLabelClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
} from "@/components/admin/AdminUi";
import { DrawWheel, useWheelSpin } from "@/components/admin/DrawWheel";
import {
  getErrorMessage,
  toWinnerDivision,
} from "@/components/admin/admin-utils";

/** Women's draw: choose a team, and the wheel picks its opponent. */
export function WomensDraw() {
  const [draw, setDraw] = useState<DrawState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [teamId, setTeamId] = useState("");
  const [busy, setBusy] = useState(false);

  // While a result is on screen the wheel keeps the teams it was spun with.
  const [wheelTeams, setWheelTeams] = useState<DrawTeam[] | null>(null);
  const [result, setResult] = useState<DrawMatch | null>(null);
  const { rotation, spinMs, spinning, spinTo, reset } = useWheelSpin();

  const load = useCallback(async () => {
    try {
      setDraw(await apiFetch<DrawState>("/api/v1/admin/draw"));
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load the draw."));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const undrawn = (draw?.undrawnTeams ?? []).filter(
    (team) => toWinnerDivision(team.division) === "WOMENS",
  );
  const matches = (draw?.matches ?? []).filter(
    (match) => toWinnerDivision(match.division) === "WOMENS",
  );
  const selectedTeam = undrawn.find((team) => team.id === teamId);
  const opponents: DrawTeam[] =
    wheelTeams ??
    (selectedTeam
      ? undrawn.filter((team) => selectedTeam.opponentIds.includes(team.id))
      : undrawn);
  // Also finished when only teams of one company are left.
  const canDraw = undrawn.some((team) => team.opponentIds.length > 0);
  const isFinished = draw !== null && !canDraw && !wheelTeams;

  const clearResult = () => {
    setResult(null);
    setWheelTeams(null);
    setTeamId("");
    reset();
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

      setWheelTeams(onWheel);
      spinTo(index, onWheel.length, () => {
        setResult(match);
        void load();
      });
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
      <ErrorBanner message={error} onDismiss={() => setError(null)} />

      {!draw && !error && <LoadingState label="Loading teams..." />}

      {draw && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <section className="space-y-5 rounded-2xl border border-azure/15 bg-white p-5 shadow-xs sm:p-6">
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

            {isFinished ? (
              <p className="rounded-xl bg-pale px-4 py-10 text-center text-sm text-text">
                {matches.length === 0
                  ? `The women's draw needs approved teams from at least two companies or universities.`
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
                  items={opponents.map((team) => ({
                    id: team.id,
                    label: team.teamName,
                  }))}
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
                      "?category=WOMENS",
                      `Clear all ${matches.length} drawn matches in the women's draw? This cannot be undone.`,
                    )
                  }
                  className="text-xs font-semibold text-rose-700 underline hover:text-rose-950 disabled:opacity-50"
                >
                  Clear all
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-slate">
              {undrawn.length} team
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
