"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api";
import type {
  Announcement,
  AnnouncementAudience,
  AnnouncementSeverity,
} from "@/lib/types";
import {
  ErrorBanner,
  LoadingState,
  StatusBadge,
  SuccessBanner,
  adminInputClass,
  adminLabelClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
} from "./AdminUi";
import {
  SEVERITY_BADGES,
  formatDateTime,
  fromDatetimeLocalValue,
  getErrorMessage,
  toDatetimeLocalValue,
} from "./admin-utils";

interface AnnouncementFormState {
  title: string;
  body: string;
  severity: AnnouncementSeverity;
  targetAudience: AnnouncementAudience;
  isPinned: boolean;
  publishedAt: string;
  expiresAt: string;
}

const EMPTY_FORM: AnnouncementFormState = {
  title: "",
  body: "",
  severity: "INFO",
  targetAudience: "ALL",
  isPinned: false,
  publishedAt: "",
  expiresAt: "",
};

export function CmsAnnouncementsTab() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AnnouncementFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Announcement[]>(
        "/api/v1/admin/announcements",
        { method: "GET" },
      );
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load announcements."));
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

  const startEdit = (item: Announcement) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      body: item.body,
      severity: item.severity,
      targetAudience: item.targetAudience,
      isPinned: item.isPinned,
      publishedAt: toDatetimeLocalValue(item.publishedAt),
      expiresAt: toDatetimeLocalValue(item.expiresAt),
    });
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    const payload = {
      title: form.title.trim(),
      body: form.body.trim(),
      severity: form.severity,
      targetAudience: form.targetAudience,
      isPinned: form.isPinned,
      publishedAt: fromDatetimeLocalValue(form.publishedAt),
      expiresAt: fromDatetimeLocalValue(form.expiresAt),
    };

    try {
      if (editingId) {
        await apiFetch(`/api/v1/admin/announcements/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setSuccess("Announcement updated.");
      } else {
        await apiFetch("/api/v1/admin/announcements", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("Announcement created.");
      }
      resetForm();
      await loadItems();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save announcement."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this announcement?")) return;
    setError(null);
    setSuccess(null);
    try {
      await apiFetch(`/api/v1/admin/announcements/${id}`, {
        method: "DELETE",
      });
      if (editingId === id) resetForm();
      setSuccess("Announcement deleted.");
      await loadItems();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete announcement."));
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
            {editingId ? "Edit Announcement" : "Publish Announcement"}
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

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label htmlFor="ann-title" className={adminLabelClass}>
              Title
            </label>
            <input
              id="ann-title"
              type="text"
              maxLength={140}
              required
              placeholder="e.g. Squad lock deadline extended"
              value={form.title}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, title: e.target.value }))
              }
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="ann-severity" className={adminLabelClass}>
              Severity
            </label>
            <select
              id="ann-severity"
              value={form.severity}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  severity: e.target.value as AnnouncementSeverity,
                }))
              }
              className={adminInputClass}
            >
              <option value="INFO">Info</option>
              <option value="WARNING">Warning</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>

          <div>
            <label htmlFor="ann-audience" className={adminLabelClass}>
              Target Audience
            </label>
            <select
              id="ann-audience"
              value={form.targetAudience}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  targetAudience: e.target.value as AnnouncementAudience,
                }))
              }
              className={adminInputClass}
            >
              <option value="ALL">All</option>
              <option value="CAPTAINS">Captains</option>
              <option value="PUBLIC">Public</option>
            </select>
          </div>

          <div>
            <label htmlFor="ann-published" className={adminLabelClass}>
              Publish At (Leave blank for draft)
            </label>
            <input
              id="ann-published"
              type="datetime-local"
              value={form.publishedAt}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, publishedAt: e.target.value }))
              }
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="ann-expires" className={adminLabelClass}>
              Expires At (Optional)
            </label>
            <input
              id="ann-expires"
              type="datetime-local"
              value={form.expiresAt}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, expiresAt: e.target.value }))
              }
              className={adminInputClass}
            />
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="ann-body" className={adminLabelClass}>
            Body
          </label>
          <textarea
            id="ann-body"
            rows={4}
            required
            value={form.body}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, body: e.target.value }))
            }
            className={adminInputClass}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-text">
            <input
              type="checkbox"
              checked={form.isPinned}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, isPinned: e.target.checked }))
              }
              className="size-4 accent-azure"
            />
            Pin to top
          </label>
          <button
            type="submit"
            disabled={saving}
            className={adminPrimaryBtnClass}
          >
            {saving
              ? "Saving..."
              : editingId
                ? "Update Announcement"
                : "Create Announcement"}
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-azure/15 bg-white shadow-xs">
        <div className="border-b border-azure/15 px-5 py-3">
          <h3 className="font-display text-xl font-extrabold tracking-wide text-text uppercase">
            Announcements ({items.length})
          </h3>
        </div>
        {loading ? (
          <LoadingState label="Loading announcements..." />
        ) : items.length === 0 ? (
          <p className="p-6 text-sm text-slate">No announcements yet.</p>
        ) : (
          <div className="divide-y divide-azure/10">
            {items.map((item) => {
              const sevBadge = SEVERITY_BADGES[item.severity];
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-start justify-between gap-4 p-4 hover:bg-pale/25"
                >
                  <div className="max-w-3xl space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge
                        label={sevBadge?.label ?? item.severity}
                        className={
                          sevBadge?.className ??
                          "border-slate/30 bg-white text-slate"
                        }
                      />
                      <span className="rounded bg-pale px-2 py-0.5 text-xs font-semibold text-ocean">
                        {item.targetAudience}
                      </span>
                      {item.isPinned && (
                        <span className="rounded bg-night px-2 py-0.5 text-xs font-semibold text-ice">
                          Pinned
                        </span>
                      )}
                      {!item.publishedAt && (
                        <span className="rounded bg-slate/10 px-2 py-0.5 text-xs font-semibold text-slate">
                          Draft
                        </span>
                      )}
                    </div>
                    <h4 className="text-base font-bold text-text">
                      {item.title}
                    </h4>
                    <p className="text-sm whitespace-pre-wrap text-slate">
                      {item.body}
                    </p>
                    <p className="text-xs text-slate">
                      Published: {formatDateTime(item.publishedAt)} · Expires:{" "}
                      {formatDateTime(item.expiresAt)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="rounded-md border border-azure/25 px-2.5 py-1 text-xs font-semibold text-azure hover:bg-pale"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id)}
                      className="rounded-md border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
