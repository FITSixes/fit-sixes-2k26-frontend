import { ApiClientError } from "@/lib/api";
import type {
  DivisionCode,
  DivisionConfig,
  IdentifierType,
  PaymentMethod,
  PlayerRole,
  TeamStatus,
  TshirtSize,
} from "@/lib/types";

export const MAX_PAYMENT_SLIP_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_SLIP_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export const DIVISION_LABELS: Record<string, string> = {
  MENS_INDUSTRY: "Men's Industry",
  WOMENS_INDUSTRY: "Women's Industry",
  MENS_UNIVERSITY: "Men's University",
  WOMENS_UNIVERSITY: "Women's University",
};

export const PLAYER_ROLE_OPTIONS: { value: PlayerRole; label: string }[] = [
  { value: "BATTER", label: "Batter" },
  { value: "BOWLER", label: "Bowler" },
  { value: "ALL_ROUNDER", label: "All-Rounder" },
  { value: "WICKET_KEEPER", label: "Wicket Keeper" },
];

export const IDENTIFIER_TYPE_OPTIONS: {
  value: IdentifierType;
  label: string;
}[] = [
  { value: "NIC", label: "NIC" },
  { value: "UNIVERSITY_ID", label: "University ID" },
  { value: "COMPANY_ID", label: "Company ID" },
];

export const PAYMENT_METHOD_OPTIONS: {
  value: PaymentMethod;
  label: string;
}[] = [
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "ONLINE_TRANSFER", label: "Online Transfer" },
  { value: "CASH_DEPOSIT", label: "Cash Deposit" },
];

export const TSHIRT_SIZE_OPTIONS: TshirtSize[] = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
];

export function formatLkr(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return "LKR 0";
  }
  return `LKR ${new Intl.NumberFormat("en-LK").format(amount)}`;
}

export function formatDateTime(
  iso: string | null | undefined,
  fallback = "To be announced",
): string {
  if (!iso) return fallback;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return fallback;
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Colombo",
  }).format(date);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getDivisionConfig(
  code: DivisionCode,
  divisions?: DivisionConfig[],
): DivisionConfig | undefined {
  return Array.isArray(divisions)
    ? divisions.find((d) => d.code === code)
    : undefined;
}

export function getDivisionLabel(
  code: DivisionCode,
  divisions?: DivisionConfig[],
): string {
  return getDivisionConfig(code, divisions)?.label || DIVISION_LABELS[code] || code;
}

export interface SquadBounds {
  minPlayers: number;
  maxPlayers: number;
  playingCount: number;
  maxSubstitutes: number;
}

export function getSquadBounds(
  code: DivisionCode,
  divisions?: DivisionConfig[],
): SquadBounds {
  const cfg = getDivisionConfig(code, divisions);
  return {
    minPlayers: cfg?.minPlayers ?? 6,
    maxPlayers: cfg?.maxPlayers ?? 8,
    playingCount: cfg?.playingCount ?? 6,
    maxSubstitutes: cfg?.maxSubstitutes ?? 2,
  };
}

export interface SquadDraftInput {
  fullName: string;
  role: PlayerRole;
  isCaptain: boolean;
  isSubstitute: boolean;
  identifierType: IdentifierType;
  identifierNumber: string;
  jerseyNumber?: string | number | null;
  tshirtSize?: TshirtSize | "" | null;
}

export function validateSquadDraft(
  players: SquadDraftInput[],
  bounds: SquadBounds,
): {
  errors: string[];
  total: number;
  playing: number;
  substitutes: number;
  captains: number;
} {
  const errors: string[] = [];
  const total = players.length;
  const substitutes = players.filter((p) => p.isSubstitute).length;
  const playing = total - substitutes;
  const captains = players.filter((p) => p.isCaptain).length;

  if (total < bounds.minPlayers || total > bounds.maxPlayers) {
    errors.push(
      `Squad must contain between ${bounds.minPlayers} and ${bounds.maxPlayers} players (currently ${total}).`,
    );
  }
  if (playing !== bounds.playingCount) {
    errors.push(
      `Squad must have exactly ${bounds.playingCount} playing members (currently ${playing}).`,
    );
  }
  if (substitutes > bounds.maxSubstitutes) {
    errors.push(
      `Squad can have at most ${bounds.maxSubstitutes} substitute players (currently ${substitutes}).`,
    );
  }
  if (captains !== 1) {
    errors.push(
      `Exactly 1 player must be designated as team captain (currently ${captains}).`,
    );
  }

  const seenIds = new Map<string, number>();
  players.forEach((player, idx) => {
    const rowNum = idx + 1;
    if (!player.fullName.trim()) {
      errors.push(`Player #${rowNum}: Full name is required.`);
    }
    const idNorm = player.identifierNumber.trim().toUpperCase();
    if (!idNorm) {
      errors.push(`Player #${rowNum}: NIC / ID number is required.`);
    } else if (seenIds.has(idNorm)) {
      errors.push(
        `Player #${rowNum}: Identifier "${player.identifierNumber.trim()}" duplicates Player #${seenIds.get(idNorm)}.`,
      );
    } else {
      seenIds.set(idNorm, rowNum);
    }

    if (
      player.jerseyNumber !== undefined &&
      player.jerseyNumber !== null &&
      String(player.jerseyNumber).trim() !== ""
    ) {
      const jersey = Number(player.jerseyNumber);
      if (!Number.isInteger(jersey) || jersey < 0 || jersey > 999) {
        errors.push(
          `Player #${rowNum}: Jersey number must be a whole number between 0 and 999.`,
        );
      }
    }
  });

  return { errors, total, playing, substitutes, captains };
}

export function isSquadEditable(
  status: TeamStatus,
  squadLockAt: string | null | undefined,
): boolean {
  if (status === "DRAFT" || status === "CHANGES_REQUESTED") {
    return true;
  }
  if (status === "APPROVED") {
    if (!squadLockAt) return true;
    const lockMs = new Date(squadLockAt).getTime();
    if (Number.isNaN(lockMs)) return true;
    return Date.now() < lockMs;
  }
  return false;
}

export interface MappedApiError {
  code: string;
  message: string;
  details: string[];
}

export function mapPortalApiError(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): MappedApiError {
  if (error instanceof ApiClientError) {
    const details = (error.details ?? [])
      .map((d) =>
        [d.field, d.message || d.issue].filter(Boolean).join(": "),
      )
      .filter(Boolean);

    switch (error.code) {
      case "EMAIL_NOT_VERIFIED":
        return {
          code: error.code,
          message:
            "Your email address is not verified yet. Please check your inbox and spam folder for the verification link (or resend it) before submitting your registration.",
          details,
        };
      case "DUPLICATE_TEAM_NAME":
        return {
          code: error.code,
          message:
            "A team with this name is already registered in this division for the current edition. Please choose another team name.",
          details,
        };
      case "DUPLICATE_PLAYER_ID":
        return {
          code: error.code,
          message:
            "One or more player ID numbers are already registered in another active team within this division.",
          details,
        };
      case "PLAN_ALREADY_ACTIVE":
        return {
          code: error.code,
          message:
            "Your account already has an active registration plan. Withdraw its teams from the dashboard before choosing a new plan.",
          details,
        };
      case "MAX_DRAFTS_REACHED":
        return {
          code: error.code,
          message:
            "You can have at most 5 draft teams at a time. Submit or withdraw some drafts first.",
          details,
        };
      case "DIVISION_DISABLED":
        return {
          code: error.code,
          message: "This division is not currently accepting registrations.",
          details,
        };
      case "VALIDATION_ERROR":
        if (error.details?.some((d) => d.issue === "PLAN_TEAMS_MISMATCH")) {
          return {
            code: error.code,
            message:
              "The number of men's and women's teams does not match the selected plan.",
            details,
          };
        }
        return {
          code: error.code,
          message: error.message || fallback,
          details,
        };
      case "DIVISION_FULL":
        return {
          code: error.code,
          message:
            "This division has reached its maximum team capacity and cannot accept new submissions right now.",
          details,
        };
      case "REGISTRATION_CLOSED":
        return {
          code: error.code,
          message:
            "Team registration is currently closed outside the official registration window.",
          details,
        };
      case "SQUAD_LOCKED":
        return {
          code: error.code,
          message:
            "Squad rosters are locked for this tournament edition. Contact the organizing committee for emergency replacements.",
          details,
        };
      default:
        return {
          code: error.code,
          message: error.message || fallback,
          details,
        };
    }
  }

  if (error instanceof Error) {
    return {
      code: "CLIENT_ERROR",
      message: error.message || fallback,
      details: [],
    };
  }

  return {
    code: "UNKNOWN_ERROR",
    message: fallback,
    details: [],
  };
}

export function resolveSlipMimeType(file: File): string {
  if (file.type) return file.type;
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return "";
}

export function validateSlipFile(file: File): string | null {
  const mime = resolveSlipMimeType(file);
  if (
    !ALLOWED_SLIP_MIME_TYPES.includes(
      mime as (typeof ALLOWED_SLIP_MIME_TYPES)[number],
    )
  ) {
    return "Unsupported file format. Please upload a JPEG, PNG, WebP image or PDF document.";
  }
  if (file.size <= 0) {
    return "The selected file is empty.";
  }
  if (file.size > MAX_PAYMENT_SLIP_BYTES) {
    return `File is too large (${formatBytes(file.size)}). Maximum allowed size is 5 MB.`;
  }
  return null;
}
