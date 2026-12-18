import type { ReactNode } from "react";
import type { DrawTeam, GroupDrawState } from "@/lib/types";

export type GroupCode = "A" | "B" | "C" | "D";

/** Each group has one color, used in the result and in the bracket. */
export const GROUPS: Record<
  GroupCode,
  { ground: number; color: string }
> = {
  A: { ground: 1, color: "#0f66b3" },
  B: { ground: 2, color: "#0a7048" },
  C: { ground: 3, color: "#b82441" },
  D: { ground: 4, color: "#6a3bc0" },
};

export const groupOf = (place: string) => place.charAt(0) as GroupCode;

/** Position 1 plays 2, 3 plays 4, 5 plays 6 and 7 plays 8. */
export const matchNumber = (place: string) =>
  Math.ceil(Number(place.charAt(1)) / 2);

export const opponentPlace = (place: string) => {
  const position = Number(place.charAt(1));
  return `${groupOf(place)}${position % 2 === 0 ? position - 1 : position + 1}`;
};

/** The two positions of each first match in a group. */
const MATCH_PLACES = [1, 3, 5, 7].map((position) => [
  position,
  position + 1,
]);

type Side = { place: string; team?: DrawTeam; isBye: boolean };

function getSide(state: GroupDrawState, place: string): Side {
  const team = state.drawn.find((entry) => entry.place === place)?.team;
  return { place, team, isBye: !team && !state.openPlaces.includes(place) };
}

/**
 * Who comes out of a match: null when both sides are empty, and already known when only one is.
 * An empty side can last until the group final, because the empty places are at the end of a group.
 */
function winnerOf(first: ReactNode, second: ReactNode, match: number) {
  if (!first || !second) return first || second;
  return <Muted>Winner of Match {match}</Muted>;
}

const NO_OPPONENT = "Bye (no opponent)";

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
    <div className="overflow-hidden rounded-lg border border-azure/20 bg-white text-xs @min-[540px]/group:text-sm">
      <p className="bg-pale px-2 py-0.5 text-xs font-semibold text-slate">
        Match {match}
      </p>
      <p className="border-b border-azure/10 px-1.5 py-1.5 leading-tight font-semibold break-words text-text">
        {first ?? <Muted>{NO_OPPONENT}</Muted>}
      </p>
      <p className="px-1.5 py-1.5 leading-tight font-semibold break-words text-text">
        {second ?? <Muted>{NO_OPPONENT}</Muted>}
      </p>
    </div>
  );
}

/** The lines that join two matches to the next one. */
function Connector() {
  return (
    <div aria-hidden="true" className="relative hidden h-full @min-[400px]/group:block">
      <div className="absolute top-1/4 bottom-1/4 left-0 w-1/2 rounded-r border-y-2 border-r-2 border-azure/35" />
      <div className="absolute top-1/2 left-1/2 w-1/2 border-t-2 border-azure/35" />
    </div>
  );
}

// The sizes follow the width of the group's card, which is narrower beside the wheel.
const MATCH_ROWS = [
  "@min-[400px]/group:row-start-2",
  "@min-[400px]/group:row-start-3",
  "@min-[400px]/group:row-start-4",
  "@min-[400px]/group:row-start-5",
];

const roundLabel = "text-sm font-bold text-text";

/** The men's 32-place knockout up to the 4 group winners. */
export function KnockoutGroups({
  state,
  highlightPlace,
  disabled,
  onUndo,
  showUndo = true,
  monochrome = false,
}: {
  state: GroupDrawState;
  highlightPlace: string | null;
  disabled: boolean;
  onUndo: (team: DrawTeam, place: string) => void;
  /** Off for the downloaded image. */
  showUndo?: boolean;
  /** Black and white, for the downloaded image. */
  monochrome?: boolean;
}) {
  const colorOf = (code: GroupCode) =>
    monochrome ? "#111111" : GROUPS[code].color;

  const renderSide = ({ place, team, isBye }: Side) => (
    <div
      key={place}
      className={`flex min-h-7 items-center gap-2 px-1.5 py-0.5 text-xs transition-colors @min-[540px]/group:text-sm not-last:border-b not-last:border-azure/10 ${
        place === highlightPlace ? "bg-amber-300" : ""
      }`}
    >
      <span
        className="w-7 shrink-0 rounded py-0.5 text-center text-xs font-bold text-white"
        style={{
          background: isBye ? "#8a8a8a" : colorOf(groupOf(place)),
        }}
      >
        {place}
      </span>
      {team ? (
        <>
          <span className="min-w-0 flex-1 leading-tight font-semibold break-words text-text">
            {team.teamName}
          </span>
          {showUndo && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onUndo(team, place)}
              aria-label={`Undo ${team.teamName} in ${place}`}
              title="Undo"
              className="grid size-5 shrink-0 place-items-center rounded text-lg leading-none text-slate hover:bg-rose-100 hover:text-rose-700 disabled:opacity-40"
            >
              &times;
            </button>
          )}
        </>
      ) : (
        <Muted>{isBye ? NO_OPPONENT : "Not drawn yet"}</Muted>
      )}
    </div>
  );

  const renderGroup = (code: GroupCode) => {
    const { ground } = GROUPS[code];
    const color = colorOf(code);
    const matches = MATCH_PLACES.map((positions) =>
      positions.map((position) => getSide(state, `${code}${position}`)),
    );
    const drawnCount = matches.flat().filter((side) => side.team).length;
    const semiFinalists = matches.map((sides, index) => {
      const [first, second] = sides.map(({ place, team, isBye }) =>
        isBye ? null : (team?.teamName ?? <Muted>Team in {place}</Muted>),
      );
      return winnerOf(first, second, index + 1);
    });
    const finalists = [
      winnerOf(semiFinalists[0], semiFinalists[1], 5),
      winnerOf(semiFinalists[2], semiFinalists[3], 6),
    ];

    return (
      <section
        key={code}
        aria-label={`Group ${code}`}
        className="@container/group overflow-hidden rounded-2xl bg-white"
      >
        <header
          className="flex items-center justify-between gap-3 px-4 py-2 text-white"
          style={{ background: color }}
        >
          <h3 className="big text-xl @min-[540px]/group:text-2xl">
            Ground {ground} – Group {code}
          </h3>
          <span className="text-sm font-semibold">
            {drawnCount} team{drawnCount === 1 ? "" : "s"}
          </span>
        </header>

        {/* Rounds side by side with joining lines; under each other on a phone. */}
        <div className="grid gap-3 p-3 @min-[400px]/group:grid-cols-[minmax(0,1.45fr)_12px_minmax(0,1fr)_12px_minmax(0,1fr)] @min-[400px]/group:grid-rows-[auto_repeat(4,minmax(0,1fr))] @min-[400px]/group:gap-x-0 @min-[400px]/group:gap-y-2">
          <h4 className={`${roundLabel} @min-[400px]/group:col-start-1 @min-[400px]/group:row-start-1`}>
            Quarter Finals
          </h4>
          {matches.map((sides, index) => (
            <div
              key={index}
              className={`self-center overflow-hidden rounded-lg border border-azure/20 bg-white @min-[400px]/group:col-start-1 ${MATCH_ROWS[index]}`}
            >
              <p className="bg-pale px-2 py-px text-xs font-semibold text-slate">
                Match {index + 1}
              </p>
              {sides.map(renderSide)}
            </div>
          ))}

          <div className="@min-[400px]/group:col-start-2 @min-[400px]/group:row-span-2 @min-[400px]/group:row-start-2">
            <Connector />
          </div>
          <div className="@min-[400px]/group:col-start-2 @min-[400px]/group:row-span-2 @min-[400px]/group:row-start-4">
            <Connector />
          </div>

          <h4 className={`${roundLabel} @min-[400px]/group:col-start-3 @min-[400px]/group:row-start-1`}>
            Semi Finals
          </h4>
          <div className="self-center @min-[400px]/group:col-start-3 @min-[400px]/group:row-span-2 @min-[400px]/group:row-start-2">
            <LaterMatch
              match={5}
              first={semiFinalists[0]}
              second={semiFinalists[1]}
            />
          </div>
          <div className="self-center @min-[400px]/group:col-start-3 @min-[400px]/group:row-span-2 @min-[400px]/group:row-start-4">
            <LaterMatch
              match={6}
              first={semiFinalists[2]}
              second={semiFinalists[3]}
            />
          </div>

          <div className="@min-[400px]/group:col-start-4 @min-[400px]/group:row-span-4 @min-[400px]/group:row-start-2">
            <Connector />
          </div>

          <h4 className={`${roundLabel} @min-[400px]/group:col-start-5 @min-[400px]/group:row-start-1`}>
            Group Final
          </h4>
          <div className="relative self-center @min-[400px]/group:col-start-5 @min-[400px]/group:row-span-4 @min-[400px]/group:row-start-2">
            <LaterMatch
              match={7}
              first={finalists[0]}
              second={finalists[1]}
            />
            <p
              className="mt-2 rounded-lg px-1 py-1.5 text-center text-xs @min-[540px]/group:text-sm font-bold text-white @min-[400px]/group:absolute @min-[400px]/group:inset-x-0 @min-[400px]/group:top-full"
              style={{ background: color }}
            >
              Group {code} Winner
            </p>
          </div>
        </div>
      </section>
    );
  };

  return (
    <div className={`@container ${monochrome ? "grayscale" : ""}`}>
      <div className="grid gap-4 @min-[820px]:grid-cols-2">
        {(Object.keys(GROUPS) as GroupCode[]).map(renderGroup)}
      </div>
    </div>
  );
}

/** The semi finals and the final. The semi final teams are left empty until they are known. */
export function KnockoutFinals() {
  const emptySlot = (
    <span
      aria-label="To be decided"
      className="h-8 w-36 rounded-md border border-dashed border-white/40 bg-white/5"
    />
  );
  const semiFinal = (number: number) => (
    <div className="flex-1 rounded-xl border border-white/20 bg-white/8 p-4 text-center">
      <p className="big text-2xl">Semi Final {number}</p>
      <p className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-sm font-semibold">
        {emptySlot}
        <span className="text-ice">vs</span>
        {emptySlot}
      </p>
    </div>
  );

  return (
    <section
      aria-label="Semi finals and final"
      className="flex flex-col items-stretch gap-4 rounded-3xl bg-night bg-[radial-gradient(circle_at_50%_0%,#0c5fa8_0%,#072a52_45%,#04162e_85%)] p-6 text-white lg:flex-row lg:items-center"
    >
      {semiFinal(1)}
      <div className="order-last rounded-2xl bg-[linear-gradient(135deg,#fde68a,#f0b429_50%,#fcd34d)] px-10 py-6 text-center text-night lg:order-none">
        <p className="big text-5xl">Final</p>
        <p className="mt-2 text-sm font-semibold">SF1 Winner vs SF2 Winner</p>
      </div>
      {semiFinal(2)}
    </section>
  );
}
