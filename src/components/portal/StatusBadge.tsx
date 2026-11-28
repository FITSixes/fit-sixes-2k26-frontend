import type {
  AnnouncementSeverity,
  PaymentSlipStatus,
  TeamStatus,
} from "@/lib/types";

const TEAM_STATUS_CONFIG: Record<
  TeamStatus,
  { label: string; className: string }
> = {
  DRAFT: {
    label: "Draft",
    className: "border-slate/30 bg-pale text-slate",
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
    className: "border-sky/50 bg-ice/40 text-blue",
  },
  REJECTED: {
    label: "Rejected",
    className: "border-rose-300 bg-rose-50 text-rose-800",
  },
  WITHDRAWN: {
    label: "Withdrawn",
    className: "border-slate-300 bg-slate-100 text-slate-600",
  },
};

const SLIP_STATUS_CONFIG: Record<
  PaymentSlipStatus,
  { label: string; className: string }
> = {
  PENDING: {
    label: "Slip Pending",
    className: "border-amber-300 bg-amber-50 text-amber-800",
  },
  VERIFIED: {
    label: "Slip Verified",
    className: "border-emerald-300 bg-emerald-50 text-emerald-800",
  },
  REJECTED: {
    label: "Slip Rejected",
    className: "border-rose-300 bg-rose-50 text-rose-800",
  },
};

const SEVERITY_CONFIG: Record<
  AnnouncementSeverity,
  { label: string; className: string }
> = {
  INFO: {
    label: "Info",
    className: "border-azure/30 bg-pale text-azure",
  },
  WARNING: {
    label: "Notice",
    className: "border-amber-300 bg-amber-50 text-amber-800",
  },
  URGENT: {
    label: "Urgent",
    className: "border-rose-300 bg-rose-50 text-rose-800",
  },
};

export function TeamStatusBadge({ status }: { status: TeamStatus }) {
  const cfg = TEAM_STATUS_CONFIG[status] ?? {
    label: status,
    className: "border-slate/30 bg-pale text-text",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold tracking-wide uppercase ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}

export function PaymentSlipStatusBadge({
  status,
}: {
  status: PaymentSlipStatus;
}) {
  const cfg = SLIP_STATUS_CONFIG[status] ?? {
    label: status,
    className: "border-slate/30 bg-pale text-text",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold tracking-wide uppercase ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}

export function AnnouncementSeverityBadge({
  severity,
}: {
  severity: AnnouncementSeverity;
}) {
  const cfg = SEVERITY_CONFIG[severity] ?? SEVERITY_CONFIG.INFO;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}
