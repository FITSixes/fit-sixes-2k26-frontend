"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { StatComputedSource, StatItem, StatMode } from "@/lib/types";
import {
  ErrorBanner,
  LoadingState,
  SuccessBanner,
  adminInputClass,
  adminLabelClass,
  adminPrimaryBtnClass,
} from "./AdminUi";
import { R2ImageUploader } from "./R2ImageUploader";
import { getErrorMessage } from "./admin-utils";

interface StatDraft {
  id: string;
  key: string;
  label: string;
  value: number;
  suffix: string;
  mode: StatMode;
  computedSource: StatComputedSource | "";
  backgroundImageUrl: string;
  sortOrder: number;
  isPublished: boolean;
}

function toStatDraft(item: StatItem, index: number): StatDraft {
  return {
    id: item.id || item.key || String(index),
    key: item.key || "",
    label: item.label || "",
    value: Number(item.value ?? 0),
    suffix: item.suffix ?? "+",
    mode: item.mode ?? "MANUAL",
    computedSource: item.computedSource ?? "",
    backgroundImageUrl: item.backgroundImageUrl || item.bg || "",
    sortOrder: item.sortOrder ?? item.displayOrder ?? index,
    isPublished: item.isPublished ?? true,
  };
}

export function CmsStatsTab() {
  const [drafts, setDrafts] = useState<StatDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<StatItem[]>("/api/v1/admin/stats", {
        method: "GET",
      });
      setDrafts(Array.isArray(data) ? data.map(toStatDraft) : []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load site stats."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const updateDraft = (id: string, patch: Partial<StatDraft>) => {
    setDrafts((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  const handleSave = async (draft: StatDraft) => {
    setSavingId(draft.id);
    setError(null);
    setSuccess(null);
    try {
      await apiFetch(`/api/v1/admin/stats/${draft.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          label: draft.label.trim(),
          value: Number(draft.value),
          manualValue: Number(draft.value),
          suffix: draft.suffix,
          mode: draft.mode,
          computedSource:
            draft.mode === "AUTO_COMPUTED" && draft.computedSource
              ? draft.computedSource
              : null,
          backgroundImageUrl: draft.backgroundImageUrl.trim() || undefined,
          sortOrder: Number(draft.sortOrder),
          isPublished: draft.isPublished,
        }),
      });
      setSuccess(`Saved stat "${draft.label}".`);
      await loadStats();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update stat."));
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return <LoadingState label="Loading site stats..." />;
  }

  return (
    <div className="space-y-5">
      <ErrorBanner message={error} onDismiss={() => setError(null)} />
      <SuccessBanner message={success} onDismiss={() => setSuccess(null)} />

      {drafts.length === 0 ? (
        <div className="rounded-2xl border border-azure/15 bg-white p-6 text-sm text-slate">
          No stats found.
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {drafts.map((draft) => (
            <div
              key={draft.id}
              className="rounded-2xl border border-azure/15 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2 border-b border-azure/10 pb-3">
                <div>
                  <h3 className="font-display text-2xl font-extrabold tracking-wide text-text uppercase">
                    {draft.label || draft.key || "Stat Panel"}
                  </h3>
                  {draft.key && (
                    <p className="font-mono text-xs text-slate">
                      Key: {draft.key}
                    </p>
                  )}
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-text">
                  <input
                    type="checkbox"
                    checked={draft.isPublished}
                    onChange={(e) =>
                      updateDraft(draft.id, { isPublished: e.target.checked })
                    }
                    className="size-4 accent-azure"
                  />
                  Published
                </label>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={adminLabelClass}>Label</label>
                  <input
                    type="text"
                    maxLength={60}
                    value={draft.label}
                    onChange={(e) =>
                      updateDraft(draft.id, { label: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </div>

                <div>
                  <label className={adminLabelClass}>Suffix</label>
                  <input
                    type="text"
                    maxLength={8}
                    value={draft.suffix}
                    onChange={(e) =>
                      updateDraft(draft.id, { suffix: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </div>

                <div>
                  <label className={adminLabelClass}>Mode</label>
                  <select
                    value={draft.mode}
                    onChange={(e) =>
                      updateDraft(draft.id, {
                        mode: e.target.value as StatMode,
                      })
                    }
                    className={adminInputClass}
                  >
                    <option value="MANUAL">Manual Value</option>
                    <option value="AUTO_COMPUTED">Auto Computed</option>
                  </select>
                </div>

                {draft.mode === "AUTO_COMPUTED" ? (
                  <div>
                    <label className={adminLabelClass}>Computed Source</label>
                    <select
                      value={draft.computedSource}
                      onChange={(e) =>
                        updateDraft(draft.id, {
                          computedSource: e.target.value as StatComputedSource,
                        })
                      }
                      className={adminInputClass}
                    >
                      <option value="">Select source...</option>
                      <option value="PARTICIPANTS">Participants</option>
                      <option value="MATCHES">Matches</option>
                      <option value="ORGANIZATIONS">Organizations</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className={adminLabelClass}>Manual Value</label>
                    <input
                      type="number"
                      min={0}
                      value={draft.value}
                      onChange={(e) =>
                        updateDraft(draft.id, { value: Number(e.target.value) })
                      }
                      className={adminInputClass}
                    />
                  </div>
                )}

                <div>
                  <label className={adminLabelClass}>Sort Order</label>
                  <input
                    type="number"
                    value={draft.sortOrder}
                    onChange={(e) =>
                      updateDraft(draft.id, {
                        sortOrder: Number(e.target.value),
                      })
                    }
                    className={adminInputClass}
                  />
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <label className={adminLabelClass}>
                  Background Image URL (R2 Upload or URL)
                </label>
                <input
                  type="url"
                  value={draft.backgroundImageUrl}
                  onChange={(e) =>
                    updateDraft(draft.id, {
                      backgroundImageUrl: e.target.value,
                    })
                  }
                  className={adminInputClass}
                />
                <R2ImageUploader
                  folder="stats"
                  value={draft.backgroundImageUrl}
                  onUploaded={(url) =>
                    updateDraft(draft.id, { backgroundImageUrl: url })
                  }
                  label="Upload stat background"
                />
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  disabled={savingId === draft.id}
                  onClick={() => void handleSave(draft)}
                  className={adminPrimaryBtnClass}
                >
                  {savingId === draft.id ? "Saving..." : "Save Stat"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
