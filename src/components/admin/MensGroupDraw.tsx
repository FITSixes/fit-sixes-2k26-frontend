"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { DrawTeam, DrawnPlace, GroupDrawState } from "@/lib/types";
import {
  ErrorBanner,
  LoadingState,
} from "@/components/admin/AdminUi";
import { DownloadDrawImage } from "@/components/admin/DownloadDrawImage";
import { DrawStage } from "@/components/admin/DrawStage";
import { useWheelSpin } from "@/components/admin/DrawWheel";
import {
  GROUPS,
  KnockoutFinals,
  KnockoutGroups,
  groupOf,
  matchNumber,
  opponentPlace,
} from "@/components/admin/KnockoutBracket";
import { getErrorMessage } from "@/components/admin/admin-utils";

const API = "/api/v1/admin/draw/groups";

/** The drawn place, big enough to read from the back of a room. */
function PlaceResult({
  result: { place, team },
  draw,
}: {
  result: DrawnPlace;
  draw: GroupDrawState;
}) {
  const group = GROUPS[groupOf(place)];
  const otherPlace = opponentPlace(place);
  const opponent = draw.drawn.find((entry) => entry.place === otherPlace)?.team;

  return (
    <div className="space-y-4">
      <p className="big text-[clamp(2rem,13cqi,4rem)] break-words">
        {team.teamName}
      </p>
      <div className="flex items-center justify-center gap-4 text-left">
        <p
          className="big grid size-28 shrink-0 place-items-center rounded-2xl border-4 border-amber-300 text-7xl @min-[440px]:size-36 @min-[440px]:text-8xl"
          style={{ background: group.color }}
        >
          {place}
        </p>
        <div className="min-w-0">
          <p className="text-base text-ice">
            Ground {group.ground} · Match {matchNumber(place)}
          </p>
          <p className="mt-1 text-xl font-semibold break-words">
            {opponent
              ? `vs ${opponent.teamName}`
              : draw.openPlaces.includes(otherPlace)
                ? `vs ${otherPlace}, not drawn yet`
                : "No opponent in the first match (bye)"}
          </p>
        </div>
      </div>
    </div>
  );
}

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
  const progress = `${drawn.length} of ${total} teams drawn${total < 32 ? ` · ${32 - total} byes` : ""}`;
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
        void load().then(() => setResult(drawnPlace));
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

  const clearAll = drawn.length > 0 && (
    <button
      type="button"
      disabled={locked}
      onClick={() =>
        void remove(
          "",
          `Clear the whole men's draw (${drawn.length} teams)? This cannot be undone.`,
        )
      }
      className="text-sm font-semibold text-ice underline hover:text-white focus-visible:outline-white disabled:opacity-50"
    >
      Clear all
    </button>
  );
  const download = drawn.length > 0 && (
    <DownloadDrawImage
      state={draw}
      className="rounded-xl border border-white/30 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-white disabled:cursor-wait disabled:opacity-60"
    />
  );
  const actions = (
    <>
      {clearAll}
      {download}
    </>
  );
  const groups = (
    <KnockoutGroups
      state={draw}
      highlightPlace={result?.place ?? null}
      disabled={locked}
      onUndo={(team, place) => void undo(team, place)}
    />
  );

  return (
    // Wider than the rest of the page, to fit the knockout beside the wheel.
    <div className="space-y-6 xl:mx-[max(50%-50vw+1.5rem,50%-900px)]">
      <ErrorBanner message={error} onDismiss={() => setError(null)} />

      {isFinished ? (
        <section
          aria-label="Men's Draw"
          className="space-y-5 rounded-3xl bg-night p-5 text-white sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-lg">
              {total === 0
                ? "There are no approved men's teams to draw yet."
                : undrawnTeams.length > 0
                  ? `All 32 places are taken. Left without a place: ${undrawnTeams.map((team) => team.teamName).join(", ")}.`
                  : `The draw is finished. All ${total} teams have a place.`}
            </p>
            <div className="flex flex-wrap items-center gap-5">
              {actions}
            </div>
          </div>
          {groups}
        </section>
      ) : (
        <DrawStage
          title="Men's Draw"
          progress={progress}
          teams={undrawnTeams}
          selectedId={teamId}
          onSelect={setTeamId}
          wheelItems={places.map((place) => ({ id: place, label: place }))}
          wheel={wheel}
          winnerId={result?.place ?? null}
          busy={busy}
          onSpin={() => void handleSpin()}
          result={result && <PlaceResult result={result} draw={draw} />}
          onNext={clearResult}
          onUndo={() => result && void undo(result.team, result.place)}
          board={groups}
          actions={actions}
        />
      )}

      <KnockoutFinals />
    </div>
  );
}
