import type { PendingTeamChanges, Team, TeamDetailChanges } from "@/lib/types";

const DETAIL_LABELS: Record<keyof TeamDetailChanges, string> = {
  teamName: "Team name",
  organizationName: "Company",
  captainName: "Captain name",
  captainEmail: "Captain email",
  captainPhone: "Captain phone",
  viceCaptainPhone: "Vice-captain phone",
};

type SquadPlayer = NonNullable<PendingTeamChanges["players"]>[number];

function describePlayer(p: SquadPlayer): string {
  return [
    p.fullName,
    p.role.replace(/_/g, " ").toLowerCase(),
    p.identifierNumber || "no ID yet",
    p.isCaptain ? "captain" : null,
    p.isSubstitute ? "substitute" : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** What a captain's waiting edits would change, compared with the team as it is now. */
export function PendingChangesSummary({ team }: { team: Team }) {
  const changes = team.pendingChanges;
  if (!changes) return null;

  const details = Object.entries(changes.details ?? {}) as [
    keyof TeamDetailChanges,
    string | null,
  ][];
  const current = (team.players ?? []).map(describePlayer);
  const next = changes.players?.map(describePlayer);

  return (
    <div className="space-y-3 text-sm">
      {details.length > 0 && (
        <dl className="space-y-1.5">
          {details.map(([field, value]) => (
            <div key={field}>
              <dt className="text-xs font-semibold text-slate">
                {DETAIL_LABELS[field] ?? field}
              </dt>
              <dd className="break-words text-text">
                <del className="text-slate">{team[field] || "Empty"}</del>{" "}
                &rarr; <strong>{value || "Empty"}</strong>
              </dd>
            </div>
          ))}
        </dl>
      )}
      {next && (
        <div>
          <p className="text-xs font-semibold text-slate">
            New squad ({next.length} player{next.length === 1 ? "" : "s"})
          </p>
          <ul className="mt-1 space-y-0.5 text-xs">
            {next.map((player, idx) => (
              <li key={idx} className="text-text">
                {player}
                {!current.includes(player) && (
                  <strong className="ml-1.5 text-emerald-700">New</strong>
                )}
              </li>
            ))}
            {current
              .filter((player) => !next.includes(player))
              .map((player, idx) => (
                <li key={`removed-${idx}`} className="text-slate">
                  <del>{player}</del>
                  <strong className="ml-1.5 text-rose-700">Removed</strong>
                </li>
              ))}
          </ul>
        </div>
      )}
    </div>
  );
}
