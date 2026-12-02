"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { apiFetch } from "@/lib/api";
import type { MediaItem } from "@/lib/types";
import {
  ErrorBanner,
  LoadingState,
  SuccessBanner,
  adminInputClass,
  adminLabelClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
} from "./AdminUi";
import {
  uploadAdminMediaToStaging,
  validateAdminImageFile,
} from "./R2ImageUploader";
import { getErrorMessage } from "./admin-utils";

interface MediaFormState {
  editionYear: number;
  altText: string;
  caption: string;
  category: string;
  galleryColumn: 1 | 2 | 3;
  galleryOrder: number;
  showInRing: boolean;
  ringOrder: string;
  isPublished: boolean;
}

const EMPTY_FORM: MediaFormState = {
  editionYear: 2026,
  altText: "",
  caption: "",
  category: "MATCH_ACTION",
  galleryColumn: 1,
  galleryOrder: 0,
  showInRing: false,
  ringOrder: "",
  isPublished: true,
};

export function CmsMediaTab() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<MediaFormState>(EMPTY_FORM);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<MediaItem[]>("/api/v1/admin/media", {
        method: "GET",
      });
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load media library."));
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
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const startEdit = (item: MediaItem) => {
    setEditingId(item.id ?? null);
    setSelectedFile(null);
    setForm({
      editionYear: item.editionYear ?? 2026,
      altText: item.altText || item.alt || "",
      caption: item.caption || "",
      category: item.category || "MATCH_ACTION",
      galleryColumn: item.galleryColumn ?? 1,
      galleryOrder: item.galleryOrder ?? item.displayOrder ?? 0,
      showInRing: Boolean(item.showInRing ?? item.isRingFeatured),
      ringOrder:
        item.ringOrder !== null && item.ringOrder !== undefined
          ? String(item.ringOrder)
          : "",
      isPublished: item.isPublished ?? true,
    });
    setError(null);
    setSuccess(null);
  };

  const handleFileSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const validationError = validateAdminImageFile(file, {
      allowSvg: false,
      maxBytes: 10 * 1024 * 1024,
    });
    if (validationError) {
      setError(validationError);
      event.target.value = "";
      setSelectedFile(null);
      return;
    }
    setError(null);
    setSelectedFile(file);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingId && !selectedFile) {
      setError("Please select an image file (max 10 MB) to upload.");
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const metadataPayload = {
        editionYear: Number(form.editionYear),
        altText: form.altText.trim(),
        caption: form.caption.trim() || null,
        category: form.category.trim() || null,
        galleryColumn: Number(form.galleryColumn) as 1 | 2 | 3,
        galleryOrder: Number(form.galleryOrder),
        showInRing: form.showInRing,
        ringOrder:
          form.showInRing && form.ringOrder.trim() !== ""
            ? Number(form.ringOrder)
            : null,
        isPublished: form.isPublished,
      };

      if (editingId) {
        await apiFetch(`/api/v1/admin/media/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(metadataPayload),
        });
        setSuccess("Media metadata updated.");
      } else if (selectedFile) {
        const { stagingKey } = await uploadAdminMediaToStaging(selectedFile);
        await apiFetch("/api/v1/admin/media", {
          method: "POST",
          body: JSON.stringify({
            stagingKey,
            ...metadataPayload,
          }),
        });
        setSuccess("Photo uploaded to R2 and added to gallery.");
      }

      resetForm();
      await loadItems();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save media item."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Remove this photo from gallery/PhotoRing?")) return;
    setError(null);
    setSuccess(null);
    try {
      await apiFetch(`/api/v1/admin/media/${id}`, { method: "DELETE" });
      if (editingId === id) resetForm();
      setSuccess("Media item deleted.");
      await loadItems();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete media item."));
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
            {editingId
              ? "Edit Media Placement & Metadata"
              : "Upload Gallery / PhotoRing Image"}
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

        {!editingId && (
          <div className="mt-4 rounded-xl border border-dashed border-azure/35 bg-pale/40 p-4">
            <label htmlFor="media-file-input" className={adminLabelClass}>
              Select Image File (JPG, PNG, WebP · max 10 MB)
            </label>
            <input
              ref={fileInputRef}
              id="media-file-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileSelected}
              className="mt-1 block w-full text-sm text-text file:mr-3 file:rounded-lg file:border-0 file:bg-azure file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-ocean"
            />
            {selectedFile && (
              <p className="mt-2 text-xs font-medium text-azure">
                Selected: {selectedFile.name} (
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
              </p>
            )}
          </div>
        )}

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="media-alt" className={adminLabelClass}>
              Alt Text
            </label>
            <input
              id="media-alt"
              type="text"
              required
              placeholder="Players celebrating after match"
              value={form.altText}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, altText: e.target.value }))
              }
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="media-caption" className={adminLabelClass}>
              Caption (Optional)
            </label>
            <input
              id="media-caption"
              type="text"
              value={form.caption}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, caption: e.target.value }))
              }
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="media-year" className={adminLabelClass}>
              Edition Year
            </label>
            <input
              id="media-year"
              type="number"
              required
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
            <label htmlFor="media-column" className={adminLabelClass}>
              Gallery Column (1–3)
            </label>
            <select
              id="media-column"
              value={form.galleryColumn}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  galleryColumn: Number(e.target.value) as 1 | 2 | 3,
                }))
              }
              className={adminInputClass}
            >
              <option value={1}>Column 1</option>
              <option value={2}>Column 2</option>
              <option value={3}>Column 3</option>
            </select>
          </div>

          <div>
            <label htmlFor="media-order" className={adminLabelClass}>
              Gallery Order
            </label>
            <input
              id="media-order"
              type="number"
              value={form.galleryOrder}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  galleryOrder: Number(e.target.value),
                }))
              }
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="media-ring-order" className={adminLabelClass}>
              PhotoRing Order (Optional)
            </label>
            <input
              id="media-ring-order"
              type="number"
              disabled={!form.showInRing}
              placeholder={form.showInRing ? "0" : "Enable PhotoRing below"}
              value={form.ringOrder}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, ringOrder: e.target.value }))
              }
              className={adminInputClass}
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-5">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-text">
              <input
                type="checkbox"
                checked={form.showInRing}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, showInRing: e.target.checked }))
                }
                className="size-4 accent-azure"
              />
              Feature in 3D PhotoRing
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
              ? editingId
                ? "Updating..."
                : "Uploading & Saving..."
              : editingId
                ? "Update Media"
                : "Upload & Add Media"}
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-azure/15 bg-white shadow-xs">
        <div className="border-b border-azure/15 px-5 py-3">
          <h3 className="font-display text-xl font-extrabold tracking-wide text-text uppercase">
            Gallery & PhotoRing Assets ({items.length})
          </h3>
        </div>
        {loading ? (
          <LoadingState label="Loading media assets..." />
        ) : items.length === 0 ? (
          <p className="p-6 text-sm text-slate">No media items uploaded yet.</p>
        ) : (
          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const src = item.imageUrl || item.url || item.src;
              const alt = item.altText || item.alt;
              const inRing = Boolean(item.showInRing ?? item.isRingFeatured);
              return (
                <div
                  key={item.id ?? src}
                  className="flex flex-col overflow-hidden rounded-xl border border-azure/15 bg-pale/25"
                >
                  <div className="relative h-44 bg-deep/10">
                    {src ? (
                      <img
                        src={src}
                        alt={alt}
                        className="size-full object-cover"
                      />
                    ) : null}
                    <div className="absolute top-2 left-2 flex flex-wrap gap-1.5">
                      <span className="rounded bg-night/85 px-2 py-0.5 text-[11px] font-semibold text-white">
                        Col {item.galleryColumn ?? 1} · #{item.galleryOrder ?? 0}
                      </span>
                      {inRing && (
                        <span className="rounded bg-azure px-2 py-0.5 text-[11px] font-semibold text-white">
                          Ring{" "}
                          {item.ringOrder !== null &&
                          item.ringOrder !== undefined
                            ? `#${item.ringOrder}`
                            : ""}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-3">
                    <div>
                      <p className="text-sm font-semibold text-text">{alt}</p>
                      {item.caption && (
                        <p className="mt-0.5 text-xs text-slate">
                          {item.caption}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-slate">
                        {item.editionYear ?? "—"} ·{" "}
                        {item.isPublished === false ? "Hidden" : "Published"}
                      </p>
                    </div>
                    <div className="mt-3 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="rounded-md border border-azure/25 bg-white px-2.5 py-1 text-xs font-semibold text-azure hover:bg-pale"
                      >
                        Edit
                      </button>
                      {item.id && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id!)}
                          className="rounded-md border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Delete
                        </button>
                      )}
                    </div>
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
