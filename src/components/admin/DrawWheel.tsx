"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/hooks";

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

const SPIN_MS = 6000;
const FULL_TURNS = 6;

/** Degrees the wheel must end on (within one turn) for a slice's middle to sit under the pointer. */
function restingAngle(index: number, count: number): number {
  const slice = 360 / count;
  return (360 - (index + 0.5) * slice) % 360;
}

/** Turns the wheel to a known slice, and reports when it has stopped. */
export function useWheelSpin() {
  const [rotation, setRotation] = useState(0);
  const [spinMs, setSpinMs] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return {
    rotation,
    spinMs,
    spinning,
    spinTo(index: number, count: number, onStop: () => void) {
      const duration = prefersReducedMotion() ? 0 : SPIN_MS;
      setSpinning(true);
      setSpinMs(duration);
      setRotation(FULL_TURNS * 360 + restingAngle(index, count));
      timer.current = setTimeout(() => {
        setSpinning(false);
        onStop();
      }, duration);
    },
    reset() {
      setSpinMs(0);
      setRotation(0);
    },
  };
}

export type WheelSpin = ReturnType<typeof useWheelSpin>;

export function DrawWheel({
  items,
  rotation,
  spinMs,
  winnerId,
}: {
  items: { id: string; label: string }[];
  rotation: number;
  /** How long the current turn takes; 0 to jump straight there. */
  spinMs: number;
  winnerId: string | null;
}) {
  const slice = items.length > 0 ? 360 / items.length : 360;
  // Short labels, such as places, have room for a bigger font than team names.
  const maxFont = items.every((item) => item.label.length <= 3) ? 30 : 15;
  const fontSize = Math.max(9, Math.min(maxFont, slice * (maxFont / 15) * 0.9));
  const maxChars = 22;

  return (
    <div className="relative mx-auto w-full max-w-[540px] in-[:fullscreen]:max-w-[80vh]">
      <div
        aria-hidden="true"
        className="absolute top-0 left-1/2 z-10 h-0 w-0 -translate-x-1/2 border-x-[16px] border-t-[34px] border-x-transparent border-t-amber-400 drop-shadow"
      />
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={`Draw wheel: ${items.map((item) => item.label).join(", ")}`}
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
          {items.length === 0 && (
            <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="#bfe9ff" />
          )}
          {items.map((item, index) => {
            const isOddLast =
              items.length > 1 &&
              items.length % 2 === 1 &&
              index === items.length - 1;
            const fill =
              item.id === winnerId
                ? "#fbbf24"
                : isOddLast
                  ? ODD_LAST_COLOR
                  : COLORS[index % 2];
            const name =
              item.label.length > maxChars
                ? `${item.label.slice(0, maxChars - 1)}…`
                : item.label;

            return (
              <g key={item.id}>
                {items.length === 1 ? (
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
                  fill={item.id === winnerId ? "#04162e" : "#ffffff"}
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
