"use client";

import { useEffect, useState } from "react";

const TIME_ZONE = "Asia/Colombo";

/** Calendar day number in Sri Lanka time, for counting days between dates. */
function colomboDay(date: Date): number {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(
    date,
  );
  return Date.parse(ymd) / 86_400_000;
}

export function RegistrationDeadlineBanner({
  closeAt,
}: {
  closeAt: string | null | undefined;
}) {
  // Read the clock after mount so a cached server render never shows stale days.
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const close = closeAt ? new Date(closeAt) : null;
  if (!close || Number.isNaN(close.getTime())) return null;

  const day = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: TIME_ZONE,
  }).format(close);
  const time = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(close);

  const closed = now !== null && now >= close;
  let remaining = "";
  if (now && !closed) {
    const days = colomboDay(close) - colomboDay(now);
    remaining =
      days === 0 ? "closes today" : `${days} day${days === 1 ? "" : "s"} left`;
  }

  return (
    <div
      role="status"
      className="rounded-xl border-2 border-amber-400 bg-amber-100 px-5 py-4 text-center text-base font-bold text-amber-950"
    >
      Registration {closed ? "closed" : "closes"} {day}, {time} (Sri Lanka time)
      {remaining && ` — ${remaining}`}
    </div>
  );
}
