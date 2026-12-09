"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { Announcement } from "@/lib/types";

const STORAGE_PREFIX = "fitsixes:announcement-closed:";

function isLive(a: Announcement, now: number): boolean {
  if (a.publishedAt && new Date(a.publishedAt).getTime() > now) return false;
  if (a.expiresAt && new Date(a.expiresAt).getTime() <= now) return false;
  return true;
}

function sortKey(a: Announcement): number {
  return new Date(a.publishedAt ?? a.createdAt).getTime() || 0;
}

/** Newest pinned URGENT announcement that is currently live. */
export function pickUrgentAnnouncement(
  list: Announcement[],
  now = Date.now(),
): Announcement | null {
  const urgent = list
    .filter((a) => a.severity === "URGENT" && a.isPinned && isLive(a, now))
    .sort((a, b) => sortKey(b) - sortKey(a));
  return urgent[0] ?? null;
}

function wasClosed(id: string): boolean {
  try {
    return window.localStorage.getItem(STORAGE_PREFIX + id) !== null;
  } catch {
    return false;
  }
}

export function UrgentAnnouncementPopup() {
  const pathname = usePathname();
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const skip = pathname.startsWith("/admin");

  useEffect(() => {
    if (skip) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/v1/public/announcements", {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) return;
        const json = (await res.json()) as
          | Announcement[]
          | { data?: Announcement[] | { announcements?: Announcement[] } };
        const raw = Array.isArray(json) ? json : json?.data;
        const list = Array.isArray(raw) ? raw : (raw?.announcements ?? []);
        const pick = pickUrgentAnnouncement(list);
        if (active && pick && !wasClosed(pick.id)) setAnnouncement(pick);
      } catch {
        // The popup is optional; ignore network errors.
      }
    })();
    return () => {
      active = false;
    };
  }, [skip]);

  function close() {
    if (announcement) {
      try {
        window.localStorage.setItem(
          STORAGE_PREFIX + announcement.id,
          new Date().toISOString(),
        );
      } catch {
        // Storage unavailable; it will simply show again next visit.
      }
    }
    setAnnouncement(null);
  }

  useEffect(() => {
    if (!announcement) return;
    closeRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [announcement]);

  if (!announcement || skip) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-night/70 p-4"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="urgent-announcement-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border-2 border-amber-400 bg-white p-6 shadow-2xl sm:p-8"
      >
        <p className="text-xs font-bold tracking-widest text-amber-700 uppercase">
          Important announcement
        </p>
        <h2
          id="urgent-announcement-title"
          className="big mt-2 text-3xl text-night sm:text-4xl"
        >
          {announcement.title}
        </h2>
        <p className="mt-3 text-base leading-relaxed whitespace-pre-line text-text">
          {announcement.body}
        </p>
        <div className="mt-6 text-right">
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-azure px-6 py-2.5 text-sm font-bold text-white hover:bg-ocean"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
