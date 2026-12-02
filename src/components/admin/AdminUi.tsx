"use client";

import { useEffect, type ReactNode } from "react";
import type { ApiPagination } from "@/lib/types";

export function StatusBadge({
  label,
  className,
}: {
  label: string;
  className: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide whitespace-nowrap ${className}`}
    >
      {label}
    </span>
  );
}

export function ErrorBanner({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss?: () => void;
}) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900"
    >
      <div>
        <strong className="font-semibold">Error: </strong>
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs font-semibold text-rose-700 underline hover:text-rose-950"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}

export function SuccessBanner({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss?: () => void;
}) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="flex items-start justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
    >
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs font-semibold text-emerald-700 underline hover:text-emerald-950"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center rounded-2xl border border-azure/15 bg-white p-10 text-sm font-medium text-slate shadow-xs">
      <span className="mr-3 inline-block size-4 animate-spin rounded-full border-2 border-azure border-t-transparent" />
      {label}
    </div>
  );
}

export function PaginationBar({
  pagination,
  onPageChange,
  disabled,
}: {
  pagination: ApiPagination | null;
  onPageChange: (nextPage: number) => void;
  disabled?: boolean;
}) {
  if (!pagination || pagination.totalPages <= 1) return null;

  const { page, totalPages, total, limit } = pagination;
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(total, page * limit);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-azure/15 px-4 py-3 text-sm text-slate">
      <p>
        Showing <strong className="text-text">{start}</strong>–
        <strong className="text-text">{end}</strong> of{" "}
        <strong className="text-text">{total}</strong>
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-lg border border-azure/25 bg-white px-3 py-1.5 text-xs font-semibold text-text transition hover:bg-pale disabled:cursor-not-allowed disabled:opacity-45"
        >
          Previous
        </button>
        <span className="px-2 text-xs font-semibold text-text">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="rounded-lg border border-azure/25 bg-white px-3 py-1.5 text-xs font-semibold text-text transition hover:bg-pale disabled:cursor-not-allowed disabled:opacity-45"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function ModalDrawer({
  open,
  title,
  subtitle,
  onClose,
  children,
  wide,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-night/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`relative flex h-full w-full flex-col bg-white shadow-2xl ${
          wide ? "max-w-4xl" : "max-w-2xl"
        }`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-azure/15 bg-night px-6 py-4 text-white">
          <div>
            <h2 className="font-display text-2xl font-extrabold tracking-wide uppercase">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-sm text-ice/85">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="rounded-lg border border-white/25 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
          >
            Close
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export const adminInputClass =
  "w-full rounded-lg border border-azure/25 bg-white px-3 py-2 text-sm text-text placeholder:text-slate/60 focus:border-azure focus:outline-none";

export const adminLabelClass =
  "mb-1 block text-xs font-semibold tracking-wide text-slate uppercase";

export const adminPrimaryBtnClass =
  "inline-flex items-center justify-center rounded-lg bg-azure px-4 py-2 text-sm font-semibold text-white transition hover:bg-ocean disabled:cursor-not-allowed disabled:opacity-50";

export const adminSecondaryBtnClass =
  "inline-flex items-center justify-center rounded-lg border border-azure/25 bg-white px-4 py-2 text-sm font-semibold text-text transition hover:bg-pale disabled:cursor-not-allowed disabled:opacity-50";
