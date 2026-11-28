"use client";

import { useEffect, useState } from "react";
import { apiFetch, uploadToPresignedUrl } from "@/lib/api";
import type {
  PaymentMethod,
  PaymentSlip,
  PresignedUploadResponse,
} from "@/lib/types";
import {
  PAYMENT_METHOD_OPTIONS,
  formatBytes,
  formatLkr,
  mapPortalApiError,
  resolveSlipMimeType,
  validateSlipFile,
} from "./portalUtils";

interface PresignSlipResponse extends Partial<PresignedUploadResponse> {
  key?: string;
  stagingKey?: string;
}

function getDefaultPaidAtInput(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 16);
}

export interface PaymentSlipUploadFormProps {
  teamId: string;
  defaultAmountLkr: number;
  submitLabel?: string;
  onUploaded: (slip: PaymentSlip) => void;
}

export function PaymentSlipUploadForm({
  teamId,
  defaultAmountLkr,
  submitLabel = "Upload Payment Slip",
  onUploaded,
}: PaymentSlipUploadFormProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [bankName, setBankName] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("BANK_TRANSFER");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [paidAmountLkr, setPaidAmountLkr] = useState<string>(
    defaultAmountLkr > 0 ? String(defaultAmountLkr) : "",
  );
  const [paidAt, setPaidAt] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setPaidAt(getDefaultPaidAtInput());
  }, []);

  useEffect(() => {
    if (defaultAmountLkr > 0 && !paidAmountLkr) {
      setPaidAmountLkr(String(defaultAmountLkr));
    }
  }, [defaultAmountLkr, paidAmountLkr]);

  useEffect(() => {
    if (!file || !resolveSlipMimeType(file).startsWith("image/")) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function handleFileChange(nextFile: File | null) {
    setErrorMsg(null);
    if (!nextFile) {
      setFile(null);
      return;
    }
    const fileError = validateSlipFile(nextFile);
    if (fileError) {
      setErrorMsg(fileError);
      setFile(null);
      return;
    }
    setFile(nextFile);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!file) {
      setErrorMsg("Please select a payment slip image or PDF (max 5 MB).");
      return;
    }
    const fileError = validateSlipFile(file);
    if (fileError) {
      setErrorMsg(fileError);
      return;
    }

    if (!bankName.trim() || !referenceNumber.trim()) {
      setErrorMsg("Bank name and transaction reference number are required.");
      return;
    }

    const amount = Number(paidAmountLkr);
    if (!Number.isFinite(amount) || amount <= 0) {
      setErrorMsg("Paid amount must be greater than 0 LKR.");
      return;
    }

    const paidAtDate = new Date(paidAt);
    if (!paidAt || Number.isNaN(paidAtDate.getTime())) {
      setErrorMsg("Please enter a valid payment date and time.");
      return;
    }

    const contentType = resolveSlipMimeType(file);
    setUploading(true);
    try {
      setUploadStage("Requesting secure upload link...");
      const presign = await apiFetch<PresignSlipResponse>(
        `/api/v1/teams/${teamId}/payment-slips/presign`,
        {
          method: "POST",
          body: JSON.stringify({
            contentType,
            contentLength: file.size,
          }),
        },
      );

      const uploadUrl = presign.uploadUrl;
      const stagingKey = presign.stagingKey ?? presign.fileKey ?? presign.key;
      if (!uploadUrl || !stagingKey) {
        throw new Error("Server returned an incomplete presign upload payload.");
      }

      setUploadStage("Uploading payment slip...");
      await uploadToPresignedUrl(uploadUrl, file);

      setUploadStage("Recording payment details...");
      const slip = await apiFetch<PaymentSlip>(
        `/api/v1/teams/${teamId}/payment-slips`,
        {
          method: "POST",
          body: JSON.stringify({
            stagingKey,
            bankName: bankName.trim(),
            paymentMethod,
            referenceNumber: referenceNumber.trim(),
            paidAmountLkr: Math.round(amount),
            paidAt: paidAtDate.toISOString(),
          }),
        },
      );

      setFile(null);
      setReferenceNumber("");
      onUploaded(slip);
    } catch (error) {
      const mapped = mapPortalApiError(
        error,
        "Failed to upload payment slip. Please try again.",
      );
      setErrorMsg(mapped.message);
    } finally {
      setUploading(false);
      setUploadStage(null);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-azure/25 bg-white px-3.5 py-2.5 text-sm text-night placeholder:text-slate/60 focus:border-azure focus:outline-none";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-night">
          Bank / Transfer Slip (JPEG, PNG, WebP, or PDF — max 5 MB) *
        </label>
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-azure/30 bg-pale/45 px-5 py-6 text-center transition hover:border-azure hover:bg-pale/75">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
            className="sr-only"
          />
          {file ? (
            <div className="space-y-1">
              <p className="text-sm font-bold text-night">{file.name}</p>
              <p className="text-xs text-slate">
                {formatBytes(file.size)} · {resolveSlipMimeType(file)}
              </p>
              <span className="mt-1 inline-block text-xs font-semibold text-azure underline">
                Choose a different file
              </span>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="text-sm font-bold text-azure">
                Click to select payment slip
              </p>
              <p className="text-xs text-slate">
                Accepted formats: JPG, PNG, WebP, PDF up to 5 MB
              </p>
            </div>
          )}
        </label>

        {previewUrl && (
          <div className="mt-3 overflow-hidden rounded-xl border border-azure/15 bg-white p-2">
            <img
              src={previewUrl}
              alt="Selected payment slip preview"
              className="mx-auto max-h-56 rounded-lg object-contain"
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate">
            Bank Name *
          </label>
          <input
            type="text"
            required
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            placeholder="e.g. Bank of Ceylon / Commercial Bank"
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate">
            Payment Method *
          </label>
          <select
            value={paymentMethod}
            onChange={(e) =>
              setPaymentMethod(e.target.value as PaymentMethod)
            }
            className={inputClass}
          >
            {PAYMENT_METHOD_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate">
            Reference / Receipt Number *
          </label>
          <input
            type="text"
            required
            value={referenceNumber}
            onChange={(e) => setReferenceNumber(e.target.value)}
            placeholder="e.g. BOC-8849201"
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate">
            Amount Paid (LKR) *{" "}
            {defaultAmountLkr > 0 && (
              <span className="font-normal text-azure">
                (Expected: {formatLkr(defaultAmountLkr)})
              </span>
            )}
          </label>
          <input
            type="number"
            min={1}
            step={1}
            required
            value={paidAmountLkr}
            onChange={(e) => setPaidAmountLkr(e.target.value)}
            placeholder="25000"
            className={inputClass}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-slate">
            Payment Date &amp; Time *
          </label>
          <input
            type="datetime-local"
            required
            value={paidAt}
            onChange={(e) => setPaidAt(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {errorMsg}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {uploadStage ? (
          <p className="text-xs font-semibold text-azure">{uploadStage}</p>
        ) : (
          <p className="text-xs text-slate">
            Slips are stored privately and reviewed only by the organizing
            committee.
          </p>
        )}
        <button
          type="submit"
          disabled={uploading}
          className="inline-flex min-h-[44px] items-center rounded-lg bg-azure px-6 py-2.5 text-sm font-bold text-white transition hover:bg-ocean disabled:opacity-60"
        >
          {uploading ? "Uploading..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
