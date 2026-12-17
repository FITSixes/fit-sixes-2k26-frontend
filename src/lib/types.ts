export interface ApiMeta {
  requestId?: string;
  timestamp?: string;
}

export interface ApiSuccess<T> {
  data: T;
  meta?: ApiMeta;
}

export interface ApiPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiPaginated<T> {
  data: T[];
  pagination: ApiPagination;
  meta?: ApiMeta;
}

export interface ApiErrorDetail {
  field?: string;
  issue?: string;
  message?: string;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: ApiErrorDetail[];
  requestId?: string;
}

export interface ApiErrorResponse {
  error: ApiErrorBody;
}

export type UserRole = "CAPTAIN" | "SCORER" | "REVIEWER" | "ADMIN";
export type OrganizationType = "UNIVERSITY" | "INDUSTRY";

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  organizationType: OrganizationType;
  organizationName: string;
  role: UserRole;
  emailVerifiedAt: string | null;
  /** Platinum/Gold/Silver partner; partners register via POST /teams, not plans. */
  isPartner?: boolean;
  isActive?: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export type DivisionCode =
  | "MENS_INDUSTRY"
  | "WOMENS_INDUSTRY"
  | "MENS_UNIVERSITY"
  | "WOMENS_UNIVERSITY"
  | (string & {});

export interface DivisionConfig {
  code: DivisionCode;
  label: string;
  entryFeeLkr: number;
  maxTeams: number;
  minPlayers: number;
  maxPlayers: number;
  playingCount: number;
  maxSubstitutes: number;
  oversPerInnings?: number;
  waitlistEnabled?: boolean;
  enabled?: boolean;
}

export interface TeamCount {
  maxTeams: number;
  registeredTeams: number;
  approvedTeams: number;
  pendingTeams: number;
  spotsLeft: number;
  isFull: boolean;
}

/** Keyed by division code; only divisions in the config are included. */
export type TeamCounts = Record<string, TeamCount>;

export interface EventConfig {
  teamCounts?: TeamCounts;
  id?: string;
  editionYear: number;
  eventName?: string;
  eventStartAt: string | null;
  timezone?: string;
  registrationOpenAt: string | null;
  registrationCloseAt: string | null;
  squadLockAt: string | null;
  registrationOpen?: boolean;
  heroBadgeText: string;
  partnerSectionLabel: string;
  partnerDisplayYear?: number;
  isPreviewMode: boolean;
  previewNoticeText: string;
  venueName?: string | null;
  venueMapUrl?: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  howToRegisterMd: string;
  divisionsConfig: DivisionConfig[];
  isActive?: boolean;
  updatedAt?: string;
}

export type StatMode = "MANUAL" | "AUTO_COMPUTED";
export type StatComputedSource = "PARTICIPANTS" | "MATCHES" | "ORGANIZATIONS";

export interface StatItem {
  id?: string;
  key?: string;
  label: string;
  value: number;
  suffix: string;
  bg: string;
  backgroundImageUrl?: string;
  mode?: StatMode;
  computedSource?: StatComputedSource | null;
  displayOrder?: number;
  sortOrder?: number;
  isPublished?: boolean;
}

export interface MediaItem {
  id?: string;
  src: string;
  url?: string;
  imageUrl?: string;
  alt: string;
  altText?: string;
  caption?: string | null;
  category?: string | null;
  editionYear?: number;
  galleryColumn?: 1 | 2 | 3;
  galleryOrder?: number;
  isRingFeatured?: boolean;
  showInRing?: boolean;
  ringOrder?: number | null;
  width?: number | null;
  height?: number | null;
  displayOrder?: number;
  isPublished?: boolean;
}

/** Winners archive divisions (backend enforces 'MENS' | 'WOMENS'). */
export type WinnerDivisionCode = "MENS" | "WOMENS";

export interface WinnerItem {
  id?: string;
  editionYear: number;
  division: WinnerDivisionCode;
  title: string;
  team: string;
  teamName?: string;
  runnerUpTeamName?: string | null;
  img: string;
  imageUrl?: string;
  displayOrder?: number;
  sortOrder?: number;
  isPublished?: boolean;
}

export type PartnerTier =
  | "PLATINUM"
  | "GOLD"
  | "SILVER"
  | "BRONZE"
  | "MEDIA"
  | "OTHER"
  | (string & {});

export interface PartnerItem {
  id?: string;
  name: string;
  tier: PartnerTier;
  logo: string;
  logoUrl?: string;
  dark: boolean;
  isDarkBg?: boolean;
  darkBackground?: boolean;
  websiteUrl?: string | null;
  editionYear?: number;
  displayOrder?: number;
  sortOrder?: number;
  isPublished?: boolean;
}

export type AnnouncementSeverity = "INFO" | "WARNING" | "URGENT";
export type AnnouncementAudience = "ALL" | "CAPTAINS" | "PUBLIC";

export interface Announcement {
  id: string;
  title: string;
  body: string;
  severity: AnnouncementSeverity;
  targetAudience: AnnouncementAudience;
  isPinned: boolean;
  publishedAt: string | null;
  expiresAt: string | null;
  createdBy?: string;
  createdAt: string;
}

export interface LandingData {
  eventConfig: EventConfig;
  stats: StatItem[];
  gallery: MediaItem[][];
  ringPhotos: MediaItem[];
  winners: WinnerItem[];
  partners: PartnerItem[];
  announcements?: Announcement[];
}

export interface HowToRegisterStep {
  stepNumber?: number;
  title: string;
  description: string;
}

export interface BankDetails {
  bankName: string;
  accountName: string;
  accountNumber: string;
  branch: string;
  referenceFormat?: string;
}

export interface CoordinatorContact {
  id?: string;
  name: string;
  role: string;
  phone: string;
  phoneHref?: string;
  email: string;
  imageUrl: string;
}

export type RegistrationPlanCode =
  | "SINGLE_MENS"
  | "SINGLE_WOMENS"
  | "COMBO"
  | "MENS_2"
  | "WOMENS_2"
  | "MENS_2_WOMENS_1"
  | "MENS_1_WOMENS_2"
  | "MENS_2_WOMENS_2"
  | (string & {});

export interface RegistrationPlan {
  code: RegistrationPlanCode;
  label: string;
  mensTeams: number;
  womensTeams: number;
  teamFeeLkr: number;
  partnerFeeLkr: number;
  totalFeeLkr: number;
  /** True for the *_BRONZE plans, which include the Bronze Partnership. */
  includesBronzePartnership?: boolean;
  /** How many of the plan's teams are free. */
  freeTeams?: number;
}

export interface HowToRegisterData {
  teamCounts?: TeamCounts;
  registrationPlans?: RegistrationPlan[];
  editionYear?: number;
  registrationOpenAt: string | null;
  registrationCloseAt: string | null;
  squadLockAt: string | null;
  registrationOpen?: boolean;
  howToRegisterMd: string;
  divisionsConfig: DivisionConfig[];
  steps?: HowToRegisterStep[];
  bankDetails?: BankDetails | null;
  contactEmail: string | null;
  contactPhone: string | null;
  coordinators?: CoordinatorContact[];
}

export type TeamStatus =
  | "DRAFT"
  | "PENDING_VERIFICATION"
  | "CHANGES_REQUESTED"
  | "APPROVED"
  | "WAITLISTED"
  | "REJECTED"
  | "WITHDRAWN";

export type PlayerRole =
  | "BATTER"
  | "BOWLER"
  | "ALL_ROUNDER"
  | "WICKET_KEEPER";

export type IdentifierType = "NIC" | "UNIVERSITY_ID" | "COMPANY_ID";

export interface Player {
  id: string;
  teamId: string;
  fullName: string;
  role: PlayerRole;
  isCaptain: boolean;
  isSubstitute: boolean;
  identifierType: IdentifierType;
  /** Empty when the ID was not given yet. */
  identifierNumber: string;
  createdAt?: string;
  updatedAt?: string;
}

export type PaymentMethod =
  | "BANK_TRANSFER"
  | "CASH_DEPOSIT"
  | "ONLINE_TRANSFER";

export type PaymentSlipStatus = "PENDING" | "VERIFIED" | "REJECTED";

export interface PaymentSlip {
  id: string;
  teamId: string;
  uploadedBy: string;
  fileKey: string;
  fileMimeType: string;
  fileSizeBytes: number;
  bankName: string;
  paymentMethod: PaymentMethod;
  branchOrMethod?: string;
  referenceNumber: string;
  paidAmountLkr: number;
  paidAt: string;
  status: PaymentSlipStatus;
  reviewerNotes?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export type DrawTeam = Pick<
  Team,
  "id" | "teamName" | "organizationName" | "division"
>;

/** Two teams drawn against each other with the admin draw wheel. */
export interface DrawMatch {
  id: string;
  division: DivisionCode;
  teamA: DrawTeam;
  teamB: DrawTeam;
  createdAt: string;
}

export interface DrawState {
  /** Approved teams that have no opponent yet, each with the teams it can draw now. */
  undrawnTeams: (DrawTeam & { opponentIds: string[] })[];
  matches: DrawMatch[];
}

/** A place (A1 to D8) in the men's knockout draw. */
export interface DrawnPlace {
  place: string;
  team: DrawTeam;
}

export interface GroupDrawState {
  /** Approved teams without a place, each with the places the wheel can give it now. */
  undrawnTeams: (DrawTeam & { places: string[] })[];
  drawn: DrawnPlace[];
  /** Places still waiting for a team. Any other empty place is a bye. */
  openPlaces: string[];
}

export interface TeamDetailChanges {
  teamName?: string;
  organizationName?: string;
  captainName?: string;
  captainEmail?: string;
  captainPhone?: string;
  viceCaptainPhone?: string | null;
}

/** A captain's edits to a submitted team, waiting for an admin to accept them. */
export interface PendingTeamChanges {
  details?: TeamDetailChanges;
  /** The whole new squad. */
  players?: Omit<Player, "id" | "teamId">[];
  requestedAt: string;
}

export interface Team {
  id: string;
  editionYear: number;
  registrationCode: string | null;
  captainUserId: string;
  division: DivisionCode;
  teamName: string;
  organizationName: string;
  captainName: string;
  captainEmail: string;
  captainPhone: string;
  viceCaptainPhone?: string | null;
  status: TeamStatus;
  /** For plan teams this is only this team's share, not the price to show. */
  feeAmountLkr: number;
  registrationGroupId?: string | null;
  registrationPlan?: RegistrationPlanCode | null;
  /** Full amount due for the whole plan; show this as the price. */
  planTotalLkr?: number | null;
  reviewNotes?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  submittedAt?: string | null;
  pendingChanges?: PendingTeamChanges | null;
  createdAt: string;
  updatedAt: string;
  players?: Player[];
  paymentSlips?: PaymentSlip[];
  latestSlip?: PaymentSlip | null;
}

export interface AuditLog {
  id: string;
  actorUserId: string | null;
  actorName?: string | null;
  actorEmail?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  beforeState: Record<string, unknown> | null;
  afterState: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
}

export interface PresignedUploadResponse {
  uploadUrl: string;
  fileKey: string;
  expiresInSeconds?: number;
}
