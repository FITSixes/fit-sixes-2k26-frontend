import { ApiClientError } from "@/lib/api";
import type {
  AnnouncementSeverity,
  DivisionCode,
  PaymentSlipStatus,
  TeamStatus,
  WinnerDivisionCode,
} from "@/lib/types";

export const DIVISION_OPTIONS: { value: DivisionCode; label: string }[] = [
  { value: "MENS_INDUSTRY", label: "Men's Industry" },
  { value: "WOMENS_INDUSTRY", label: "Women's Industry" },
  { value: "MENS_UNIVERSITY", label: "Men's University" },
  { value: "WOMENS_UNIVERSITY", label: "Women's University" },
];

export type WinnerDivision = WinnerDivisionCode;

/** Winners archive uses its own division set (backend: z.enum(['MENS','WOMENS'])). */
export const WINNER_DIVISION_OPTIONS: { value: WinnerDivision; label: string }[] =
  [
    { value: "MENS", label: "Men's" },
    { value: "WOMENS", label: "Women's" },
  ];

/** Map any legacy/registration division code onto a valid winner division. */
export function toWinnerDivision(division?: string | null): WinnerDivision {
  return (division ?? "").toUpperCase().startsWith("WOMEN") ? "WOMENS" : "MENS";
}

export const TEAM_STATUS_OPTIONS: { value: TeamStatus; label: string }[] = [
  { value: "PENDING_VERIFICATION", label: "Pending Verification" },
  { value: "CHANGES_REQUESTED", label: "Changes Requested" },
  { value: "APPROVED", label: "Approved" },
  { value: "WAITLISTED", label: "Waitlisted" },
  { value: "REJECTED", label: "Rejected" },
  { value: "DRAFT", label: "Draft" },
  { value: "WITHDRAWN", label: "Withdrawn" },
];

export const TEAM_STATUS_BADGES: Record<
  TeamStatus,
  { label: string; className: string }
> = {
  DRAFT: {
    label: "Draft",
    className: "border-slate/30 bg-slate/10 text-slate",
  },
  PENDING_VERIFICATION: {
    label: "Pending Verification",
    className: "border-amber-300 bg-amber-50 text-amber-800",
  },
  CHANGES_REQUESTED: {
    label: "Changes Requested",
    className: "border-orange-300 bg-orange-50 text-orange-800",
  },
  APPROVED: {
    label: "Approved",
    className: "border-emerald-300 bg-emerald-50 text-emerald-800",
  },
  WAITLISTED: {
    label: "Waitlisted",
    className: "border-sky/50 bg-pale text-ocean",
  },
  REJECTED: {
    label: "Rejected",
    className: "border-rose-300 bg-rose-50 text-rose-800",
  },
  WITHDRAWN: {
    label: "Withdrawn",
    className: "border-slate/30 bg-slate-100 text-slate-600",
  },
};

export const SLIP_STATUS_BADGES: Record<
  PaymentSlipStatus,
  { label: string; className: string }
> = {
  PENDING: {
    label: "Pending",
    className: "border-amber-300 bg-amber-50 text-amber-800",
  },
  VERIFIED: {
    label: "Verified",
    className: "border-emerald-300 bg-emerald-50 text-emerald-800",
  },
  REJECTED: {
    label: "Rejected",
    className: "border-rose-300 bg-rose-50 text-rose-800",
  },
};

export const SEVERITY_BADGES: Record<
  AnnouncementSeverity,
  { label: string; className: string }
> = {
  INFO: {
    label: "Info",
    className: "border-azure/30 bg-pale text-azure",
  },
  WARNING: {
    label: "Warning",
    className: "border-amber-300 bg-amber-50 text-amber-800",
  },
  URGENT: {
    label: "Urgent",
    className: "border-rose-300 bg-rose-50 text-rose-800",
  },
};

export function formatDivisionLabel(division: string): string {
  const match = [...DIVISION_OPTIONS, ...WINNER_DIVISION_OPTIONS].find(
    (item) => item.value === division,
  );
  return match ? match.label : division.replace(/_/g, " ");
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-LK", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function toDatetimeLocalValue(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromDatetimeLocalValue(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export function formatCurrencyLkr(amount?: number | null): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return "LKR 0";
  }
  return `LKR ${Number(amount).toLocaleString("en-US")}`;
}

export function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getErrorMessage(
  err: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (err instanceof ApiClientError) {
    const detailText =
      err.details && err.details.length > 0
        ? err.details
            .map((d) => [d.field, d.message || d.issue].filter(Boolean).join(": "))
            .filter(Boolean)
            .join(" · ")
        : "";
    return detailText ? `${err.message} (${detailText})` : err.message;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}
