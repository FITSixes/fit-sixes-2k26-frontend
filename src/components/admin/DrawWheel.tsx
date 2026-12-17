"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/hooks";

const SIZE = 560;
const CENTER = SIZE / 2;
const RADIUS = 240;
const RIM = 22;
const BULBS = 24;

/** Neighbours always differ: an odd wheel ends on its own color, so the last slice never matches the first. */
const COLORS = ["#0a4f8f", "#0b7fd1"];
const ODD_LAST_COLOR = "#0a6fb8";

export interface WheelItem {
  id: string;
  label: string;
  color?: string;
}

function pointAt(angle: number, radius: number): [string, string] {
  const radians = ((angle - 90) * Math.PI) / 180;
  const x = CENTER + radius * Math.cos(radians);
  const y = CENTER + radius * Math.sin(radians);
  return [x.toFixed(2), y.toFixed(2)];
}

function slicePath(start: number, end: number): string {
  const largeArc = end - start > 180 ? 1 : 0;
  return `M ${CENTER} ${CENTER} L ${pointAt(start, RADIUS).join(" ")} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${pointAt(end, RADIUS).join(" ")} Z`;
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
  wheel,
  winnerId,
}: {
  items: WheelItem[];
  wheel: WheelSpin;
  winnerId: string | null;
}) {
  const slice = items.length > 0 ? 360 / items.length : 360;
  // Short labels, such as places, have room for a bigger font than team names.
  const maxFont = items.every((item) => item.label.length <= 3) ? 34 : 18;
  const fontSize = Math.max(9, Math.min(maxFont, slice * (maxFont / 15)));
  const maxChars = 20;

  return (
    <div className="mx-auto w-full max-w-[560px] in-[:fullscreen]:max-w-[80vh]">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={`Draw wheel: ${items.map((item) => item.label).join(", ")}`}
        className="w-full"
      >
        <defs>
          <linearGradient id="wheel-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fde68a" />
            <stop offset="0.5" stopColor="#d99a1c" />
            <stop offset="1" stopColor="#fcd34d" />
          </linearGradient>
        </defs>

        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS + RIM / 2}
          fill="#04162e"
          stroke="url(#wheel-gold)"
          strokeWidth={RIM}
        />
        {Array.from({ length: BULBS }, (_, index) => {
          const [cx, cy] = pointAt((index * 360) / BULBS, RADIUS + RIM / 2);
          return (
            <circle
              key={index}
              cx={cx}
              cy={cy}
              r={5}
              fill="#fffbeb"
              className={wheel.spinning ? "animate-bulb" : undefined}
              style={{ animationDelay: `${(index % 2) * -0.25}s` }}
            />
          );
        })}

        <g
          style={{
            transform: `rotate(${wheel.rotation}deg)`,
            transformOrigin: "center",
            transformBox: "view-box",
            transition: `transform ${wheel.spinMs}ms cubic-bezier(0.12, 0.75, 0.1, 1)`,
          }}
        >
          <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="#072a52" />
          {items.map((item, index) => {
            const isWinner = item.id === winnerId;
            const isOddLast =
              items.length > 1 &&
              items.length % 2 === 1 &&
              index === items.length - 1;
            const fill = isWinner
              ? "#fbbf24"
              : (item.color ?? (isOddLast ? ODD_LAST_COLOR : COLORS[index % 2]));
            const label =
              item.label.length > maxChars
                ? `${item.label.slice(0, maxChars - 1)}…`
                : item.label;

            return (
              <g key={item.id} opacity={winnerId && !isWinner ? 0.4 : 1}>
                {items.length === 1 ? (
                  <circle cx={CENTER} cy={CENTER} r={RADIUS} fill={fill} />
                ) : (
                  <path
                    d={slicePath(index * slice, (index + 1) * slice)}
                    fill={fill}
                    stroke="#ffffff"
                    strokeOpacity={0.75}
                    strokeWidth={2}
                  />
                )}
                {/* Runs from the rim towards the middle, along the center of the slice. */}
                <text
                  transform={`rotate(${(index + 0.5) * slice - 90} ${CENTER} ${CENTER})`}
                  x={CENTER + RADIUS - 22}
                  y={CENTER}
                  textAnchor="end"
                  dominantBaseline="central"
                  fontSize={fontSize}
                  fontWeight={700}
                  fill={isWinner ? "#04162e" : "#ffffff"}
                >
                  {label}
                </text>
              </g>
            );
          })}
        </g>

        <circle
          cx={CENTER}
          cy={CENTER}
          r={62}
          fill="#ffffff"
          stroke="url(#wheel-gold)"
          strokeWidth={7}
        />
        <image
          href="/images/fit-sixes-mark.webp"
          x={CENTER - 44}
          y={CENTER - 37}
          width={88}
          height={74}
        />
        {/* Pointer */}
        <path
          d={`M ${CENTER - 20} 3 H ${CENTER + 20} L ${CENTER} 52 Z`}
          fill="#ffffff"
          stroke="#04162e"
          strokeWidth={4}
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
