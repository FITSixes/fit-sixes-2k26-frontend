import type { DrawTeam } from "@/lib/types";

const SIZE = 500;
const CENTER = SIZE / 2;
const RADIUS = 236;

/** Neighbours always differ: an odd wheel ends on its own color, so the last slice never matches the first. */
const COLORS = ["#072a52", "#0b7fd1"];
const ODD_LAST_COLOR = "#0a6fb8";

function pointAt(angle: number, radius: number): string {
  const radians = ((angle - 90) * Math.PI) / 180;
  const x = CENTER + radius * Math.cos(radians);
  const y = CENTER + radius * Math.sin(radians);
  return `${x.toFixed(2)} ${y.toFixed(2)}`;
}

function slicePath(start: number, end: number): string {
  const largeArc = end - start > 180 ? 1 : 0;
  return `M ${CENTER} ${CENTER} L ${pointAt(start, RADIUS)} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${pointAt(end, RADIUS)} Z`;
}

/** Degrees the wheel must end on (within one turn) for a slice's middle to sit under the pointer. */
export function restingAngle(index: number, count: number): number {
  const slice = 360 / count;
  return (360 - (index + 0.5) * slice) % 360;
}

export function DrawWheel({
  teams,
  rotation,
  spinMs,
  winnerId,
}: {
  teams: DrawTeam[];
  rotation: number;
  /** How long the current turn takes; 0 to jump straight there. */
  spinMs: number;
  winnerId: string | null;
}) {
  const slice = teams.length > 0 ? 360 / teams.length : 360;
  const fontSize = Math.max(9, Math.min(15, slice * 0.9));
  const maxChars = 22;

  return (
    <div className="relative mx-auto w-full max-w-[540px]">
      <div
        aria-hidden="true"
        className="absolute top-0 left-1/2 z-10 h-0 w-0 -translate-x-1/2 border-x-[16px] border-t-[34px] border-x-transparent border-t-amber-400 drop-shadow"
      />
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={`Draw wheel with ${teams.length} team${teams.length === 1 ? "" : "s"}`}
        className="w-full pt-3"
      >
        <g
          style={{
            transform: `rotate(${rotation}deg)`,
            transformOrigin: "center",
            transformBox: "view-box",
            transition: `transform ${spinMs}ms cubic-bezier(0.12, 0.75, 0.1, 1)`,
          }}
        >
          <circle cx={CENTER} cy={CENTER} r={RADIUS + 8} fill="#04162e" />
          {teams.length === 0 && (
            <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="#bfe9ff" />
          )}
          {teams.map((team, index) => {
            const isOddLast =
              teams.length > 1 &&
              teams.length % 2 === 1 &&
              index === teams.length - 1;
            const fill =
              team.id === winnerId
                ? "#fbbf24"
                : isOddLast
                  ? ODD_LAST_COLOR
                  : COLORS[index % 2];
            const name =
              team.teamName.length > maxChars
                ? `${team.teamName.slice(0, maxChars - 1)}…`
                : team.teamName;

            return (
              <g key={team.id}>
                {teams.length === 1 ? (
                  <circle cx={CENTER} cy={CENTER} r={RADIUS} fill={fill} />
                ) : (
                  <path
                    d={slicePath(index * slice, (index + 1) * slice)}
                    fill={fill}
                    stroke="#c9f1ff"
                    strokeWidth={1.5}
                  />
                )}
                {/* Runs from the rim towards the middle, along the center of the slice. */}
                <text
                  transform={`rotate(${(index + 0.5) * slice - 90} ${CENTER} ${CENTER})`}
                  x={CENTER + RADIUS - 14}
                  y={CENTER}
                  textAnchor="end"
                  dominantBaseline="central"
                  fontSize={fontSize}
                  fontWeight={700}
                  fill={team.id === winnerId ? "#04162e" : "#ffffff"}
                >
                  {name}
                </text>
              </g>
            );
          })}
        </g>
        <circle
          cx={CENTER}
          cy={CENTER}
          r={34}
          fill="#ffffff"
          stroke="#04162e"
          strokeWidth={6}
        />
      </svg>
    </div>
  );
}
