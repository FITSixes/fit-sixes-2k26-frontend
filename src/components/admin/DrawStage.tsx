"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { DrawTeam } from "@/lib/types";
import {
  DrawWheel,
  type WheelSpin,
} from "@/components/admin/DrawWheel";

const goldButton =
  "inline-flex items-center justify-center rounded-xl bg-amber-400 px-8 py-3.5 font-display text-2xl font-black tracking-wide text-night uppercase transition hover:bg-amber-300 focus-visible:outline-white disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/60";
const quietButton =
  "inline-flex items-center justify-center rounded-xl border border-white/30 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-50";

/** The wheel with its team picker and result, made to be shown on a big screen. */
export function DrawStage({
  title,
  progress,
  teams,
  selectedId,
  onSelect,
  wheelItems,
  wheel,
  winnerId,
  busy,
  onSpin,
  result,
  onNext,
  onUndo,
}: {
  title: string;
  progress: string;
  teams: DrawTeam[];
  selectedId: string;
  onSelect: (teamId: string) => void;
  wheelItems: { id: string; label: string }[];
  wheel: WheelSpin;
  winnerId: string | null;
  busy: boolean;
  onSpin: () => void;
  /** Shown in place of the team picker once the wheel has stopped. */
  result: ReactNode | null;
  onNext: () => void;
  onUndo: () => void;
}) {
  const stageRef = useRef<HTMLElement>(null);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const selectedTeam = teams.find((team) => team.id === selectedId);
  const locked = busy || wheel.spinning;

  useEffect(() => {
    const onChange = () =>
      setIsFullScreen(document.fullscreenElement === stageRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const handleSpin = () => {
    // On a phone the wheel is above the button and can be off screen.
    stageRef.current?.scrollIntoView({ block: "start" });
    onSpin();
  };

  const toggleFullScreen = () => {
    // Browsers can refuse full screen; the draw works the same without it.
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stageRef.current?.requestFullscreen?.().catch(() => undefined);
  };

  return (
    <section
      ref={stageRef}
      aria-label={title}
      className="flex flex-col gap-5 overflow-auto rounded-3xl bg-night bg-[radial-gradient(circle_at_30%_0%,#0c5fa8_0%,#072a52_38%,#04162e_75%)] p-5 text-white shadow-lg sm:p-7 [&:fullscreen]:rounded-none [&:fullscreen]:p-10"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="big text-3xl sm:text-4xl">{title}</h2>
          <p className="mt-1.5 text-sm text-ice">{progress}</p>
        </div>
        <button type="button" onClick={toggleFullScreen} className={quietButton}>
          {isFullScreen ? "Exit full screen" : "Full screen"}
        </button>
      </header>

      <div className="grid flex-1 items-center gap-5 min-[560px]:grid-cols-2 lg:gap-8">
        <DrawWheel
          items={wheelItems}
          rotation={wheel.rotation}
          spinMs={wheel.spinMs}
          winnerId={winnerId}
        />

        <div aria-live="polite" className="min-w-0">
          {result ? (
            <div className="animate-reveal space-y-7 text-center">
              {result}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onNext}
                  disabled={busy}
                  className={goldButton}
                >
                  {teams.length > 1 ? "Next team" : "Done"}
                </button>
                <button
                  type="button"
                  onClick={onUndo}
                  disabled={busy}
                  className={quietButton}
                >
                  Undo
                </button>
              </div>
            </div>
          ) : wheel.spinning ? (
            <div className="text-center">
              <p className="text-lg text-ice">Drawing for</p>
              <p className="big mt-3 text-5xl break-words in-[:fullscreen]:text-7xl">
                {selectedTeam?.teamName}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <fieldset disabled={locked}>
                <legend className="mb-3 text-lg font-semibold">
                  Choose a team
                </legend>
                <div className="grid max-h-[440px] scheme-dark grid-cols-1 gap-2 overflow-y-auto p-1 lg:grid-cols-2 in-[:fullscreen]:max-h-[62vh]">
                  {teams.map((team) => {
                    const isSelected = team.id === selectedId;
                    return (
                      <label
                        key={team.id}
                        className={`flex cursor-pointer flex-col justify-center rounded-lg border px-3 py-2 transition has-focus-visible:outline-3 has-focus-visible:outline-white ${
                          isSelected
                            ? "border-amber-400 bg-amber-400 text-night"
                            : "border-white/15 bg-white/8 hover:bg-white/15"
                        }`}
                      >
                        <input
                          type="radio"
                          name="draw-team"
                          value={team.id}
                          checked={isSelected}
                          onChange={() => onSelect(team.id)}
                          className="sr-only"
                        />
                        <span className="text-base leading-tight font-semibold break-words">
                          {team.teamName}
                        </span>
                        {team.organizationName.toLowerCase() !==
                          team.teamName.toLowerCase() && (
                          <span
                            className={`text-xs leading-snug break-words ${isSelected ? "text-night/75" : "text-ice/80"}`}
                          >
                            {team.organizationName}
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              <button
                type="button"
                onClick={handleSpin}
                disabled={!selectedTeam || locked}
                className={`${goldButton} w-full max-lg:px-4 max-lg:text-xl`}
              >
                {selectedTeam
                  ? `Spin for ${selectedTeam.teamName}`
                  : "Choose a team to spin"}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
