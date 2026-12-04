"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api";
import type { WinnerItem } from "@/lib/types";
import {
  ErrorBanner,
  LoadingState,
  SuccessBanner,
  adminInputClass,
  adminLabelClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
} from "./AdminUi";
import { R2ImageUploader } from "./R2ImageUploader";
import {
  WINNER_DIVISION_OPTIONS,
  formatDivisionLabel,
  getErrorMessage,
  toWinnerDivision,
  type WinnerDivision,
} from "./admin-utils";

interface WinnerFormState {
  editionYear: number;
  division: WinnerDivision;
  title: string;
  teamName: string;
  runnerUpTeamName: string;
  imageUrl: string;
  sortOrder: number;
  isPublished: boolean;
}

const EMPTY_FORM: WinnerFormState = {
  editionYear: 2025,
  division: "MENS",
  title: "",
  teamName: "",
  runnerUpTeamName: "",
  imageUrl: "",
  sortOrder: 0,
  isPublished: true,
};

export function CmsWinnersTab() {
  const [items, setItems] = useState<WinnerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<WinnerFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<WinnerItem[]>("/api/v1/admin/winners", {
        method: "GET",
      });
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load winners."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const startEdit = (item: WinnerItem) => {
    setEditingId(item.id ?? null);
    setForm({
      editionYear: item.editionYear,
      division: toWinnerDivision(item.division),
      title: item.title,
      teamName: item.teamName || item.team || "",
      runnerUpTeamName: item.runnerUpTeamName || "",
      imageUrl: item.imageUrl || item.img || "",
      sortOrder: item.sortOrder ?? item.displayOrder ?? 0,
      isPublished: item.isPublished ?? true,
    });
    setSuccess(null);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.imageUrl.trim()) {
      setError("Please upload a winner photo or enter an image URL.");
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    const payload = {
      editionYear: Number(form.editionYear),
      division: form.division,
      title: form.title.trim(),
      teamName: form.teamName.trim(),
      runnerUpTeamName: form.runnerUpTeamName.trim() || null,
      imageUrl: form.imageUrl.trim(),
      sortOrder: Number(form.sortOrder),
      isPublished: form.isPublished,
    };

    try {
      if (editingId) {
        await apiFetch(`/api/v1/admin/winners/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setSuccess("Winner record updated.");
      } else {
        await apiFetch("/api/v1/admin/winners", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("Winner record created.");
      }
      resetForm();
      await loadItems();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save winner record."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this winner entry?")) return;
    setError(null);
    setSuccess(null);
    try {
      await apiFetch(`/api/v1/admin/winners/${id}`, { method: "DELETE" });
      if (editingId === id) resetForm();
      setSuccess("Winner entry deleted.");
      await loadItems();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete winner entry."));
    }
  };

  return (
    <div className="space-y-6">
      <ErrorBanner message={error} onDismiss={() => setError(null)} />
      <SuccessBanner message={success} onDismiss={() => setSuccess(null)} />

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-azure/15 bg-white p-5 shadow-xs"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-extrabold tracking-wide text-text uppercase">
            {editingId ? "Edit Winner" : "Add Winner"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className={adminSecondaryBtnClass}
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="winner-year" className={adminLabelClass}>
              Edition Year
            </label>
            <input
              id="winner-year"
              type="number"
              required
              min={2018}
              max={2100}
              value={form.editionYear}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  editionYear: Number(e.target.value),
                }))
              }
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="winner-division" className={adminLabelClass}>
              Division
            </label>
            <select
              id="winner-division"
              value={form.division}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  division: e.target.value as WinnerDivision,
                }))
              }
              className={adminInputClass}
            >
              {WINNER_DIVISION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="winner-order" className={adminLabelClass}>
              Sort Order
            </label>
            <input
              id="winner-order"
              type="number"
              min={0}
              max={32767}
              value={form.sortOrder}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  sortOrder: Number(e.target.value),
                }))
              }
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="winner-title" className={adminLabelClass}>
              Display Title
            </label>
            <input
              id="winner-title"
              type="text"
              maxLength={100}
              required
              placeholder="e.g. 2024 men's champions"
              value={form.title}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, title: e.target.value }))
              }
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="winner-team" className={adminLabelClass}>
              Winning Team Name
            </label>
            <input
              id="winner-team"
              type="text"
              maxLength={120}
              required
              placeholder="e.g. Revocare Solutions"
              value={form.teamName}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, teamName: e.target.value }))
              }
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="winner-runnerup" className={adminLabelClass}>
              Runner-Up Team (Optional)
            </label>
            <input
              id="winner-runnerup"
              type="text"
              maxLength={120}
              value={form.runnerUpTeamName}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  runnerUpTeamName: e.target.value,
                }))
              }
              className={adminInputClass}
            />
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <label htmlFor="winner-image-url" className={adminLabelClass}>
            Winner Image (R2 Upload or URL)
          </label>
          <input
            id="winner-image-url"
            type="url"
            required
            placeholder="https://..."
            value={form.imageUrl}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, imageUrl: e.target.value }))
            }
            className={adminInputClass}
          />
          <R2ImageUploader
            folder="winners"
            value={form.imageUrl}
            onUploaded={(url) => setForm((prev) => ({ ...prev, imageUrl: url }))}
            label="Upload winner photo"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-text">
            <input
              type="checkbox"
              checked={form.isPublished}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, isPublished: e.target.checked }))
              }
              className="size-4 accent-azure"
            />
            Published on landing carousel
          </label>
          <button
            type="submit"
            disabled={saving}
            className={adminPrimaryBtnClass}
          >
            {saving
              ? "Saving..."
              : editingId
                ? "Update Winner"
                : "Create Winner"}
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-azure/15 bg-white shadow-xs">
        <div className="border-b border-azure/15 px-5 py-3">
          <h3 className="font-display text-xl font-extrabold tracking-wide text-text uppercase">
            Winners Archive ({items.length})
          </h3>
        </div>
        {loading ? (
          <LoadingState label="Loading winners..." />
        ) : items.length === 0 ? (
          <p className="p-6 text-sm text-slate">No winners configured yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-pale/60 text-xs font-semibold text-slate uppercase">
                <tr>
                  <th className="px-4 py-3">Photo</th>
                  <th className="px-4 py-3">Year / Division</th>
                  <th className="px-4 py-3">Title & Team</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-azure/10">
                {items.map((item) => {
                  const img = item.imageUrl || item.img;
                  const team = item.teamName || item.team;
                  return (
                    <tr
                      key={item.id ?? `${item.editionYear}-${item.title}`}
                      className="hover:bg-pale/30"
                    >
                      <td className="px-4 py-3">
                        {img ? (
                          <img
                            src={img}
                            alt={item.title}
                            className="h-12 w-18 rounded border border-azure/15 object-cover"
                          />
                        ) : (
                          <span className="text-xs text-slate">No image</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-text">
                          {item.editionYear}
                        </p>
                        <p className="text-xs text-slate">
                          {formatDivisionLabel(item.division)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-text">{team}</p>
                        <p className="text-xs text-slate">{item.title}</p>
                        {item.runnerUpTeamName && (
                          <p className="text-xs text-slate">
                            Runner-up: {item.runnerUpTeamName}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate">
                        {item.sortOrder ?? item.displayOrder ?? 0}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {item.isPublished === false ? (
                          <span className="rounded-full bg-slate/10 px-2.5 py-0.5 font-semibold text-slate">
                            Hidden
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800">
                            Published
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="rounded-md border border-azure/25 px-2.5 py-1 text-xs font-semibold text-azure hover:bg-pale"
                          >
                            Edit
                          </button>
                          {item.id && (
                            <button
                              type="button"
                              onClick={() => void handleDelete(item.id!)}
                              className="rounded-md border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
