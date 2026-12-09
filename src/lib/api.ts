import {
  EVENT_DATE,
  GALLERY,
  PARTNERS,
  RING_PHOTOS,
  SPONSORSHIP_COORDINATORS,
  STATS,
  WINNERS,
} from "@/lib/data";
import type {
  Announcement,
  ApiErrorDetail,
  ApiErrorResponse,
  ApiPaginated,
  ApiPagination,
  ApiSuccess,
  CoordinatorContact,
  DivisionConfig,
  EventConfig,
  HowToRegisterData,
  LandingData,
  MediaItem,
  PartnerItem,
  StatItem,
  WinnerItem,
} from "@/lib/types";

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: ApiErrorDetail[];
  readonly requestId?: string;

  constructor(params: {
    status: number;
    code: string;
    message: string;
    details?: ApiErrorDetail[];
    requestId?: string;
  }) {
    super(params.message);
    this.name = "ApiClientError";
    this.status = params.status;
    this.code = params.code;
    this.details = params.details;
    this.requestId = params.requestId;
  }
}

const SKIP_REFRESH_PATHS = [
  "/api/v1/auth/login",
  "/api/v1/auth/signup",
  "/api/v1/auth/refresh",
];

let inFlightRefresh: Promise<boolean> | null = null;

function resolveApiPath(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  if (path.startsWith("/api/v1")) {
    return path;
  }
  return `/api/v1${path.startsWith("/") ? path : `/${path}`}`;
}

function shouldSkipRefresh(resolvedPath: string): boolean {
  const pathname = resolvedPath.split("?")[0];
  return SKIP_REFRESH_PATHS.some(
    (skip) => pathname === skip || pathname.endsWith(skip),
  );
}

function isBinaryOrFormBody(body: BodyInit): boolean {
  return (
    body instanceof FormData ||
    body instanceof Blob ||
    body instanceof URLSearchParams ||
    body instanceof ArrayBuffer ||
    ArrayBuffer.isView(body)
  );
}

function buildRequestInit(init?: RequestInit): RequestInit {
  const headers = new Headers(init?.headers);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  if (
    init?.body !== undefined &&
    init?.body !== null &&
    !isBinaryOrFormBody(init.body) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  return {
    ...init,
    credentials: init?.credentials ?? "include",
    headers,
  };
}

async function refreshSession(): Promise<boolean> {
  if (!inFlightRefresh) {
    inFlightRefresh = (async () => {
      try {
        const res = await fetch("/api/v1/auth/refresh", {
          method: "POST",
          credentials: "include",
          headers: { Accept: "application/json" },
        });
        return res.ok;
      } catch {
        return false;
      } finally {
        inFlightRefresh = null;
      }
    })();
  }
  return inFlightRefresh;
}

async function parseErrorResponse(res: Response): Promise<ApiClientError> {
  let code = `HTTP_${res.status}`;
  let message = res.statusText || "Request failed";
  let details: ApiErrorDetail[] | undefined;
  let requestId: string | undefined;

  try {
    const json = (await res.json()) as Partial<ApiErrorResponse>;
    if (json?.error) {
      code = json.error.code || code;
      message = json.error.message || message;
      details = json.error.details;
      requestId = json.error.requestId;
    }
  } catch {
    // Response body is not JSON; retain HTTP fallback fields.
  }

  return new ApiClientError({
    status: res.status,
    code,
    message,
    details,
    requestId,
  });
}

async function executeApiRequest(
  path: string,
  init?: RequestInit,
): Promise<Response> {
  const resolvedPath = resolveApiPath(path);
  const requestInit = buildRequestInit(init);

  let res = await fetch(resolvedPath, requestInit);

  if (res.status === 401 && !shouldSkipRefresh(resolvedPath)) {
    const refreshed = await refreshSession();
    if (refreshed) {
      res = await fetch(resolvedPath, requestInit);
    }
  }

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  return res;
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await executeApiRequest(path, init);
  if (res.status === 204) {
    return undefined as T;
  }

  const json = (await res.json()) as ApiSuccess<T> | T;
  if (
    typeof json === "object" &&
    json !== null &&
    "data" in json &&
    json.data !== undefined
  ) {
    return json.data;
  }
  return json as T;
}

export async function apiFetchPaginated<T>(
  path: string,
  init?: RequestInit,
): Promise<{ data: T[]; pagination: ApiPagination }> {
  const res = await executeApiRequest(path, init);
  const json = (await res.json()) as ApiPaginated<T>;
  return {
    data: Array.isArray(json.data) ? json.data : [],
    pagination: json.pagination,
  };
}

export async function uploadToPresignedUrl(
  uploadUrl: string,
  file: File,
): Promise<void> {
  const res = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": file.type || "application/octet-stream",
    },
    body: file,
  });

  if (!res.ok) {
    throw new ApiClientError({
      status: res.status,
      code: "UPLOAD_FAILED",
      message: `Presigned upload failed with status ${res.status}.`,
    });
  }
}

const DEFAULT_DIVISIONS_CONFIG: DivisionConfig[] = [
  {
    code: "MENS_INDUSTRY",
    label: "Men's Industry",
    entryFeeLkr: 25000,
    maxTeams: 32,
    minPlayers: 6,
    maxPlayers: 8,
    playingCount: 6,
    maxSubstitutes: 2,
  },
  {
    code: "WOMENS_INDUSTRY",
    label: "Women's Industry",
    entryFeeLkr: 20000,
    maxTeams: 16,
    minPlayers: 6,
    maxPlayers: 8,
    playingCount: 6,
    maxSubstitutes: 2,
  },
  {
    code: "MENS_UNIVERSITY",
    label: "Men's University",
    entryFeeLkr: 15000,
    maxTeams: 32,
    minPlayers: 6,
    maxPlayers: 8,
    playingCount: 6,
    maxSubstitutes: 2,
  },
  {
    code: "WOMENS_UNIVERSITY",
    label: "Women's University",
    entryFeeLkr: 12000,
    maxTeams: 16,
    minPlayers: 6,
    maxPlayers: 8,
    playingCount: 6,
    maxSubstitutes: 2,
  },
];

function buildFallbackEventConfig(): EventConfig {
  return {
    editionYear: 2026,
    eventName: "FIT Sixes 2K26",
    eventStartAt: EVENT_DATE,
    timezone: "Asia/Colombo",
    registrationOpenAt: null,
    registrationCloseAt: null,
    squadLockAt: null,
    registrationOpen: false,
    heroBadgeText: "Date announcing soon",
    partnerSectionLabel: "Our 2025 partners",
    partnerDisplayYear: 2025,
    isPreviewMode: true,
    previewNoticeText: "Design preview, not the live site",
    contactEmail: null,
    contactPhone: null,
    howToRegisterMd: "",
    divisionsConfig: DEFAULT_DIVISIONS_CONFIG,
  };
}

type RawDivisionInput = Partial<DivisionConfig> & {
  feeAmountLkr?: number;
  minSquadSize?: number;
  maxSquadSize?: number;
  allowWaitlist?: boolean;
};

const DIVISION_KEY_ORDER = [
  "MENS_INDUSTRY",
  "WOMENS_INDUSTRY",
  "MENS_UNIVERSITY",
  "WOMENS_UNIVERSITY",
];

function normalizeDivisionConfig(raw: RawDivisionInput): DivisionConfig {
  const minPlayers = Number(raw.minPlayers ?? raw.minSquadSize ?? 6);
  const maxPlayers = Number(raw.maxPlayers ?? raw.maxSquadSize ?? 8);
  const playingCount = Number(raw.playingCount ?? 6);
  const maxSubstitutes = Number(
    raw.maxSubstitutes ?? Math.max(0, maxPlayers - playingCount),
  );

  return {
    code: raw.code ?? "MENS_INDUSTRY",
    label: raw.label ?? String(raw.code ?? ""),
    entryFeeLkr: Number(raw.entryFeeLkr ?? raw.feeAmountLkr ?? 0),
    maxTeams: Number(raw.maxTeams ?? 0),
    minPlayers,
    maxPlayers,
    playingCount,
    maxSubstitutes,
    oversPerInnings:
      raw.oversPerInnings !== undefined
        ? Number(raw.oversPerInnings)
        : 5,
    waitlistEnabled: raw.waitlistEnabled ?? raw.allowWaitlist,
    enabled: raw.enabled ?? true,
  };
}

export function normalizeDivisionsConfig(
  rawDivisions: unknown,
  fallback: DivisionConfig[] = DEFAULT_DIVISIONS_CONFIG,
): DivisionConfig[] {
  if (Array.isArray(rawDivisions)) {
    return rawDivisions.map((entry) =>
      normalizeDivisionConfig(entry as RawDivisionInput),
    );
  }
  if (rawDivisions && typeof rawDivisions === "object") {
    const record = rawDivisions as Record<string, RawDivisionInput>;
    const orderedKeys = [
      ...DIVISION_KEY_ORDER.filter((key) => key in record),
      ...Object.keys(record).filter((key) => !DIVISION_KEY_ORDER.includes(key)),
    ];
    if (orderedKeys.length > 0) {
      return orderedKeys.map((code) =>
        normalizeDivisionConfig({ ...record[code], code }),
      );
    }
  }
  return fallback.map((entry) => normalizeDivisionConfig(entry));
}

export function serializeDivisionsConfig(
  divisions: DivisionConfig[],
): Record<
  string,
  {
    enabled: boolean;
    label: string;
    feeAmountLkr: number;
    maxTeams: number;
    minSquadSize: number;
    maxSquadSize: number;
    oversPerInnings: number;
    allowWaitlist?: boolean;
  }
> {
  const result: Record<
    string,
    {
      enabled: boolean;
      label: string;
      feeAmountLkr: number;
      maxTeams: number;
      minSquadSize: number;
      maxSquadSize: number;
      oversPerInnings: number;
      allowWaitlist?: boolean;
    }
  > = {};

  for (const div of divisions) {
    const code = div.code.trim();
    if (!code) continue;
    result[code] = {
      enabled: div.enabled ?? true,
      label: div.label.trim() || code,
      feeAmountLkr: Number(div.entryFeeLkr),
      maxTeams: Number(div.maxTeams),
      minSquadSize: Number(div.minPlayers),
      maxSquadSize: Number(div.maxPlayers),
      oversPerInnings: Number(div.oversPerInnings ?? 5),
      ...(div.waitlistEnabled !== undefined
        ? { allowWaitlist: Boolean(div.waitlistEnabled) }
        : {}),
    };
  }

  return result;
}

function normalizeEventConfig(
  raw?: Partial<EventConfig> | null,
): EventConfig {
  const fallback = buildFallbackEventConfig();
  if (!raw) {
    return fallback;
  }

  return {
    ...fallback,
    ...raw,
    editionYear: Number(raw.editionYear ?? fallback.editionYear),
    eventStartAt:
      raw.eventStartAt !== undefined ? raw.eventStartAt : fallback.eventStartAt,
    registrationOpenAt: raw.registrationOpenAt ?? null,
    registrationCloseAt: raw.registrationCloseAt ?? null,
    squadLockAt: raw.squadLockAt ?? null,
    heroBadgeText: raw.heroBadgeText ?? fallback.heroBadgeText,
    partnerSectionLabel:
      raw.partnerSectionLabel ?? fallback.partnerSectionLabel,
    isPreviewMode: raw.isPreviewMode ?? fallback.isPreviewMode,
    previewNoticeText: raw.previewNoticeText ?? fallback.previewNoticeText,
    contactEmail: raw.contactEmail ?? null,
    contactPhone: raw.contactPhone ?? null,
    howToRegisterMd: raw.howToRegisterMd ?? "",
    divisionsConfig: normalizeDivisionsConfig(
      raw.divisionsConfig,
      fallback.divisionsConfig,
    ),
  };
}

function normalizeStatItem(
  raw: Partial<StatItem>,
  index: number,
): StatItem {
  const bg = raw.bg || raw.backgroundImageUrl || "";
  return {
    id: raw.id,
    key: raw.key,
    label: raw.label ?? "",
    value: Number(raw.value ?? 0),
    suffix: raw.suffix ?? "+",
    bg,
    backgroundImageUrl: raw.backgroundImageUrl || bg,
    mode: raw.mode,
    computedSource: raw.computedSource ?? null,
    displayOrder: raw.displayOrder ?? raw.sortOrder ?? index,
    sortOrder: raw.sortOrder ?? raw.displayOrder ?? index,
    isPublished: raw.isPublished,
  };
}

function normalizeMediaItem(
  raw: Partial<MediaItem>,
  index: number,
): MediaItem {
  const src = raw.src || raw.url || raw.imageUrl || "";
  const alt = raw.alt || raw.altText || "";
  const isRingFeatured = Boolean(raw.isRingFeatured ?? raw.showInRing);
  return {
    id: raw.id,
    src,
    url: raw.url || src,
    imageUrl: raw.imageUrl || src,
    alt,
    altText: raw.altText || alt,
    caption: raw.caption ?? null,
    category: raw.category ?? null,
    editionYear: raw.editionYear,
    galleryColumn: raw.galleryColumn,
    galleryOrder: raw.galleryOrder,
    isRingFeatured,
    showInRing: raw.showInRing ?? isRingFeatured,
    ringOrder: raw.ringOrder ?? null,
    width: raw.width ?? null,
    height: raw.height ?? null,
    displayOrder:
      raw.displayOrder ?? raw.galleryOrder ?? raw.ringOrder ?? index,
    isPublished: raw.isPublished,
  };
}

function normalizeGallery(raw: unknown): MediaItem[][] {
  if (!Array.isArray(raw)) {
    return GALLERY.map((col, colIndex) =>
      col.map((photo, itemIndex) =>
        normalizeMediaItem(
          {
            src: photo.src,
            alt: photo.alt,
            galleryColumn: (colIndex + 1) as 1 | 2 | 3,
            galleryOrder: itemIndex,
          },
          itemIndex,
        ),
      ),
    );
  }

  if (raw.length > 0 && Array.isArray(raw[0])) {
    return (raw as Partial<MediaItem>[][]).map((col, colIndex) =>
      (Array.isArray(col) ? col : []).map((item, itemIndex) =>
        normalizeMediaItem(
          {
            ...item,
            galleryColumn: item.galleryColumn ?? ((colIndex + 1) as 1 | 2 | 3),
          },
          itemIndex,
        ),
      ),
    );
  }

  const columns: MediaItem[][] = [[], [], []];
  (raw as Partial<MediaItem>[]).forEach((item, index) => {
    const normalized = normalizeMediaItem(item, index);
    const colIndex =
      normalized.galleryColumn && normalized.galleryColumn >= 1 && normalized.galleryColumn <= 3
        ? normalized.galleryColumn - 1
        : index % 3;
    columns[colIndex].push(normalized);
  });
  return columns;
}

function inferYearFromTitle(title: string): number {
  const match = /\b(20\d{2})\b/.exec(title);
  return match ? Number(match[1]) : 2024;
}

function inferDivisionFromTitle(title: string): "MENS" | "WOMENS" {
  return title.toLowerCase().includes("women") ? "WOMENS" : "MENS";
}

function normalizeWinnerItem(
  raw: Partial<WinnerItem>,
  index: number,
): WinnerItem {
  const title = raw.title ?? "";
  const team = raw.team || raw.teamName || "";
  const img = raw.img || raw.imageUrl || "";
  return {
    id: raw.id,
    editionYear: Number(raw.editionYear ?? inferYearFromTitle(title)),
    division: raw.division ?? inferDivisionFromTitle(title),
    title,
    team,
    teamName: raw.teamName || team,
    runnerUpTeamName: raw.runnerUpTeamName ?? null,
    img,
    imageUrl: raw.imageUrl || img,
    displayOrder: raw.displayOrder ?? raw.sortOrder ?? index,
    sortOrder: raw.sortOrder ?? raw.displayOrder ?? index,
    isPublished: raw.isPublished,
  };
}

function normalizePartnerItem(
  raw: Partial<PartnerItem>,
  index: number,
): PartnerItem {
  const logo = raw.logo || raw.logoUrl || "";
  const dark = Boolean(raw.dark ?? raw.isDarkBg ?? raw.darkBackground);
  return {
    id: raw.id,
    name: raw.name ?? "",
    tier: raw.tier ?? "OTHER",
    logo,
    logoUrl: raw.logoUrl || logo,
    dark,
    isDarkBg: raw.isDarkBg ?? dark,
    darkBackground: raw.darkBackground ?? dark,
    websiteUrl: raw.websiteUrl ?? null,
    editionYear: raw.editionYear,
    displayOrder: raw.displayOrder ?? raw.sortOrder ?? index,
    sortOrder: raw.sortOrder ?? raw.displayOrder ?? index,
    isPublished: raw.isPublished,
  };
}

function buildFallbackLandingData(): LandingData {
  return {
    eventConfig: buildFallbackEventConfig(),
    stats: STATS.map((stat, index) => normalizeStatItem(stat, index)),
    gallery: normalizeGallery(null),
    ringPhotos: RING_PHOTOS.map((photo, index) =>
      normalizeMediaItem(
        {
          src: photo.src,
          alt: photo.alt,
          isRingFeatured: true,
          ringOrder: index,
        },
        index,
      ),
    ),
    winners: WINNERS.map((winner, index) => normalizeWinnerItem(winner, index)),
    partners: PARTNERS.map((partner, index) =>
      normalizePartnerItem(partner, index),
    ),
    announcements: [],
  };
}

function buildFallbackHowToRegisterData(): HowToRegisterData {
  const config = buildFallbackEventConfig();
  return {
    editionYear: config.editionYear,
    registrationOpenAt: config.registrationOpenAt,
    registrationCloseAt: config.registrationCloseAt,
    squadLockAt: config.squadLockAt,
    registrationOpen: config.registrationOpen,
    howToRegisterMd: config.howToRegisterMd,
    divisionsConfig: config.divisionsConfig,
    steps: [],
    bankDetails: null,
    contactEmail: config.contactEmail,
    contactPhone: config.contactPhone,
    coordinators: SPONSORSHIP_COORDINATORS,
  };
}

function getBackendBaseUrl(): string | null {
  const raw = process.env.BACKEND_URL?.trim().replace(/\/+$/, "");
  return raw ? raw : null;
}

export async function fetchLandingData(): Promise<LandingData> {
  const backendUrl = getBackendBaseUrl();
  if (!backendUrl) {
    return buildFallbackLandingData();
  }

  try {
    const res = await fetch(`${backendUrl}/api/v1/public/landing`, {
      next: { tags: ["landing"], revalidate: 60 },
    });

    if (!res.ok) {
      return buildFallbackLandingData();
    }

    const payload = (await res.json()) as ApiSuccess<Partial<LandingData>> | Partial<LandingData>;
    const raw =
      typeof payload === "object" && payload !== null && "data" in payload
        ? payload.data
        : payload;

    if (!raw || typeof raw !== "object") {
      return buildFallbackLandingData();
    }

    const fallback = buildFallbackLandingData();

    return {
      eventConfig: normalizeEventConfig(raw.eventConfig),
      stats: Array.isArray(raw.stats)
        ? raw.stats.map(normalizeStatItem)
        : fallback.stats,
      gallery: raw.gallery ? normalizeGallery(raw.gallery) : fallback.gallery,
      ringPhotos: Array.isArray(raw.ringPhotos)
        ? raw.ringPhotos.map((item, idx) =>
            normalizeMediaItem({ ...item, isRingFeatured: true }, idx),
          )
        : fallback.ringPhotos,
      winners: Array.isArray(raw.winners)
        ? raw.winners.map(normalizeWinnerItem)
        : fallback.winners,
      partners: Array.isArray(raw.partners)
        ? raw.partners.map(normalizePartnerItem)
        : fallback.partners,
      announcements: Array.isArray(raw.announcements)
        ? (raw.announcements as Announcement[])
        : [],
    };
  } catch {
    return buildFallbackLandingData();
  }
}

function normalizeCoordinators(
  raw?: unknown,
): CoordinatorContact[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return SPONSORSHIP_COORDINATORS;
  }

  const normalized = raw
    .filter(
      (item): item is Partial<CoordinatorContact> =>
        typeof item === "object" && item !== null,
    )
    .map((item) => {
      const phone = item.phone ?? "";
      return {
        id: item.id,
        name: item.name ?? "",
        role: item.role ?? "Sponsorship Coordinator",
        phone,
        phoneHref:
          item.phoneHref ??
          (phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : undefined),
        email: item.email ?? "",
        imageUrl: item.imageUrl ?? "",
      };
    })
    .filter((item) => item.name.length > 0);

  return normalized.length > 0 ? normalized : SPONSORSHIP_COORDINATORS;
}

export function normalizeHowToRegisterData(
  raw?: Partial<HowToRegisterData> | null,
): HowToRegisterData {
  const fallback = buildFallbackHowToRegisterData();
  if (!raw || typeof raw !== "object") {
    return fallback;
  }

  return {
    editionYear: raw.editionYear ?? fallback.editionYear,
    registrationOpenAt: raw.registrationOpenAt ?? null,
    registrationCloseAt: raw.registrationCloseAt ?? null,
    squadLockAt: raw.squadLockAt ?? null,
    registrationOpen: raw.registrationOpen ?? fallback.registrationOpen,
    howToRegisterMd: raw.howToRegisterMd ?? "",
    divisionsConfig: normalizeDivisionsConfig(
      raw.divisionsConfig,
      fallback.divisionsConfig,
    ),
    teamCounts: raw.teamCounts ?? {},
    registrationPlans: Array.isArray(raw.registrationPlans)
      ? raw.registrationPlans.map((p) => ({
          code: p.code,
          label: p.label ?? String(p.code),
          mensTeams: Number(p.mensTeams ?? 0),
          womensTeams: Number(p.womensTeams ?? 0),
          teamFeeLkr: Number(p.teamFeeLkr ?? 0),
          partnerFeeLkr: Number(p.partnerFeeLkr ?? 0),
          totalFeeLkr: Number(p.totalFeeLkr ?? 0),
          includesBronzePartnership: Boolean(p.includesBronzePartnership),
          freeTeams: Number(p.freeTeams ?? 0),
        }))
      : [],
    steps: Array.isArray(raw.steps) ? raw.steps : [],
    bankDetails: raw.bankDetails ?? null,
    contactEmail: raw.contactEmail ?? null,
    contactPhone: raw.contactPhone ?? null,
    coordinators: normalizeCoordinators(raw.coordinators),
  };
}

export async function fetchHowToRegisterData(): Promise<HowToRegisterData> {
  const backendUrl = getBackendBaseUrl();
  if (!backendUrl) {
    return buildFallbackHowToRegisterData();
  }

  try {
    const res = await fetch(`${backendUrl}/api/v1/public/how-to-register`, {
      next: { tags: ["landing", "event-config"], revalidate: 60 },
    });

    if (!res.ok) {
      return buildFallbackHowToRegisterData();
    }

    const payload = (await res.json()) as
      | ApiSuccess<Partial<HowToRegisterData>>
      | Partial<HowToRegisterData>;
    const raw =
      typeof payload === "object" && payload !== null && "data" in payload
        ? payload.data
        : payload;

    return normalizeHowToRegisterData(raw);
  } catch {
    return buildFallbackHowToRegisterData();
  }
}
