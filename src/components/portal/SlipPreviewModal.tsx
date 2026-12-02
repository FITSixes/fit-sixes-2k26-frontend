"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { PaymentSlip } from "@/lib/types";
import { PaymentSlipStatusBadge } from "./StatusBadge";
import {
  formatBytes,
  formatDateTime,
  formatLkr,
  mapPortalApiError,
} from "./portalUtils";

interface DownloadUrlResponse {
  downloadUrl?: string;
  url?: string;
  expiresInSeconds?: number;
}

export function SlipPreviewModal({
  slip,
  onClose,
}: {
  slip: PaymentSlip | null;
  onClose: () => void;
}) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [expiresIn, setExpiresIn] = useState<number>(60);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSignedUrl = useCallback(async (slipId: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<DownloadUrlResponse>(
        `/api/v1/payment-slips/${slipId}/download-url`,
        { method: "GET" },
      );
      const url = res.downloadUrl ?? res.url ?? null;
      if (!url) {
        throw new Error("Signed download URL was not returned by the server.");
      }
      setSignedUrl(url);
      setExpiresIn(res.expiresInSeconds ?? 60);
    } catch (err) {
      setError(
        mapPortalApiError(err, "Unable to generate signed preview link.")
          .message,
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!slip) {
      setSignedUrl(null);
      setError(null);
      return;
    }
    void loadSignedUrl(slip.id);
  }, [slip, loadSignedUrl]);

  useEffect(() => {
    if (!slip) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [slip, onClose]);

  if (!slip) return null;

  const isPdf = slip.fileMimeType === "application/pdf";
  const isImage = slip.fileMimeType.startsWith("image/");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Payment slip preview"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-night/70 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-azure/20 bg-white shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-azure/15 bg-pale/50 px-5 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-2xl font-black text-night uppercase">
              Payment Slip Preview
            </h2>
            <PaymentSlipStatusBadge status={slip.status} />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg border border-azure/25 bg-white px-3 py-1.5 text-sm font-semibold text-night hover:bg-pale"
          >
            Close
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 border-b border-azure/10 bg-white px-5 py-3 text-xs sm:grid-cols-4">
          <div>
            <span className="block text-slate">Bank</span>
            <strong className="text-night">{slip.bankName}</strong>
          </div>
          <div>
            <span className="block text-slate">Reference</span>
            <strong className="text-night">{slip.referenceNumber}</strong>
          </div>
          <div>
            <span className="block text-slate">Amount</span>
            <strong className="text-night">
              {formatLkr(slip.paidAmountLkr)}
            </strong>
          </div>
          <div>
            <span className="block text-slate">Paid At</span>
            <strong className="text-night">{formatDateTime(slip.paidAt)}</strong>
          </div>
        </div>

        {slip.reviewerNotes && (
          <div className="border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-xs text-amber-900">
            <strong>Reviewer note:</strong> {slip.reviewerNotes}
          </div>
        )}

        <div className="flex-1 overflow-auto bg-slate-50 p-4">
          {loading && (
            <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 text-sm text-slate">
              <div className="size-8 animate-spin rounded-full border-4 border-pale border-t-azure" />
              Loading secure preview...
            </div>
          )}

          {!loading && error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-center text-sm text-rose-800">
              <p className="font-semibold">{error}</p>
              <button
                type="button"
                onClick={() => loadSignedUrl(slip.id)}
                className="mt-3 rounded-lg bg-azure px-4 py-2 text-xs font-bold text-white hover:bg-ocean"
              >
                Retry
              </button>
            </div>
          )}

          {!loading && !error && signedUrl && (
            <div className="space-y-3">
              {isImage && (
                <img
                  src={signedUrl}
                  alt={`Payment slip ${slip.referenceNumber}`}
                  className="mx-auto max-h-[55vh] rounded-lg border border-azure/15 bg-white object-contain"
                />
              )}

              {isPdf && (
                <iframe
                  src={signedUrl}
                  title={`Payment slip PDF ${slip.referenceNumber}`}
                  className="h-[55vh] w-full rounded-lg border border-azure/15 bg-white"
                />
              )}

              {!isImage && !isPdf && (
                <div className="rounded-xl border border-azure/15 bg-white p-6 text-center text-sm text-slate">
                  Preview is not available for{" "}
                  <code>{slip.fileMimeType}</code>. Use the button below to
                  open or download the file.
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-azure/15 bg-white px-5 py-3 text-xs text-slate">
          <span>
            {slip.fileMimeType} · {formatBytes(slip.fileSizeBytes)} · Signed URL
            valid for ~{expiresIn}s
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadSignedUrl(slip.id)}
              disabled={loading}
              className="rounded-lg border border-azure/25 px-3 py-1.5 font-semibold text-azure hover:bg-pale disabled:opacity-50"
            >
              Refresh Link
            </button>
            {signedUrl && (
              <a
                href={signedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-azure px-3.5 py-1.5 font-bold text-white hover:bg-ocean"
              >
                Open in New Tab
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
