"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth";
import type { WinnerDivisionCode } from "@/lib/types";
import { ErrorBanner } from "@/components/admin/AdminUi";
import { MensGroupDraw } from "@/components/admin/MensGroupDraw";
import { WomensDraw } from "@/components/admin/WomensDraw";
import { WINNER_DIVISION_OPTIONS } from "@/components/admin/admin-utils";

export default function AdminDrawPage() {
  const { user } = useAuth();
  const [category, setCategory] = useState<WinnerDivisionCode>("MENS");

  if (user?.role !== "ADMIN") {
    return <ErrorBanner message="Only admins can run the team draw." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="big text-4xl text-text sm:text-5xl">Team Draw</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate">
          {category === "MENS"
            ? "Choose a team, then spin the wheel to draw its place in the knockout. Company and university teams are drawn together, and teams from one company always go to different groups. Each result is saved."
            : "Choose a team, then spin the wheel to draw its opponent. Two teams from one company never meet. Each result is saved."}
        </p>
      </div>

      <div className="inline-flex rounded-xl border border-azure/20 bg-white p-1">
        {WINNER_DIVISION_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={category === option.value}
            onClick={() => setCategory(option.value)}
            className={`rounded-lg px-6 py-2 text-sm font-semibold transition ${
              category === option.value
                ? "bg-night text-white"
                : "text-text hover:bg-pale"
            }`}
          >
            {option.label} Draw
          </button>
        ))}
      </div>

      {category === "MENS" ? <MensGroupDraw /> : <WomensDraw />}
    </div>
  );
}
