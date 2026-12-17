"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { DrawTeam, DrawnPlace, GroupDrawState } from "@/lib/types";
import {
  ErrorBanner,
  LoadingState,
  adminInputClass,
  adminLabelClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
} from "@/components/admin/AdminUi";
import { DrawWheel, useWheelSpin } from "@/components/admin/DrawWheel";
import { KnockoutBracket } from "@/components/admin/KnockoutBracket";
import { getErrorMessage } from "@/components/admin/admin-utils";

const API = "/api/v1/admin/draw/groups";

/** Men's draw: choose a team, and the wheel gives it a place (A1 to D8) in the knockout. */
export function MensGroupDraw() {
  const [draw, setDraw] = useState<GroupDrawState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [teamId, setTeamId] = useState("");
  const [busy, setBusy] = useState(false);
  // While a result is on screen the wheel keeps the places it was spun with.
  const [wheelPlaces, setWheelPlaces] = useState<string[] | null>(null);
  const [result, setResult] = useState<DrawnPlace | null>(null);
  const wheel = useWheelSpin();

  const load = useCallback(async () => {
    try {
      setDraw(await apiFetch<GroupDrawState>(API));
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load the men's draw."));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (!draw) {
    return error ? (
      <ErrorBanner message={error} />
    ) : (
      <LoadingState label="Loading teams..." />
    );
  }

  const locked = busy || wheel.spinning;
  const { undrawnTeams, drawn, openPlaces } = draw;
  const total = undrawnTeams.length + drawn.length;
  const selectedTeam = undrawnTeams.find((team) => team.id === teamId);
  const places = wheelPlaces ?? [...(selectedTeam?.places ?? openPlaces)].sort();
  const isFinished = openPlaces.length === 0 && !wheelPlaces;

  const clearResult = () => {
    setResult(null);
    setWheelPlaces(null);
    setTeamId("");
    wheel.reset();
  };

  const handleSpin = async () => {
    if (!selectedTeam || locked) return;
    setBusy(true);
    setError(null);
    try {
      const drawnPlace = await apiFetch<DrawnPlace>(API, {
        method: "POST",
        body: JSON.stringify({ teamId: selectedTeam.id }),
      });
      // The places can have changed since this page loaded, so make sure the result is on the wheel.
      const onWheel = places.includes(drawnPlace.place)
        ? places
        : [...places, drawnPlace.place].sort();
      setWheelPlaces(onWheel);
      wheel.spinTo(onWheel.indexOf(drawnPlace.place), onWheel.length, () => {
        setResult(drawnPlace);
        void load();
      });
    } catch (err) {
      setError(getErrorMessage(err, "Failed to draw a place."));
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
      await apiFetch<void>(`${API}${path}`, { method: "DELETE" });
      clearResult();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to change the draw."));
    } finally {
      await load();
      setBusy(false);
    }
  };

  const undo = (team: DrawTeam, place: string) =>
    remove(
      `/${team.id}`,
      `Take ${team.teamName} out of ${place}? The team can be drawn again.`,
    );

  return (
    <div className="space-y-6">
      <ErrorBanner message={error} onDismiss={() => setError(null)} />

      <section className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-azure/15 bg-white p-5 shadow-xs sm:p-6">
        {isFinished ? (
          <p className="rounded-xl bg-pale px-4 py-10 text-center text-sm text-text">
            {total === 0
              ? "There are no approved men's teams to draw yet."
              : undrawnTeams.length > 0
                ? `All 32 places are taken. Left without a place: ${undrawnTeams.map((team) => team.teamName).join(", ")}.`
                : `The draw is finished. All ${total} teams have a place.`}
          </p>
        ) : (
          <>
            <div>
              <label htmlFor="draw-team" className={adminLabelClass}>
                Team
              </label>
              <select
                id="draw-team"
                value={teamId}
                disabled={locked || result !== null}
                onChange={(event) => setTeamId(event.target.value)}
                className={adminInputClass}
              >
                <option value="">Choose a team...</option>
                {(result ? [result.team] : undrawnTeams).map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.teamName} ({team.organizationName})
                  </option>
                ))}
              </select>
            </div>

            <div aria-live="polite" className="min-h-28 text-center">
              {result ? (
                <div className="space-y-4">
                  <p className="font-display text-3xl font-black text-night uppercase sm:text-4xl">
                    {result.team.teamName}{" "}
                    <span className="text-azure">&rarr; {result.place}</span>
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
                      onClick={() => void undo(result.team, result.place)}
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
                    disabled={!selectedTeam || locked}
                    className={`${adminPrimaryBtnClass} px-10 py-3 text-lg`}
                  >
                    {wheel.spinning ? "Spinning..." : "Spin the Wheel"}
                  </button>
                  <p className="text-sm text-slate">
                    {selectedTeam
                      ? `Drawing a place for ${selectedTeam.teamName}`
                      : "Choose a team first"}
                  </p>
                </div>
              )}
            </div>

            <DrawWheel
              items={places.map((place) => ({ id: place, label: place }))}
              rotation={wheel.rotation}
              spinMs={wheel.spinMs}
              winnerId={result?.place ?? null}
            />
          </>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-text uppercase">
            Knockout Draw
          </h2>
          <p className="text-sm text-slate">
            {drawn.length} of {total} teams drawn
            {total > 0 && total < 32 && ` · ${32 - total} byes`}
          </p>
        </div>
        {drawn.length > 0 && (
          <button
            type="button"
            disabled={locked}
            onClick={() =>
              void remove(
                "",
                `Clear the whole men's draw (${drawn.length} teams)? This cannot be undone.`,
              )
            }
            className="text-sm font-semibold text-rose-700 underline hover:text-rose-950 disabled:opacity-50"
          >
            Clear all
          </button>
        )}
      </div>

      <KnockoutBracket
        state={draw}
        highlightPlace={result?.place ?? null}
        disabled={locked}
        onUndo={(team, place) => void undo(team, place)}
      />
    </div>
  );
}
