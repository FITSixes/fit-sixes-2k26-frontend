"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api";
import type { PartnerItem, PartnerTier } from "@/lib/types";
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
import { getErrorMessage } from "./admin-utils";

const PARTNER_TIERS: PartnerTier[] = [
  "PLATINUM",
  "GOLD",
  "SILVER",
  "BRONZE",
  "MEDIA",
  "OTHER",
];

interface PartnerFormState {
  editionYear: number;
  name: string;
  tier: PartnerTier;
  logoUrl: string;
  websiteUrl: string;
  darkBackground: boolean;
  sortOrder: number;
  isPublished: boolean;
}

const EMPTY_FORM: PartnerFormState = {
  editionYear: 2026,
  name: "",
  tier: "GOLD",
  logoUrl: "",
  websiteUrl: "",
  darkBackground: false,
  sortOrder: 0,
  isPublished: true,
};

export function CmsPartnersTab() {
  const [items, setItems] = useState<PartnerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PartnerFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<PartnerItem[]>("/api/v1/admin/partners", {
        method: "GET",
      });
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load partners."));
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

  const startEdit = (item: PartnerItem) => {
    setEditingId(item.id ?? null);
    setForm({
      editionYear: item.editionYear ?? 2026,
      name: item.name,
      tier: item.tier || "OTHER",
      logoUrl: item.logoUrl || item.logo || "",
      websiteUrl: item.websiteUrl || "",
      darkBackground: Boolean(
        item.darkBackground ?? item.isDarkBg ?? item.dark,
      ),
      sortOrder: item.sortOrder ?? item.displayOrder ?? 0,
      isPublished: item.isPublished ?? true,
    });
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.logoUrl.trim()) {
      setError("Please upload a partner logo or enter a logo URL.");
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    const payload = {
      editionYear: Number(form.editionYear),
      name: form.name.trim(),
      tier: form.tier,
      logoUrl: form.logoUrl.trim(),
      websiteUrl: form.websiteUrl.trim() || null,
      darkBackground: form.darkBackground,
      sortOrder: Number(form.sortOrder),
      isPublished: form.isPublished,
    };

    try {
      if (editingId) {
        await apiFetch(`/api/v1/admin/partners/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setSuccess("Partner updated.");
      } else {
        await apiFetch("/api/v1/admin/partners", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("Partner added.");
      }
      resetForm();
      await loadItems();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save partner."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this partner?")) return;
    setError(null);
    setSuccess(null);
    try {
      await apiFetch(`/api/v1/admin/partners/${id}`, { method: "DELETE" });
      if (editingId === id) resetForm();
      setSuccess("Partner deleted.");
      await loadItems();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete partner."));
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
            {editingId ? "Edit Partner" : "Add Partner"}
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
            <label htmlFor="partner-name" className={adminLabelClass}>
              Partner Name
            </label>
            <input
              id="partner-name"
              type="text"
              maxLength={120}
              required
              value={form.name}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, name: e.target.value }))
              }
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="partner-tier" className={adminLabelClass}>
              Tier
            </label>
            <select
              id="partner-tier"
              value={form.tier}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, tier: e.target.value }))
              }
              className={adminInputClass}
            >
              {PARTNER_TIERS.map((tier) => (
                <option key={tier} value={tier}>
                  {tier}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="partner-year" className={adminLabelClass}>
              Edition Year
            </label>
            <input
              id="partner-year"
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
            <label htmlFor="partner-url" className={adminLabelClass}>
              Website URL (Optional)
            </label>
            <input
              id="partner-url"
              type="url"
              placeholder="https://example.com"
              value={form.websiteUrl}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, websiteUrl: e.target.value }))
              }
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="partner-order" className={adminLabelClass}>
              Sort Order
            </label>
            <input
              id="partner-order"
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
        </div>

        <div className="mt-4 space-y-2">
          <label htmlFor="partner-logo-url" className={adminLabelClass}>
            Partner Logo (R2 Upload or URL)
          </label>
          <input
            id="partner-logo-url"
            type="url"
            required
            placeholder="https://..."
            value={form.logoUrl}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, logoUrl: e.target.value }))
            }
            className={adminInputClass}
          />
          <R2ImageUploader
            folder="partners"
            allowSvg
            value={form.logoUrl}
            onUploaded={(url) => setForm((prev) => ({ ...prev, logoUrl: url }))}
            label="Upload partner logo"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-5">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-text">
              <input
                type="checkbox"
                checked={form.darkBackground}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    darkBackground: e.target.checked,
                  }))
                }
                className="size-4 accent-azure"
              />
              Dark spotlight tile background
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-text">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    isPublished: e.target.checked,
                  }))
                }
                className="size-4 accent-azure"
              />
              Published
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className={adminPrimaryBtnClass}
          >
            {saving
              ? "Saving..."
              : editingId
                ? "Update Partner"
                : "Create Partner"}
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-azure/15 bg-white shadow-xs">
        <div className="border-b border-azure/15 px-5 py-3">
          <h3 className="font-display text-xl font-extrabold tracking-wide text-text uppercase">
            Partners ({items.length})
          </h3>
        </div>
        {loading ? (
          <LoadingState label="Loading partners..." />
        ) : items.length === 0 ? (
          <p className="p-6 text-sm text-slate">No partners configured yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-pale/60 text-xs font-semibold text-slate uppercase">
                <tr>
                  <th className="px-4 py-3">Logo</th>
                  <th className="px-4 py-3">Partner</th>
                  <th className="px-4 py-3">Tier / Year</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-azure/10">
                {items.map((item) => {
                  const logo = item.logoUrl || item.logo;
                  const dark = Boolean(
                    item.darkBackground ?? item.isDarkBg ?? item.dark,
                  );
                  return (
                    <tr
                      key={item.id ?? `${item.name}-${item.editionYear}`}
                      className="hover:bg-pale/30"
                    >
                      <td className="px-4 py-3">
                        <div
                          className={`flex h-12 w-20 items-center justify-center rounded border border-azure/15 p-1.5 ${
                            dark ? "bg-night" : "bg-white"
                          }`}
                        >
                          {logo ? (
                            <img
                              src={logo}
                              alt={item.name}
                              className="max-h-full max-w-full object-contain"
                            />
                          ) : (
                            <span className="text-xs text-slate">No logo</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-text">{item.name}</p>
                        {item.websiteUrl && (
                          <a
                            href={item.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-azure underline"
                          >
                            {item.websiteUrl}
                          </a>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate">
                        <p className="font-semibold text-text">{item.tier}</p>
                        <p>{item.editionYear ?? "—"}</p>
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
