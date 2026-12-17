import type { DrawTeam, GroupDrawState } from "@/lib/types";

const GROUPS = [
  { code: "A", ground: 1, header: "bg-blue", border: "border-blue/40" },
  { code: "B", ground: 2, header: "bg-emerald-700", border: "border-emerald-700/40" },
  { code: "C", ground: 3, header: "bg-rose-700", border: "border-rose-700/40" },
  { code: "D", ground: 4, header: "bg-violet-700", border: "border-violet-700/40" },
];

/** Position 1 plays 8, 2 plays 7, 3 plays 6 and 4 plays 5. */
const FIRST_ROUND = [1, 2, 3, 4].map((position) => [position, 9 - position]);

type Side = { place: string; team?: DrawTeam; isBye: boolean };

/** Who reaches the group semi final: known already when the opponent is a bye. */
function semiFinalist([first, second]: Side[], matchNumber: number): string {
  if (first.isBye && second.isBye) return "Bye";
  if (first.isBye && second.team) return second.team.teamName;
  if (second.isBye && first.team) return first.team.teamName;
  return `Winner of Match ${matchNumber}`;
}

function Versus({
  title,
  first,
  second,
}: {
  title: string;
  first: string;
  second: string;
}) {
  return (
    <div className="rounded-lg border border-azure/20 bg-white px-3 py-2 text-center text-sm text-text">
      <p className="text-xs font-semibold text-slate">{title}</p>
      <p className="font-semibold break-words">
        {first} <span className="font-normal text-slate">vs</span> {second}
      </p>
    </div>
  );
}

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

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-2">
        {GROUPS.map((group) => {
          const matches = FIRST_ROUND.map((positions) =>
            positions.map((position) => getSide(`${group.code}${position}`)),
          );
          return (
            <section
              key={group.code}
              aria-label={`Group ${group.code}`}
              className={`overflow-hidden rounded-2xl border bg-white shadow-xs ${group.border}`}
            >
              <h3
                className={`px-4 py-2.5 font-display text-xl font-extrabold text-white uppercase ${group.header}`}
              >
                Ground {group.ground} – Group {group.code}
              </h3>
              <div className="space-y-4 p-4">
                <div>
                  <h4 className="mb-2 text-sm font-bold text-text">
                    Quarter Finals
                  </h4>
                  <ol className="space-y-2">
                    {matches.map((sides, index) => (
                      <li
                        key={index}
                        className="rounded-lg border border-azure/15 bg-pale/40 px-3 py-2"
                      >
                        <p className="text-xs font-semibold text-slate">
                          Match {index + 1}
                        </p>
                        <ul>
                          {sides.map(({ place, team, isBye }) => (
                            <li
                              key={place}
                              className={`flex items-baseline gap-2 rounded px-1 py-0.5 text-sm ${
                                place === highlightPlace ? "bg-amber-200" : ""
                              }`}
                            >
                              <span className="w-6 shrink-0 font-bold text-azure">
                                {place}
                              </span>
                              {team ? (
                                <>
                                  <span className="min-w-0 flex-1 font-semibold break-words text-text">
                                    {team.teamName}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => onUndo(team, place)}
                                    aria-label={`Undo ${team.teamName} in ${place}`}
                                    className="text-xs font-semibold text-azure underline hover:text-ocean disabled:opacity-50"
                                  >
                                    Undo
                                  </button>
                                </>
                              ) : (
                                <span className="text-slate">
                                  {isBye ? "Bye" : "Not drawn yet"}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <h4 className="text-sm font-bold text-text sm:col-span-2">
                    Semi Finals
                  </h4>
                  <Versus
                    title="Match 5"
                    first={semiFinalist(matches[0], 1)}
                    second={semiFinalist(matches[1], 2)}
                  />
                  <Versus
                    title="Match 6"
                    first={semiFinalist(matches[2], 3)}
                    second={semiFinalist(matches[3], 4)}
                  />
                </div>

                <div>
                  <h4 className="mb-2 text-sm font-bold text-text">
                    Group Final
                  </h4>
                  <Versus
                    title="Match 7"
                    first="Winner of Match 5"
                    second="Winner of Match 6"
                  />
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <section
        aria-label="Semi finals and final"
        className="grid items-center gap-3 rounded-2xl bg-night p-5 sm:grid-cols-3"
      >
        <Versus
          title="Semi Final 1"
          first="Group A Winner"
          second="Group B Winner"
        />
        <div className="order-last rounded-lg bg-amber-400 px-3 py-3 text-center text-night sm:order-none">
          <p className="font-display text-2xl font-black uppercase">Final</p>
          <p className="text-sm font-semibold">SF1 Winner vs SF2 Winner</p>
        </div>
        <Versus
          title="Semi Final 2"
          first="Group C Winner"
          second="Group D Winner"
        />
      </section>
    </div>
  );
}
