"use client";

import { useRef } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { useNearViewport } from "@/lib/hooks";
import type { DivisionConfig, TeamCounts } from "@/lib/types";
import { formatTeamCount, getDivisionLabel } from "@/components/portal/portalUtils";

export default function Cta({
  teamCounts,
  divisions,
}: {
  teamCounts?: TeamCounts;
  divisions?: DivisionConfig[];
}) {
  const ref = useRef<HTMLElement>(null);
  const { user } = useAuth();
  // Fetch the background photo shortly before the section scrolls into view.
  const near = useNearViewport(ref);
  const dashboardHref =
    user && (user.role === "REVIEWER" || user.role === "ADMIN") ? "/admin" : "/dashboard";

  return (
    <section
      ref={ref}
      id="register"
      className="bg-sea bg-cover bg-[center_30%] py-[clamp(60px,8vw,104px)] text-center text-white"
      style={{
        backgroundImage: `linear-gradient(rgba(11,127,209,0.66), rgba(11,127,209,0.76))${
          near ? ", url(/images/players-setting-the-field.webp)" : ""
        }`,
        backgroundBlendMode: "normal, luminosity",
      }}
    >
      <div className="wrap">
        <h2 className="big text-[clamp(4.2rem,13vw,13rem)]">Bring your squad</h2>
        {teamCounts && Object.keys(teamCounts).length > 0 && (
          <ul className="mx-auto mt-4 max-w-xl space-y-1 text-base font-semibold">
            {Object.entries(teamCounts).map(([code, count]) => (
              <li key={code}>
                {getDivisionLabel(code, divisions)}:{" "}
                {formatTeamCount(count, true)}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-[22px] flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/register"
            className="inline-flex min-h-[54px] -skew-x-12 items-center bg-white px-[30px] py-3 text-[1.12rem] font-bold text-azure transition-colors hover:bg-ice"
          >
            Register your team
          </Link>
          {user && (
            <Link
              href={dashboardHref}
              className="inline-flex min-h-[54px] -skew-x-12 items-center border-2 border-white bg-night/35 px-[30px] py-3 text-[1.12rem] font-bold text-white transition-colors hover:bg-white/15"
            >
              Go to dashboard
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
