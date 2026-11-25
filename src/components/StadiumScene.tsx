import type { CSSProperties } from "react";

// Small seeded random generator so the crowd flashes render the same on server and client.
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = seeded(2026);
const FLASHES = Array.from({ length: 46 }, () => {
  const x = 40 + rand() * 1520;
  const base = 640 - (1 - Math.pow((x - 800) / 840, 2)) * 190;
  return {
    cx: x.toFixed(0),
    cy: (base + rand() * 90).toFixed(0),
    r: (1.6 + rand() * 2).toFixed(1),
    delay: (-rand() * 3.6).toFixed(2) + "s",
  };
});

const BEAMS = [
  { points: "205,190 -320,760 650,760", origin: "205px 190px", a: "-3.5deg", b: "3deg", dur: "9s", delay: "0s" },
  { points: "1395,190 950,760 1920,760", origin: "1395px 190px", a: "3.5deg", b: "-3deg", dur: "10s", delay: "-4s" },
  { points: "520,250 180,720 900,720", origin: "520px 250px", a: "-4deg", b: "2.5deg", dur: "7.5s", delay: "-2s" },
  { points: "1080,250 700,720 1420,720", origin: "1080px 250px", a: "4deg", b: "-2.5deg", dur: "8.5s", delay: "-6s" },
];

export default function StadiumScene() {
  return (
    <svg
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      className="absolute inset-0 size-full"
    >
      <defs>
        <linearGradient id="beamA" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e8fbff" stopOpacity=".82" />
          <stop offset="1" stopColor="#58c7f7" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="turf" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1477c4" />
          <stop offset="1" stopColor="#07355f" />
        </linearGradient>
        <pattern id="crowd" width="15" height="13" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="2.6" fill="#2f7fc0" />
          <circle cx="11" cy="10" r="2.6" fill="#17578f" />
        </pattern>
        <pattern id="mow" width="110" height="120" patternUnits="userSpaceOnUse">
          <rect width="55" height="120" fill="#fff" opacity=".06" />
        </pattern>
      </defs>

      {/* Floodlight beams brighten with --lights as the hero scrolls. */}
      {BEAMS.map((b) => (
        <polygon
          key={b.points}
          points={b.points}
          fill="url(#beamA)"
          className="animate-sway [opacity:var(--lights,0.3)] mix-blend-screen [transform-box:view-box] motion-reduce:opacity-100"
          style={
            {
              transformOrigin: b.origin,
              "--a": b.a,
              "--b": b.b,
              animationDuration: b.dur,
              animationDelay: b.delay,
            } as CSSProperties
          }
        />
      ))}

      <path d="M-40 620C260 430 520 390 800 390s540 40 840 230v140H-40Z" fill="#06284d" />
      <path d="M-40 650C260 470 520 430 800 430s540 40 840 220v120H-40Z" fill="url(#crowd)" />
      <path d="M-40 690C280 540 530 505 800 505s520 35 840 185v80H-40Z" fill="#082f59" />
      <path d="M-40 712C280 570 530 535 800 535s520 35 840 177v60H-40Z" fill="url(#crowd)" opacity=".8" />
      <g fill="#031126">
        <rect x="199" y="188" width="12" height="450" />
        <rect x="1389" y="188" width="12" height="450" />
        <rect x="514" y="250" width="9" height="180" />
        <rect x="1077" y="250" width="9" height="180" />
      </g>
      <g fill="#eaffff" className="animate-breathe">
        <rect x="150" y="154" width="110" height="42" rx="4" />
        <rect x="1340" y="154" width="110" height="42" rx="4" />
        <rect x="486" y="224" width="66" height="28" rx="3" />
        <rect x="1049" y="224" width="66" height="28" rx="3" />
      </g>
      <g fill="#7bd7fb">
        <path
          d="M150 168h110M150 182h110M186 154v42M224 154v42M1340 168h110M1340 182h110M1376 154v42M1414 154v42"
          stroke="#0c5fa8"
          strokeWidth="2"
        />
      </g>

      <g>
        {FLASHES.map((f, i) => (
          <circle
            key={i}
            cx={f.cx}
            cy={f.cy}
            r={f.r}
            className="animate-flash fill-white opacity-0"
            style={{ animationDelay: f.delay }}
          />
        ))}
      </g>

      <ellipse cx="800" cy="1010" rx="1240" ry="430" fill="url(#turf)" />
      <ellipse cx="800" cy="1010" rx="1240" ry="430" fill="url(#mow)" />
      <ellipse cx="800" cy="1010" rx="1160" ry="382" fill="none" stroke="#fff" strokeOpacity=".78" strokeWidth="4" />
      <path d="M748 680h104l36 260H712Z" fill="#a9dff6" opacity=".72" />
      <path d="M738 716h124M722 884h156" stroke="#fff" strokeWidth="4" />
    </svg>
  );
}
