import type { ReactNode } from "react";
import type { DrawTeam, GroupDrawState } from "@/lib/types";

export type GroupCode = "A" | "B" | "C" | "D";

/** Each group has one color, used on the wheel, in the result and in the bracket. */
export const GROUPS: Record<
  GroupCode,
  { ground: number; color: string; altColor: string }
> = {
  A: { ground: 1, color: "#0f66b3", altColor: "#1272c6" },
  B: { ground: 2, color: "#0a7048", altColor: "#0c7d51" },
  C: { ground: 3, color: "#b82441", altColor: "#cb2c4b" },
  D: { ground: 4, color: "#6a3bc0", altColor: "#7746d0" },
};

export const groupOf = (place: string) => place.charAt(0) as GroupCode;

/** Position 1 plays 8, 2 plays 7, 3 plays 6 and 4 plays 5. */
export const opponentPlace = (place: string) =>
  `${groupOf(place)}${9 - Number(place.charAt(1))}`;

export const matchNumber = (place: string) => {
  const position = Number(place.charAt(1));
  return Math.min(position, 9 - position);
};

type Side = { place: string; team?: DrawTeam; isBye: boolean };

/** Who reaches the group semi final: known already when the opponent is a bye. */
function semiFinalist([first, second]: Side[], match: number) {
  if (first.isBye && second.isBye) return <Muted>Bye</Muted>;
  if (first.isBye && second.team) return second.team.teamName;
  if (second.isBye && first.team) return first.team.teamName;
  return <Muted>Winner of Match {match}</Muted>;
}

function Muted({ children }: { children: ReactNode }) {
  return <span className="font-normal text-slate">{children}</span>;
}

function LaterMatch({
  match,
  first,
  second,
}: {
  match: number;
  first: ReactNode;
  second: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-azure/20 bg-white text-sm">
      <p className="bg-pale px-2.5 py-1 text-xs font-semibold text-slate">
        Match {match}
      </p>
      <p className="border-b border-azure/10 px-2.5 py-1.5 leading-tight font-semibold break-words text-text">
        {first}
      </p>
      <p className="px-2.5 py-1.5 leading-tight font-semibold break-words text-text">
        {second}
      </p>
    </div>
  );
}

/** The lines that join two matches to the next one. */
function Connector() {
  return (
    <div aria-hidden="true" className="relative hidden h-full sm:block">
      <div className="absolute top-1/4 bottom-1/4 left-0 w-1/2 rounded-r border-y-2 border-r-2 border-azure/35" />
      <div className="absolute top-1/2 left-1/2 w-1/2 border-t-2 border-azure/35" />
    </div>
  );
}

const MATCH_ROWS = [
  "sm:row-start-2",
  "sm:row-start-3",
  "sm:row-start-4",
  "sm:row-start-5",
];

const roundLabel = "mb-2 text-sm font-bold text-text sm:mb-0";

/** The men's 32-place knockout: 4 group brackets, 2 semi finals and the final. */
export function KnockoutBracket({
  state,
  highlightPlace,
  disabled,
  onUndo,
}: {
  state: GroupDrawState;
  highlightPlace: string | null;
  disabled: boolean;
  onUndo: (team: DrawTeam, place: string) => void;
}) {
  const teamAt = new Map(state.drawn.map((entry) => [entry.place, entry.team]));
  const getSide = (place: string): Side => ({
    place,
    team: teamAt.get(place),
    isBye: !teamAt.has(place) && !state.openPlaces.includes(place),
  });

  const renderSide = ({ place, team, isBye }: Side) => (
    <div
      key={place}
      className={`flex min-h-8 items-center gap-2 px-2 py-1 text-sm transition-colors not-last:border-b not-last:border-azure/10 ${
        place === highlightPlace ? "bg-amber-200" : ""
      }`}
    >
      <span
        className="w-7 shrink-0 rounded py-0.5 text-center text-xs font-bold text-white"
        style={{
          background: isBye ? "#7d95a8" : GROUPS[groupOf(place)].color,
        }}
      >
        {place}
      </span>
      {team ? (
        <>
          <span className="min-w-0 flex-1 leading-tight font-semibold break-words text-text">
            {team.teamName}
          </span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onUndo(team, place)}
            aria-label={`Undo ${team.teamName} in ${place}`}
            title="Undo"
            className="grid size-6 shrink-0 place-items-center rounded text-lg leading-none text-slate hover:bg-rose-100 hover:text-rose-700 disabled:opacity-40"
          >
            &times;
          </button>
        </>
      ) : (
        <Muted>{isBye ? "Bye (no opponent)" : "Not drawn yet"}</Muted>
      )}
    </div>
  );

  const renderGroup = (code: GroupCode) => {
    const { ground, color } = GROUPS[code];
    const matches = [1, 2, 3, 4].map((position) => [
      getSide(`${code}${position}`),
      getSide(`${code}${9 - position}`),
    ]);
    const drawnCount = matches.flat().filter((side) => side.team).length;

    return (
      <section
        key={code}
        aria-label={`Group ${code}`}
        className="overflow-hidden rounded-2xl border border-azure/15 bg-white shadow-sm"
      >
        <header
          className="flex items-center justify-between gap-3 px-5 py-3 text-white"
          style={{ background: color }}
        >
          <h3 className="big text-2xl">
            Ground {ground} – Group {code}
          </h3>
          <span className="text-sm font-semibold">
            {drawnCount} team{drawnCount === 1 ? "" : "s"}
          </span>
        </header>

        {/* Rounds side by side with joining lines; under each other on a phone. */}
        <div className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1.5fr)_20px_minmax(0,1.1fr)_20px_minmax(0,1.1fr)] sm:grid-rows-[auto_repeat(4,minmax(0,1fr))] sm:gap-x-0 sm:gap-y-2.5">
          <h4 className={`${roundLabel} sm:col-start-1 sm:row-start-1`}>
            Quarter Finals
          </h4>
          {matches.map((sides, index) => (
            <div
              key={index}
              className={`self-center overflow-hidden rounded-lg border border-azure/20 bg-white sm:col-start-1 ${MATCH_ROWS[index]}`}
            >
              <p className="bg-pale px-2.5 py-0.5 text-xs font-semibold text-slate">
                Match {index + 1}
              </p>
              {sides.map(renderSide)}
            </div>
          ))}

          <div className="sm:col-start-2 sm:row-span-2 sm:row-start-2">
            <Connector />
          </div>
          <div className="sm:col-start-2 sm:row-span-2 sm:row-start-4">
            <Connector />
          </div>

          <h4 className={`${roundLabel} sm:col-start-3 sm:row-start-1`}>
            Semi Finals
          </h4>
          <div className="self-center sm:col-start-3 sm:row-span-2 sm:row-start-2">
            <LaterMatch
              match={5}
              first={semiFinalist(matches[0], 1)}
              second={semiFinalist(matches[1], 2)}
            />
          </div>
          <div className="self-center sm:col-start-3 sm:row-span-2 sm:row-start-4">
            <LaterMatch
              match={6}
              first={semiFinalist(matches[2], 3)}
              second={semiFinalist(matches[3], 4)}
            />
          </div>

          <div className="sm:col-start-4 sm:row-span-4 sm:row-start-2">
            <Connector />
          </div>

          <h4 className={`${roundLabel} sm:col-start-5 sm:row-start-1`}>
            Group Final
          </h4>
          <div className="relative self-center sm:col-start-5 sm:row-span-4 sm:row-start-2">
            <LaterMatch
              match={7}
              first={<Muted>Winner of Match 5</Muted>}
              second={<Muted>Winner of Match 6</Muted>}
            />
            <p
              className="mt-3 rounded-lg px-2 py-1.5 text-center text-sm font-bold text-white sm:absolute sm:inset-x-0 sm:top-full"
              style={{ background: color }}
            >
              Group {code} Winner
            </p>
          </div>
        </div>
      </section>
    );
  };

  const semiFinal = (number: number, groups: GroupCode[]) => (
    <div className="flex-1 rounded-xl border border-white/20 bg-white/8 p-4 text-center">
      <p className="big text-2xl">Semi Final {number}</p>
      <p className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-sm font-semibold">
        {groups.map((code, index) => (
          <span key={code} className="contents">
            {index > 0 && <span className="text-ice">vs</span>}
            <span
              className="rounded-md px-2.5 py-1"
              style={{ background: GROUPS[code].color }}
            >
              Group {code} Winner
            </span>
          </span>
        ))}
      </p>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-5 xl:grid-cols-2">
        {(Object.keys(GROUPS) as GroupCode[]).map(renderGroup)}
      </div>

      <section
        aria-label="Semi finals and final"
        className="flex flex-col items-stretch gap-4 rounded-3xl bg-night bg-[radial-gradient(circle_at_50%_0%,#0c5fa8_0%,#072a52_45%,#04162e_85%)] p-6 text-white lg:flex-row lg:items-center"
      >
        {semiFinal(1, ["A", "B"])}
        <div className="order-last rounded-2xl bg-[linear-gradient(135deg,#fde68a,#f0b429_50%,#fcd34d)] px-10 py-6 text-center text-night lg:order-none">
          <p className="big text-5xl">Final</p>
          <p className="mt-2 text-sm font-semibold">SF1 Winner vs SF2 Winner</p>
        </div>
        {semiFinal(2, ["C", "D"])}
      </section>
    </div>
  );
}
