"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { DivisionConfig, EventConfig } from "@/lib/types";
import {
  ErrorBanner,
  LoadingState,
  SuccessBanner,
  adminInputClass,
  adminLabelClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
} from "@/components/admin/AdminUi";
import {
  formatDateTime,
  fromDatetimeLocalValue,
  getErrorMessage,
  toDatetimeLocalValue,
} from "@/components/admin/admin-utils";

interface EventConfigFormState {
  editionYear: number;
  eventName: string;
  timezone: string;
  eventStartAt: string;
  registrationOpenAt: string;
  registrationCloseAt: string;
  squadLockAt: string;
  heroBadgeText: string;
  partnerSectionLabel: string;
  partnerDisplayYear: string;
  isPreviewMode: boolean;
  previewNoticeText: string;
  contactEmail: string;
  contactPhone: string;
  howToRegisterMd: string;
  divisionsConfig: DivisionConfig[];
}

function toFormState(cfg: EventConfig): EventConfigFormState {
  return {
    editionYear: cfg.editionYear ?? 2026,
    eventName: cfg.eventName ?? "FIT Sixes 2K26",
    timezone: cfg.timezone ?? "Asia/Colombo",
    eventStartAt: toDatetimeLocalValue(cfg.eventStartAt),
    registrationOpenAt: toDatetimeLocalValue(cfg.registrationOpenAt),
    registrationCloseAt: toDatetimeLocalValue(cfg.registrationCloseAt),
    squadLockAt: toDatetimeLocalValue(cfg.squadLockAt),
    heroBadgeText: cfg.heroBadgeText ?? "",
    partnerSectionLabel: cfg.partnerSectionLabel ?? "",
    partnerDisplayYear:
      cfg.partnerDisplayYear !== undefined && cfg.partnerDisplayYear !== null
        ? String(cfg.partnerDisplayYear)
        : "",
    isPreviewMode: Boolean(cfg.isPreviewMode),
    previewNoticeText: cfg.previewNoticeText ?? "",
    contactEmail: cfg.contactEmail ?? "",
    contactPhone: cfg.contactPhone ?? "",
    howToRegisterMd: cfg.howToRegisterMd ?? "",
    divisionsConfig: Array.isArray(cfg.divisionsConfig)
      ? cfg.divisionsConfig.map((div) => ({ ...div }))
      : [],
  };
}

export default function AdminConfigPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [form, setForm] = useState<EventConfigFormState | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<EventConfig>("/api/v1/admin/event-config", {
        method: "GET",
      });
      setForm(toFormState(data));
      setUpdatedAt(data.updatedAt ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load event configuration."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      void loadConfig();
    } else {
      setLoading(false);
    }
  }, [isAdmin, loadConfig]);

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs">
        <p className="font-display text-4xl font-black text-rose-700">403</p>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-text uppercase">
          Admin Access Only
        </h1>
        <p className="mt-2 text-sm text-slate">
          Only <span className="font-mono">ADMIN</span> users can edit
          tournament event configuration.
        </p>
        <Link
          href="/admin/teams"
          className="mt-4 inline-flex rounded-lg bg-azure px-4 py-2 text-sm font-semibold text-white hover:bg-ocean"
        >
          Back to Team Reviews
        </Link>
      </div>
    );
  }

  const updateDivision = (
    index: number,
    patch: Partial<DivisionConfig>,
  ) => {
    setForm((prev) => {
      if (!prev) return prev;
      const next = [...prev.divisionsConfig];
      next[index] = { ...next[index], ...patch };
      return { ...prev, divisionsConfig: next };
    });
  };

  const addDivision = () => {
    setForm((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        divisionsConfig: [
          ...prev.divisionsConfig,
          {
            code: "OPEN_DIVISION",
            label: "New Division",
            entryFeeLkr: 20000,
            maxTeams: 16,
            minPlayers: 6,
            maxPlayers: 8,
            playingCount: 6,
            maxSubstitutes: 2,
            oversPerInnings: 5,
            waitlistEnabled: true,
          },
        ],
      };
    });
  };

  const removeDivision = (index: number) => {
    setForm((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        divisionsConfig: prev.divisionsConfig.filter((_, idx) => idx !== index),
      };
    });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    const payload: Partial<EventConfig> = {
      editionYear: Number(form.editionYear),
      eventName: form.eventName.trim() || undefined,
      timezone: form.timezone.trim() || undefined,
      eventStartAt: fromDatetimeLocalValue(form.eventStartAt),
      registrationOpenAt: fromDatetimeLocalValue(form.registrationOpenAt),
      registrationCloseAt: fromDatetimeLocalValue(form.registrationCloseAt),
      squadLockAt: fromDatetimeLocalValue(form.squadLockAt),
      heroBadgeText: form.heroBadgeText.trim(),
      partnerSectionLabel: form.partnerSectionLabel.trim(),
      partnerDisplayYear: form.partnerDisplayYear.trim()
        ? Number(form.partnerDisplayYear)
        : undefined,
      isPreviewMode: form.isPreviewMode,
      previewNoticeText: form.previewNoticeText.trim(),
      contactEmail: form.contactEmail.trim() || null,
      contactPhone: form.contactPhone.trim() || null,
      howToRegisterMd: form.howToRegisterMd,
      divisionsConfig: form.divisionsConfig.map((div) => ({
        ...div,
        code: div.code.trim(),
        label: div.label.trim(),
        entryFeeLkr: Number(div.entryFeeLkr),
        maxTeams: Number(div.maxTeams),
        minPlayers: Number(div.minPlayers),
        maxPlayers: Number(div.maxPlayers),
        playingCount: Number(div.playingCount),
        maxSubstitutes: Number(div.maxSubstitutes),
        oversPerInnings:
          div.oversPerInnings !== undefined
            ? Number(div.oversPerInnings)
            : undefined,
      })),
    };

    try {
      const updated = await apiFetch<EventConfig>(
        "/api/v1/admin/event-config",
        {
          method: "PUT",
          body: JSON.stringify(payload),
        },
      );
      setForm(toFormState(updated));
      setUpdatedAt(updated.updatedAt ?? new Date().toISOString());
      setSuccess("Event configuration saved and landing cache revalidated.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save event configuration."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="big text-4xl text-text sm:text-5xl">Event Config</h1>
          <p className="mt-1 text-sm text-slate">
            Control countdown dates, registration windows, public copy,
            preview banner, division rules, and the registration guide.
          </p>
        </div>
        {updatedAt && (
          <p className="text-xs text-slate">
            Last updated: {formatDateTime(updatedAt)}
          </p>
        )}
      </div>

      <ErrorBanner message={error} onDismiss={() => setError(null)} />
      <SuccessBanner message={success} onDismiss={() => setSuccess(null)} />

      {loading || !form ? (
        <LoadingState label="Loading event configuration..." />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Dates & Schedule */}
          <section className="rounded-2xl border border-azure/15 bg-white p-5 shadow-xs">
            <h2 className="font-display text-2xl font-extrabold tracking-wide text-text uppercase">
              Schedule &amp; Registration Windows
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="cfg-edition-year" className={adminLabelClass}>
                  Edition Year
                </label>
                <input
                  id="cfg-edition-year"
                  type="number"
                  required
                  value={form.editionYear}
                  onChange={(e) =>
                    setForm((prev) =>
                      prev
                        ? { ...prev, editionYear: Number(e.target.value) }
                        : prev,
                    )
                  }
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="cfg-event-name" className={adminLabelClass}>
                  Event Name
                </label>
                <input
                  id="cfg-event-name"
                  type="text"
                  value={form.eventName}
                  onChange={(e) =>
                    setForm((prev) =>
                      prev ? { ...prev, eventName: e.target.value } : prev,
                    )
                  }
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="cfg-timezone" className={adminLabelClass}>
                  Timezone
                </label>
                <input
                  id="cfg-timezone"
                  type="text"
                  value={form.timezone}
                  onChange={(e) =>
                    setForm((prev) =>
                      prev ? { ...prev, timezone: e.target.value } : prev,
                    )
                  }
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="cfg-event-start" className={adminLabelClass}>
                  Event Start (Countdown Target)
                </label>
                <input
                  id="cfg-event-start"
                  type="datetime-local"
                  value={form.eventStartAt}
                  onChange={(e) =>
                    setForm((prev) =>
                      prev ? { ...prev, eventStartAt: e.target.value } : prev,
                    )
                  }
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="cfg-reg-open" className={adminLabelClass}>
                  Registration Open At
                </label>
                <input
                  id="cfg-reg-open"
                  type="datetime-local"
                  value={form.registrationOpenAt}
                  onChange={(e) =>
                    setForm((prev) =>
                      prev
                        ? { ...prev, registrationOpenAt: e.target.value }
                        : prev,
                    )
                  }
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="cfg-reg-close" className={adminLabelClass}>
                  Registration Close At
                </label>
                <input
                  id="cfg-reg-close"
                  type="datetime-local"
                  value={form.registrationCloseAt}
                  onChange={(e) =>
                    setForm((prev) =>
                      prev
                        ? { ...prev, registrationCloseAt: e.target.value }
                        : prev,
                    )
                  }
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="cfg-squad-lock" className={adminLabelClass}>
                  Squad Lock At
                </label>
                <input
                  id="cfg-squad-lock"
                  type="datetime-local"
                  value={form.squadLockAt}
                  onChange={(e) =>
                    setForm((prev) =>
                      prev ? { ...prev, squadLockAt: e.target.value } : prev,
                    )
                  }
                  className={adminInputClass}
                />
              </div>
            </div>
          </section>

          {/* Public Copy, Preview Banner & Contact */}
          <section className="rounded-2xl border border-azure/15 bg-white p-5 shadow-xs">
            <h2 className="font-display text-2xl font-extrabold tracking-wide text-text uppercase">
              Public Copy, Preview Banner &amp; Contact
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="cfg-hero-badge" className={adminLabelClass}>
                  Hero Badge Text
                </label>
                <input
                  id="cfg-hero-badge"
                  type="text"
                  required
                  value={form.heroBadgeText}
                  onChange={(e) =>
                    setForm((prev) =>
                      prev ? { ...prev, heroBadgeText: e.target.value } : prev,
                    )
                  }
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="cfg-partner-label" className={adminLabelClass}>
                  Partner Section Label
                </label>
                <input
                  id="cfg-partner-label"
                  type="text"
                  required
                  value={form.partnerSectionLabel}
                  onChange={(e) =>
                    setForm((prev) =>
                      prev
                        ? { ...prev, partnerSectionLabel: e.target.value }
                        : prev,
                    )
                  }
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="cfg-partner-year" className={adminLabelClass}>
                  Partner Display Year
                </label>
                <input
                  id="cfg-partner-year"
                  type="number"
                  value={form.partnerDisplayYear}
                  onChange={(e) =>
                    setForm((prev) =>
                      prev
                        ? { ...prev, partnerDisplayYear: e.target.value }
                        : prev,
                    )
                  }
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="cfg-contact-email" className={adminLabelClass}>
                  Contact Email
                </label>
                <input
                  id="cfg-contact-email"
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) =>
                    setForm((prev) =>
                      prev ? { ...prev, contactEmail: e.target.value } : prev,
                    )
                  }
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="cfg-contact-phone" className={adminLabelClass}>
                  Contact Phone
                </label>
                <input
                  id="cfg-contact-phone"
                  type="text"
                  value={form.contactPhone}
                  onChange={(e) =>
                    setForm((prev) =>
                      prev ? { ...prev, contactPhone: e.target.value } : prev,
                    )
                  }
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="cfg-preview-text" className={adminLabelClass}>
                  Preview Notice Text
                </label>
                <input
                  id="cfg-preview-text"
                  type="text"
                  value={form.previewNoticeText}
                  onChange={(e) =>
                    setForm((prev) =>
                      prev
                        ? { ...prev, previewNoticeText: e.target.value }
                        : prev,
                    )
                  }
                  className={adminInputClass}
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-text">
                <input
                  type="checkbox"
                  checked={form.isPreviewMode}
                  onChange={(e) =>
                    setForm((prev) =>
                      prev
                        ? { ...prev, isPreviewMode: e.target.checked }
                        : prev,
                    )
                  }
                  className="size-4 accent-azure"
                />
                Enable Preview Mode Notice in Footer
              </label>
            </div>
          </section>

          {/* How To Register Markdown */}
          <section className="rounded-2xl border border-azure/15 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-extrabold tracking-wide text-text uppercase">
                How to Register Guide (Markdown)
              </h2>
              <span className="text-xs text-slate">
                {form.howToRegisterMd.length} characters
              </span>
            </div>
            <textarea
              aria-label="How to register markdown"
              rows={8}
              value={form.howToRegisterMd}
              onChange={(e) =>
                setForm((prev) =>
                  prev ? { ...prev, howToRegisterMd: e.target.value } : prev,
                )
              }
              className={`${adminInputClass} mt-3 font-mono text-xs`}
            />
          </section>

          {/* Divisions Config */}
          <section className="rounded-2xl border border-azure/15 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-extrabold tracking-wide text-text uppercase">
                  Divisions Configuration ({form.divisionsConfig.length})
                </h2>
                <p className="text-xs text-slate">
                  Entry fees (LKR), team caps, squad limits, and overs per
                  innings.
                </p>
              </div>
              <button
                type="button"
                onClick={addDivision}
                className={adminSecondaryBtnClass}
              >
                + Add Division
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {form.divisionsConfig.map((div, index) => (
                <div
                  key={`${div.code}-${index}`}
                  className="rounded-xl border border-azure/15 bg-pale/30 p-4"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-azure">
                      Division #{index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeDivision(index)}
                      className="text-xs font-semibold text-rose-700 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className={adminLabelClass}>Code</label>
                      <input
                        type="text"
                        required
                        value={div.code}
                        onChange={(e) =>
                          updateDivision(index, { code: e.target.value })
                        }
                        className={`${adminInputClass} font-mono text-xs`}
                      />
                    </div>
                    <div>
                      <label className={adminLabelClass}>Label</label>
                      <input
                        type="text"
                        required
                        value={div.label}
                        onChange={(e) =>
                          updateDivision(index, { label: e.target.value })
                        }
                        className={adminInputClass}
                      />
                    </div>
                    <div>
                      <label className={adminLabelClass}>Entry Fee (LKR)</label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={div.entryFeeLkr}
                        onChange={(e) =>
                          updateDivision(index, {
                            entryFeeLkr: Number(e.target.value),
                          })
                        }
                        className={adminInputClass}
                      />
                    </div>
                    <div>
                      <label className={adminLabelClass}>Max Teams</label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={div.maxTeams}
                        onChange={(e) =>
                          updateDivision(index, {
                            maxTeams: Number(e.target.value),
                          })
                        }
                        className={adminInputClass}
                      />
                    </div>
                    <div>
                      <label className={adminLabelClass}>Min Players</label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={div.minPlayers}
                        onChange={(e) =>
                          updateDivision(index, {
                            minPlayers: Number(e.target.value),
                          })
                        }
                        className={adminInputClass}
                      />
                    </div>
                    <div>
                      <label className={adminLabelClass}>Max Players</label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={div.maxPlayers}
                        onChange={(e) =>
                          updateDivision(index, {
                            maxPlayers: Number(e.target.value),
                          })
                        }
                        className={adminInputClass}
                      />
                    </div>
                    <div>
                      <label className={adminLabelClass}>Playing Count</label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={div.playingCount}
                        onChange={(e) =>
                          updateDivision(index, {
                            playingCount: Number(e.target.value),
                          })
                        }
                        className={adminInputClass}
                      />
                    </div>
                    <div>
                      <label className={adminLabelClass}>Max Substitutes</label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={div.maxSubstitutes}
                        onChange={(e) =>
                          updateDivision(index, {
                            maxSubstitutes: Number(e.target.value),
                          })
                        }
                        className={adminInputClass}
                      />
                    </div>
                    <div>
                      <label className={adminLabelClass}>
                        Overs / Innings
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={div.oversPerInnings ?? 5}
                        onChange={(e) =>
                          updateDivision(index, {
                            oversPerInnings: Number(e.target.value),
                          })
                        }
                        className={adminInputClass}
                      />
                    </div>
                    <div className="flex items-end pb-2">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-text">
                        <input
                          type="checkbox"
                          checked={Boolean(div.waitlistEnabled)}
                          onChange={(e) =>
                            updateDivision(index, {
                              waitlistEnabled: e.target.checked,
                            })
                          }
                          className="size-4 accent-azure"
                        />
                        Waitlist Enabled
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => void loadConfig()}
              className={adminSecondaryBtnClass}
            >
              Reload
            </button>
            <button
              type="submit"
              disabled={saving}
              className={adminPrimaryBtnClass}
            >
              {saving ? "Saving Configuration..." : "Save Event Config"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
