import type { GroupDrawState } from "@/lib/types";
import {
  GROUPS,
  MATCH_PLACES,
  getSide,
  type GroupCode,
} from "@/components/admin/KnockoutBracket";

/** The four groups and their first matches, small enough to stand next to the draw wheel. */
export function GroupBoard({
  state,
  highlightPlace,
}: {
  state: GroupDrawState;
  highlightPlace: string | null;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 @min-[420px]:grid-cols-2">
      {(Object.keys(GROUPS) as GroupCode[]).map((code) => (
        <section
          key={code}
          aria-label={`Group ${code} teams`}
          className="overflow-hidden rounded-xl bg-white text-text"
        >
          <h3
            className="flex items-baseline justify-between gap-2 px-3 py-1.5 text-white"
            style={{ background: GROUPS[code].color }}
          >
            <span className="big text-xl [@media(min-height:900px)]:in-[:fullscreen]:text-2xl">
              Group {code}
            </span>
            <span className="text-xs font-semibold">
              Ground {GROUPS[code].ground}
            </span>
          </h3>
          {MATCH_PLACES.map((positions) => (
            <ul
              key={positions[0]}
              aria-label={`Match ${(positions[0] + 1) / 2}`}
              className="px-2 py-1 not-last:border-b not-last:border-azure/25"
            >
              {positions.map((position) => {
                const { place, team, isBye } = getSide(
                  state,
                  `${code}${position}`,
                );
                return (
                  <li
                    key={place}
                    className={`flex min-h-6.5 items-center gap-2 rounded px-1 py-0.5 text-sm leading-tight [@media(min-height:900px)]:in-[:fullscreen]:min-h-8 [@media(min-height:900px)]:in-[:fullscreen]:text-base ${
                      place === highlightPlace ? "bg-amber-300" : ""
                    }`}
                  >
                    <span
                      className="w-6 shrink-0 text-xs font-bold"
                      style={{ color: isBye ? "#47708f" : GROUPS[code].color }}
                    >
                      {place}
                    </span>
                    {team ? (
                      <span className="min-w-0 font-semibold break-words">
                        {team.teamName}
                      </span>
                    ) : (
                      <span className="text-slate">
                        {isBye ? "No opponent" : "–"}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          ))}
        </section>
      ))}
    </div>
  );
}
