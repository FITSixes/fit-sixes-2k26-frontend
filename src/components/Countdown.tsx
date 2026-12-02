"use client";

import { useEffect, useState } from "react";
import { EVENT_DATE } from "@/lib/data";

const pad = (n: number) => String(n).padStart(2, "0");

function partsLeft(target: number) {
  const left = Math.max(0, target - Date.now());
  return [
    pad(Math.floor(left / 864e5)),
    pad(Math.floor(left / 36e5) % 24),
    pad(Math.floor(left / 6e4) % 60),
    pad(Math.floor(left / 1e3) % 60),
  ];
}

const LABELS = ["Days", "Hours", "Minutes", "Seconds"];

export interface CountdownProps {
  eventStartAt?: string | null;
}

export default function Countdown({ eventStartAt = EVENT_DATE }: CountdownProps) {
  // Starts as "--" on the server and first client render, then ticks once the date is set.
  const [parts, setParts] = useState(["--", "--", "--", "--"]);

  useEffect(() => {
    if (!eventStartAt) {
      setParts(["--", "--", "--", "--"]);
      return;
    }
    const target = new Date(eventStartAt).getTime();
    if (Number.isNaN(target)) {
      setParts(["--", "--", "--", "--"]);
      return;
    }
    const tick = () => setParts(partsLeft(target));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [eventStartAt]);

  return (
    <div
      aria-label={eventStartAt ? "Countdown to FIT Sixes 2K26" : "Countdown starts when the date is announced"}
      className="mx-auto flex w-max max-w-full gap-[clamp(14px,2vw,28px)] rounded-[14px] border border-ice/42 bg-deep/88 px-[clamp(16px,2vw,26px)] py-3"
    >
      {LABELS.map((label, i) => (
        <div key={label} className="min-w-[54px] text-center phone:min-w-[46px]">
          <small className="block text-[0.84rem] text-ice">{label}</small>
          <b className="block font-display text-[clamp(2.2rem,3.8vw,3.5rem)] leading-none font-black tabular-nums">
            {parts[i]}
          </b>
        </div>
      ))}
    </div>
  );
}
