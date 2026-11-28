"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { apiFetch, uploadToPresignedUrl } from "@/lib/api";
import { formatFileSize, getErrorMessage } from "./admin-utils";

export type AdminUploadFolder = "winners" | "partners" | "stats";

interface PresignPayload {
  uploadUrl: string;
  stagingKey?: string;
  fileKey?: string;
  key?: string;
}

interface FinalizePayload {
  url?: string;
  imageUrl?: string;
  logoUrl?: string;
  publicUrl?: string;
  fileUrl?: string;
}

const MAX_CMS_IMAGE_BYTES = 10 * 1024 * 1024;
const BASE_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

function extractStagingKey(res: PresignPayload): string {
  const key = res.stagingKey || res.fileKey || res.key;
  if (!key) {
    throw new Error("Presign response did not include a stagingKey.");
  }
  return key;
}

function extractFinalUrl(res: FinalizePayload): string {
  const url =
    res.url || res.imageUrl || res.logoUrl || res.publicUrl || res.fileUrl;
  if (!url) {
    throw new Error("Finalize response did not include a public image URL.");
  }
  return url;
}

export function validateAdminImageFile(
  file: File,
  options?: { allowSvg?: boolean; maxBytes?: number },
): string | null {
  const maxBytes = options?.maxBytes ?? MAX_CMS_IMAGE_BYTES;
  const allowed = options?.allowSvg
    ? [...BASE_IMAGE_TYPES, "image/svg+xml"]
    : BASE_IMAGE_TYPES;

  if (!allowed.includes(file.type)) {
    return options?.allowSvg
      ? "Unsupported file type. Use JPEG, PNG, WebP, or SVG."
      : "Unsupported file type. Use JPEG, PNG, or WebP.";
  }

  if (file.size <= 0 || file.size > maxBytes) {
    return `File size (${formatFileSize(file.size)}) must be between 1 B and ${formatFileSize(maxBytes)}.`;
  }

  return null;
}

export async function uploadAdminImageToFolder(
  file: File,
  folder: AdminUploadFolder,
): Promise<string> {
  const presigned = await apiFetch<PresignPayload>(
    "/api/v1/admin/uploads/presign",
    {
      method: "POST",
      body: JSON.stringify({
        contentType: file.type,
        contentLength: file.size,
        folder,
      }),
    },
  );

  const stagingKey = extractStagingKey(presigned);
  await uploadToPresignedUrl(presigned.uploadUrl, file);

  const finalized = await apiFetch<FinalizePayload>(
    "/api/v1/admin/uploads/finalize",
    {
      method: "POST",
      body: JSON.stringify({
        stagingKey,
        folder,
      }),
    },
  );

  return extractFinalUrl(finalized);
}

export async function uploadAdminMediaToStaging(
  file: File,
): Promise<{ stagingKey: string }> {
  const presigned = await apiFetch<PresignPayload>(
    "/api/v1/admin/media/presign",
    {
      method: "POST",
      body: JSON.stringify({
        contentType: file.type,
        contentLength: file.size,
      }),
    },
  );

  const stagingKey = extractStagingKey(presigned);
  await uploadToPresignedUrl(presigned.uploadUrl, file);
  return { stagingKey };
}

export function R2ImageUploader({
  folder,
  value,
  onUploaded,
  allowSvg = false,
  label = "Upload image to R2",
}: {
  folder: AdminUploadFolder;
  value: string;
  onUploaded: (url: string) => void;
  allowSvg?: boolean;
  label?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validationError = validateAdminImageFile(file, { allowSvg });
    if (validationError) {
      setError(validationError);
      event.target.value = "";
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const publicUrl = await uploadAdminImageToFolder(file, folder);
      onUploaded(publicUrl);
    } catch (err) {
      setError(getErrorMessage(err, "Image upload failed."));
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={
            allowSvg
              ? "image/jpeg,image/png,image/webp,image/svg+xml"
              : "image/jpeg,image/png,image/webp"
          }
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="rounded-lg border border-azure/30 bg-pale px-3 py-1.5 text-xs font-semibold text-azure transition hover:bg-air/50 disabled:opacity-50"
        >
          {uploading ? "Uploading to R2..." : label}
        </button>
        <span className="text-xs text-slate">
          Max 10 MB ({allowSvg ? "JPG, PNG, WebP, SVG" : "JPG, PNG, WebP"})
        </span>
      </div>
      {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
      {value && (
        <div className="flex items-center gap-3 rounded-lg border border-azure/15 bg-pale/40 p-2">
          <img
            src={value}
            alt="Uploaded preview"
            className="h-12 w-16 rounded border border-azure/15 bg-white object-contain"
          />
          <span className="truncate text-xs text-slate">{value}</span>
        </div>
      )}
    </div>
  );
}
