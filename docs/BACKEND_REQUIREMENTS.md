# FIT Sixes 2K26 — Backend Requirements & Integration Specification

**Document Status:** Draft v1.0  
**Target Repository:** `fit-sixes-2k26-frontend` (Next.js `^16.4.6`, React `^19.3.1`, TypeScript `^5.9.3`, Tailwind CSS `^4.3.5`, GSAP `^3.15.1`)  
**Organizer:** IT Faculty Students' Union, University of Moratuwa  
**Audit Baseline:** Derived from direct codebase inspection and `@page-auditor` completeness audit (board message `#5`)

---

## 1. Executive Summary & Platform Scope

### 1.1 Purpose
The current `fit-sixes-2k26-frontend` repository is a single-page event landing site (`src/app/page.tsx`) backed by hardcoded static arrays in `src/lib/data.ts`. As explicitly noted in `README.md:28` and `src/components/Footer.tsx:37` (`"Design preview, not the live site"`), all interactive entry points—`Login`, `Sign up`, `How to register`, and `Register your team`—currently route to `#register` anchor stubs, while tournament content (event date, stats, gallery, winners, and 2025 partners) is static.

This document defines the complete backend system, database schema, REST API, security/operational controls, and frontend integration plan required to convert the preview site into the production **FIT Sixes 2K26** tournament platform.

### 1.2 Platform Scope
The backend platform shall power five core capabilities:
1. **Authentication & Team Portal:** Account registration, email verification, password recovery, role-based access, and a captain dashboard for managing team registrations.
2. **Team, Squad & Payment Verification Workflow:** Multi-category team onboarding (e.g., Men's / Women's, Undergraduate / Industry), 6-a-side + substitute roster validation, bank-slip upload, and committee verification/approval.
3. **Dynamic Event Configuration & CMS:** Live management of the tournament date/countdown (`EVENT_DATE`), hero announcement badge, preview banner toggle, edition stats, photo gallery, 3D PhotoRing highlights, past winners archive, partners/sponsors, and registration guidelines.
4. **Tournament Operations & Live Match Center:** Group allocation, fixture scheduling across pitches/grounds, live scoring updates, automatic points table and Net Run Rate (NRR) computation, and knockout bracket progression.
5. **Admin & Audit Console:** Dedicated administrative workflows with immutable audit trails for slip approvals, team status overrides, content publishing, and match official scoring.

### 1.3 Out of Scope (v1)
- Automated online card/gateway checkout (v1 supports bank transfer / deposit slip upload with manual treasurer/committee verification, extensible to a payment gateway adapter later).
- Native mobile applications (the responsive Next.js web app serves desktop, tablet `<=1040px`, and phone `<=760px` viewports).

---

## 2. Frontend Page Audit & Required New Routes/Flows

### 2.1 Existing Frontend Inventory (Verified)
| File | Role & Current State | Hardcoded / Stubbed Elements |
| :--- | :--- | :--- |
| `src/app/layout.tsx` (L1–42) | `RootLayout` loading local `barlow` & `bigShoulders` fonts (`src/app/fonts/`), metadata (`title: "FIT Sixes 2K26"`), viewport (`themeColor: "#04162e"`), icon `/images/fit-sixes-mark.webp`. | Static metadata only; no dynamic OG/SEO or session/auth context provider. |
| `src/app/page.tsx` (L1–27) | Single `/` route (`Home`) rendering `Nav`, `<main id="home">` (`Hero`, `Intro`, `Stats`, `Gallery`, `Winners`, `Partners`, `Cta`), and `Footer`. | All child sections read hardcoded constants from `src/lib/data.ts`. |
| `src/app/globals.css` (L1–156) | Tailwind v4 `@theme`, `tablet` (`<=1040px`), `phone` (`<=760px`), keyframe animations, and custom utilities (`wrap`, `big`, `barcode`, `foil`, `orbit-ticks`). | Complete for landing UI; new app routes/forms/tables should reuse these tokens. |
| `src/components/Nav.tsx` (L1–90) | Fixed scroll-aware header (`#home` logo link L46–51, mobile menu button L53–66, `NAV_LINKS` L76–80, `Login` L81–83, `Sign up` L84–86). | `Login` and `Sign up` point to `#register`; `"How to register"` in `NAV_LINKS` points to `#register`; no authenticated user menu. |
| `src/components/Hero.tsx` (L1–205) & `Countdown.tsx` (L1–48) & `StadiumScene.tsx` (L1–122) | GSAP scroll-driven stadium hero with `"Scroll to hit the six"` hint (`Hero.tsx:155–157`). | Hardcoded `"Date announcing soon"` badge (`Hero.tsx:149–151`); `Countdown` reads `EVENT_DATE` (`null`), displaying `"--"` (`Countdown.tsx:22–31, 42`). |
| `src/components/Intro.tsx` (L1–32) & `PhotoRing.tsx` (L1–174) | `<section id="about">` with `"Cricket fiesta 2K26"` marquee and 7-card 3D `PhotoRing` (`RING_PHOTOS`) with prev/next buttons, swipe, and keyboard arrow controls. | Reads static `RING_PHOTOS` derived from `GALLERY.flat()` (`src/lib/data.ts:33`). |
| `src/components/Stats.tsx` (L1–67) | `<section aria-label="FIT Sixes in numbers">` with GSAP count-up panels on intersection. | Reads static `STATS` (`1000+ Undergraduates`, `50+ Matches`, `30+ Companies`, `src/lib/data.ts:58–62`); no section `id`. |
| `src/components/Gallery.tsx` (L1–65) | `<section id="gallery">` 3-column parallax masonry of 13 static `.webp` photos. | Not linked in `NAV_LINKS`; reads static `GALLERY` (`src/lib/data.ts:10–30`); no lightbox/filtering. |
| `src/components/Winners.tsx` (L1–112) | `<section id="winners">` 3D carousel with prev/next buttons, 5 clickable cards, and 5 pagination dots. | Reads static `WINNERS` (`src/lib/data.ts:37–43`, 2022–2024 only; 2022 men's and 2025 champions absent). |
| `src/components/Partners.tsx` (L1–82) | `<section id="partners">` rotating spotlight ring + 8 logo selector buttons. | Hardcoded `"Our 2025 partners"` (`Partners.tsx:50`); reads static 2025 `PARTNERS` (`src/lib/data.ts:47–56`); `Partner` type lacks `year` and outbound `url`/`href`. |
| `src/components/Cta.tsx` (L1–34) | `<section id="register">` call-to-action banner (`"Bring your squad"`). | `"Register your team"` `<a href="#register">` (`Cta.tsx:25–30`) is a self-referential stub. |
| `src/components/Footer.tsx` (L1–62) | Footer with Union mark, event mark, and 3 external `SOCIALS` links (Facebook, Instagram, TikTok). | Hardcoded `"Design preview, not the live site"` (`Footer.tsx:37`); no contact, rules, or legal links. |
| `src/lib/data.ts` (L1–70) | Central static data store (`EVENT_DATE`, `GALLERY`, `RING_PHOTOS`, `WINNERS`, `PARTNERS`, `STATS`, `NAV_LINKS`). | All arrays and `EVENT_DATE` must become backend-driven (with build/ISR fallback). |
| `next.config.ts` (L1–7) & `package.json` (L1–28) | `reactStrictMode: true` only; `public/images/` contains 30 `.webp` assets (all referenced). | No `images.remotePatterns`, security headers, API proxy/rewrites, or auth/form/validation packages. |

### 2.2 Missing App Router Pages, Special Files & Backend-Backed Flows

| Route / File | Visibility / Auth | Purpose & Backend Dependency |
| :--- | :--- | :--- |
| `src/app/login/page.tsx` (`/login`) | Public (unauthenticated) | Email/password sign-in, redirect to `/dashboard` or `/admin`, link to `/forgot-password` & `/signup`. Replaces `Nav` `#register` stub (`Nav.tsx:81–83`). |
| `src/app/signup/page.tsx` (`/signup`) | Public (unauthenticated) | Captain/user registration, organization type (`University` / `Industry`), email verification trigger. Replaces `Nav` `#register` stub (`Nav.tsx:84–86`). |
| `src/app/verify-email/page.tsx` (`/verify-email`) | Public (token) | Consumes verification token from email link; supports resend verification email. |
| `src/app/forgot-password/page.tsx` (`/forgot-password`) & `/reset-password` | Public (token) | Requests password reset email and sets a new password via one-time token. |
| `src/app/how-to-register/page.tsx` (`/how-to-register`) | Public | Registration guide: eligibility rules, division fees, squad size limits, bank transfer details, deadlines, and FAQ. Replaces `NAV_LINKS` `"How to register"` `#register` stub (`src/lib/data.ts:69`). |
| `src/app/register/page.tsx` (`/register`) | Authenticated (`CAPTAIN` / `USER`) | Multi-step team registration: team metadata, category/division, squad members (6 playing + substitutes), and bank transfer slip upload. Replaces `Cta` `#register` stub (`Cta.tsx:25–30`). |
| `src/app/dashboard/page.tsx` (`/dashboard`) | Authenticated (`CAPTAIN` / `USER`) | Captain portal: view registration state, resubmit rejected/requested-change payment slips, edit squad prior to roster lock, view assigned group/fixtures. |
| `src/app/fixtures/page.tsx` (`/fixtures`) | Public | Group listings, match schedule filterable by division/group/pitch/time, and knockout bracket view. |
| `src/app/scores/page.tsx` (`/scores`) | Public | Live match ticker, detailed innings scorecards, and auto-updated group standings (Played, Won, Lost, Tied/NR, Points, NRR). |
| `src/app/admin/**` (`/admin`, `/admin/teams`, `/admin/payments`, `/admin/matches`, `/admin/cms`, `/admin/config`, `/admin/audit`) | Authenticated (`REVIEWER`, `SCORER`, `ADMIN`) | Role-scoped back office for payment slip verification, team approvals, match scheduling, live score entry, and CMS management (event config, winners, partners, gallery/ring, stats, announcements). |
| `src/app/not-found.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx`, `src/app/loading.tsx` | All | Missing App Router boundary and loading fallback files flagged in audit `#5`. |
| `src/app/api/**` (optional BFF / health / revalidate) | Internal / Proxy | Next.js Route Handlers for cookie-session BFF proxying, webhook/revalidation (`/api/revalidate`), and health checks (`/api/health`) if backend runs as a separate service. |

---

## 3. User Roles & RBAC

### 3.1 Role Definitions
| Role Key | Display Name | Description |
| :--- | :--- | :--- |
| `PUBLIC` | Public Visitor | Unauthenticated visitor browsing landing page, registration guide, fixtures, live scores, winners, gallery, and partners. |
| `CAPTAIN` | Team Captain / Rep | Verified registered user managing one or more teams on behalf of an undergraduate batch/team or industry company. |
| `SCORER` | Match Official / Scorer | Tournament-day official authorized to start matches, update live innings/ball/over scores, and finalize match results. |
| `REVIEWER` | Committee Reviewer / Treasurer | Organizing committee member authorized to inspect payment slips, verify bank references, approve/reject teams, and post announcements. |
| `ADMIN` | Super Admin | Full platform administrator managing event configuration, user roles, brackets/fixtures, CMS collections, overrides, and audit logs. |

### 3.2 Permission Matrix
| Capability | `PUBLIC` | `CAPTAIN` | `SCORER` | `REVIEWER` | `ADMIN` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| View landing page, stats, gallery, winners, partners | Yes | Yes | Yes | Yes | Yes |
| View `/how-to-register`, `/fixtures`, `/scores` | Yes | Yes | Yes | Yes | Yes |
| Register account, verify email, reset password | Yes | Yes | Yes | Yes | Yes |
| Create/edit own draft team & squad (before lock) | No | Yes | No | No | Yes |
| Upload/re-upload payment slip for own team | No | Yes | No | No | Yes |
| View private payment slips & player ID numbers | No | Own team | No | Yes | Yes |
| Approve / reject / request changes on team & slip | No | No | No | Yes | Yes |
| Create/edit groups, fixtures & brackets | No | No | No | Read | Yes |
| Enter/update live match scores & finalize result | No | No | Assigned/All | No | Yes |
| Manage `event_configs` (date, badge, registration window, preview toggle) | No | No | No | Read | Yes |
| Manage CMS (winners, partners, media, stats, announcements) | No | No | No | Announcements | Yes |
| Manage users, assign roles, view `audit_logs` | No | No | No | No | Yes |

---

## 4. Functional Requirements

### 4.1 Authentication & Account Lifecycle
- **FR-AUTH-01 (Sign Up):** Users register with `fullName`, `email`, `phone`, `organizationType` (`UNIVERSITY` | `INDUSTRY`), `organizationName`, and `password` (min 8 chars, complexity rules enforced). New accounts receive the `CAPTAIN` role by default and start with `emailVerifiedAt = null`.
- **FR-AUTH-02 (Email Verification):** On signup, the backend issues a single-use cryptographic verification token (24-hour TTL) and sends a verification email. Unverified users may sign in to view `/dashboard` in read-only state, but **cannot submit** a team registration (`status = PENDING_VERIFICATION`) until email verification completes.
- **FR-AUTH-03 (Login & Sessions):** Users authenticate via email + password. Successful login sets an HTTP-only, Secure, `SameSite=Lax` access/refresh session (or issues rotating refresh token + short-lived JWT) and records `lastLoginAt`.
- **FR-AUTH-04 (Password Reset):** Users request a reset token via email (1-hour TTL, single-use); response is always generic (`200 OK`) to prevent email enumeration. Completing reset revokes all active refresh sessions for that user.
- **FR-AUTH-05 (Role Management):** Only `ADMIN` can promote/demote users to `SCORER`, `REVIEWER`, or `ADMIN`; every role change writes an `audit_logs` entry.

### 4.2 Team & Squad Registration + Payment/Slip Verification
- **FR-REG-01 (Registration Window & Capacity):** Registration creation/submission is gated by `event_configs.registrationOpenAt`, `registrationCloseAt`, and per-division `maxTeams`. If a division reaches capacity, new submissions either enter `WAITLISTED` (if enabled) or are blocked with `409 Conflict`.
- **FR-REG-02 (Divisions & Categories):** Each team registers into a configured division:
  - `MENS_INDUSTRY`
  - `WOMENS_INDUSTRY`
  - `MENS_UNIVERSITY`
  - `WOMENS_UNIVERSITY`
  (Divisions and entry fees are configurable in `event_configs.divisionsConfig` JSON so committee rules can vary by edition without code changes.)
- **FR-REG-03 (Team & Squad Validation):**
  - Team fields: `teamName` (unique within `editionYear` + `division`), `organizationName`, `captainName`, `captainEmail`, `captainPhone`, `viceCaptainPhone`.
  - Squad rules (6-a-side format): minimum **6** players, maximum **8** players (6 playing + up to 2 substitutes; configurable bounds per edition).
  - Player fields: `fullName`, `role` (`BATTER` | `BOWLER` | `ALL_ROUNDER` | `WICKET_KEEPER`), `isCaptain`, `isSubstitute`, `identifierType` (`NIC` | `UNIVERSITY_ID` | `COMPANY_ID`), `identifierNumber`, `jerseyNumber` (optional), `tshirtSize` (optional).
  - Duplicate prevention: A single `identifierNumber` cannot be active in two different `APPROVED` or `PENDING_VERIFICATION` teams within the same division/edition.
- **FR-REG-04 (Squad Lock):** Captains may edit `DRAFT` or `CHANGES_REQUESTED` teams freely. Once `APPROVED`, squad edits are permitted only until `event_configs.squadLockAt`; after `squadLockAt`, only `ADMIN` can apply emergency replacements.
- **FR-REG-05 (Payment & Bank Slip Upload):**
  - Fee amount is derived server-side from the selected division (`feeAmountLkr`).
  - Captain uploads a bank transfer / deposit slip (`image/jpeg`, `image/png`, `image/webp`, or `application/pdf`, max 5 MB) along with `bankName`, `branchOrMethod`, `referenceNumber`, `paidAmountLkr`, and `paidAt`.
  - Uploading a slip and clicking **Submit Registration** transitions team status from `DRAFT` (or `CHANGES_REQUESTED`) to `PENDING_VERIFICATION` and slip status to `PENDING`.
- **FR-REG-06 (Committee Slip Verification):**
  - `REVIEWER` or `ADMIN` opens the verification queue, views the slip via a short-lived signed URL, and selects one of:
    - `APPROVE`: marks `payment_slips.status = VERIFIED`, `teams.status = APPROVED`, sets `approvedAt`, assigns team registration code (e.g., `FS26-MI-014`), and sends confirmation email.
    - `REQUEST_CHANGES`: marks slip `REJECTED` (or `NEEDS_CLARIFICATION`), transitions `teams.status = CHANGES_REQUESTED` with mandatory `reviewNotes`, and notifies captain to update squad or re-upload slip.
    - `REJECT`: marks `teams.status = REJECTED` with mandatory `reviewNotes` and releases slot capacity.
- **FR-REG-07 (How-to-Register Guide Content):** Backend exposes structured registration rules, bank account instructions, fee schedule, contact numbers, and FAQs for `/how-to-register`.

### 4.3 Event Config & Countdown
- **FR-CFG-01 (Dynamic `EVENT_DATE`):** Replaces `EVENT_DATE: string | null = null` in `src/lib/data.ts:5`. Stores `eventStartAt` as an ISO-8601 timestamp with explicit offset (default display timezone `Asia/Colombo`, `+05:30`) or `null` when unannounced.
- **FR-CFG-02 (Hero Badge & Countdown Behavior):**
  - Replaces hardcoded `"Date announcing soon"` in `src/components/Hero.tsx:149–151` with `heroBadgeText` (e.g., `"Date announcing soon"` when `eventStartAt` is `null`, or `"20 December 2026 • UoM Grounds"` once confirmed).
  - `Countdown.tsx` continues rendering `"--"` when `eventStartAt` is `null`, and ticks down to `eventStartAt` when set.
- **FR-CFG-03 (Preview Mode & Footer Notice):** Stores `isPreviewMode: boolean` and `previewNoticeText: string` so `"Design preview, not the live site"` (`src/components/Footer.tsx:37`) can be toggled off via CMS upon production launch without a deployment.
- **FR-CFG-04 (Edition Metadata):** Stores `editionYear` (e.g., `2026`), `partnerSectionTitle` (fixing stale `"Our 2025 partners"` in `src/components/Partners.tsx:50`), `venueName`, `venueMapUrl`, and `contactEmail` / `contactPhone`.

### 4.4 Fixtures, Groups & Live Scoring
- **FR-MCH-01 (Groups & Brackets):** `ADMIN` creates groups per division (e.g., Group A, Group B) and assigns `APPROVED` teams, or creates knockout stages (`QUARTER_FINAL`, `SEMI_FINAL`, `THIRD_PLACE`, `FINAL`).
- **FR-MCH-02 (Match Scheduling):** Matches have `matchNumber`, `division`, `stage` (`GROUP` | `KNOCKOUT`), `groupId` (nullable), `pitchName` (e.g., `"Pitch 1"`, `"Pitch 2"`), `scheduledStartAt`, `oversPerInnings` (default `5` or `6` per FIT Sixes rules, configurable), `teamAId`, `teamBId` (nullable until knockout qualifiers are determined), and `status` (`SCHEDULED` | `TOSS` | `LIVE` | `INNINGS_BREAK` | `COMPLETED` | `ABANDONED` | `WALKOVER`).
- **FR-MCH-03 (Live Scoring):** `SCORER` or `ADMIN` updates match toss (`tossWinnerTeamId`, `tossDecision`), innings totals (`runs`, `wickets`, `oversBowled`, `ballsBowled`, `extras`, `isCompleted`), and optional commentary/highlight note. Optimistic concurrency (`version` column) prevents simultaneous scorer overwrites.
- **FR-MCH-04 (Standings & NRR Calculation):** Whenever a `GROUP` match transitions to `COMPLETED` (or `ABANDONED` / `WALKOVER`), the backend atomically recalculates `group_standings` for both teams: `played`, `won`, `lost`, `tied`, `noResult`, `points`, `runsFor`, `oversFaced`, `runsAgainst`, `oversBowled`, and `netRunRate`.
- **FR-MCH-05 (Live Feed):** Public `/scores` page receives updates via Server-Sent Events (`GET /api/v1/matches/live/stream`) with graceful HTTP polling fallback (`GET /api/v1/matches?status=LIVE`).

### 4.5 Winners Archive
- **FR-WIN-01 (Archive CRUD):** Replaces `WINNERS` in `src/lib/data.ts:37–43`. Supports creating, editing, reordering (`sortOrder`), and publishing past champions with `editionYear`, `division` (`MENS` | `WOMENS`), `title` (e.g., `"2024 men's champions"`), `teamName` (e.g., `"Revocare Solutions"`), `imageUrl`, `runnerUpTeamName` (optional), and `isPublished`.
- **FR-WIN-02 (Missing Editions Backfill):** Schema and CMS explicitly support adding missing historical records (e.g., `2022` men's champions and `2025` men's/women's champions noted in audit `#5`).

### 4.6 Partners / Sponsors CMS
- **FR-PTR-01 (Sponsor Management):** Replaces `PARTNERS` in `src/lib/data.ts:47–56`. Each partner record stores `name`, `tier` (`PLATINUM` | `GOLD` | `SILVER` | `BRONZE` | `MEDIA` | `OTHER`), `editionYear`, `logoUrl`, `websiteUrl` (nullable, fixing missing outbound URL in `Partner` type), `darkBackground` (maps to `Partner.dark` used in `Partners.tsx:43, 72`), `sortOrder`, and `isPublished`.
- **FR-PTR-02 (Edition Scoping):** Public endpoint defaults to active `event_configs.partnerDisplayYear` (e.g., `2026` once 2K26 partners are onboarded, or `2025` prior) and returns the section label dynamically so `"Our 2025 partners"` (`Partners.tsx:50`) is never stale.

### 4.7 Media Gallery & PhotoRing CMS
- **FR-MED-01 (Gallery & 3D Ring Management):** Replaces `GALLERY` (`src/lib/data.ts:10–30`) and `RING_PHOTOS` (`src/lib/data.ts:33`). Each `media_assets` item stores `imageUrl`, `altText`, `caption` (optional), `editionYear`, `galleryColumn` (`1` | `2` | `3`, preserving the 3-column staggered parallax layout in `Gallery.tsx:45–61`), `galleryOrder`, `showInRing` (`boolean`), `ringOrder` (`integer`, targeting 7 active cards for `PhotoRing.tsx`), and `isPublished`.
- **FR-MED-02 (Asset Optimization):** Uploaded gallery images are converted/stored as `.webp` (preserving aspect ratio / `3:4` gallery crop compatibility) with dimensions (`width`, `height`) recorded for layout stability.

### 4.8 Stats & Announcements
- **FR-STA-01 (Hero/Section Stats):** Replaces `STATS` (`src/lib/data.ts:58–62`). Each stat item has `label` (e.g., `"Undergraduates"`, `"Matches"`, `"Companies"`), `value` (numeric), `suffix` (default `"+"` matching `Stats.tsx:7`), `backgroundImageUrl`, `mode` (`MANUAL` | `AUTO_COMPUTED`), `computedSource` (nullable: `PARTICIPANTS` | `MATCHES` | `ORGANIZATIONS`), `sortOrder`, and `isPublished`. In `AUTO_COMPUTED` mode, the backend computes live counts from `players`, `matches`, and distinct `teams.organizationName` while keeping a manual override option.
- **FR-ANN-01 (Announcements & Rules):** Supports publishing tournament announcements (e.g., weather delays, fixture releases, registration extensions) shown on `/dashboard`, `/fixtures`, and an optional landing banner, plus structured markdown/sections for `/how-to-register`.

---

## 5. Data Model & Database Schema

**Database Engine:** PostgreSQL 16+  
**Conventions:** `UUID` primary keys (`gen_random_uuid()`), `TIMESTAMPTZ` for all timestamps (UTC stored, serialized with offset where needed), `snake_case` columns.

### 5.1 Entity-Relationship Overview
- `users` 1—N `sessions`, 1—N `email_tokens`, 1—N `teams` (as `captain_user_id`)
- `teams` 1—N `players`, 1—N `payment_slips`, N—1 `groups`
- `groups` 1—N `group_standings`, 1—N `matches`
- `matches` 1—N `match_innings`, references `teams` (`team_a_id`, `team_b_id`, `winner_team_id`, `toss_winner_team_id`)
- Standalone CMS & Config tables: `event_configs`, `winners`, `partners`, `media_assets`, `site_stats`, `announcements`
- Governance: `audit_logs` referencing `users` (`actor_user_id`)

### 5.2 Table Specifications

#### `users`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | PK, default `gen_random_uuid()` |
| `email` | `CITEXT` (or `VARCHAR(255)`) | `NOT NULL`, `UNIQUE` (case-insensitive) |
| `password_hash` | `TEXT` | `NOT NULL` (Argon2id) |
| `full_name` | `VARCHAR(120)` | `NOT NULL` |
| `phone` | `VARCHAR(30)` | `NOT NULL` |
| `organization_type` | `VARCHAR(20)` | `NOT NULL`, `CHECK (organization_type IN ('UNIVERSITY', 'INDUSTRY', 'INTERNAL'))` |
| `organization_name` | `VARCHAR(150)` | `NOT NULL` |
| `role` | `VARCHAR(20)` | `NOT NULL`, default `'CAPTAIN'`, `CHECK (role IN ('CAPTAIN', 'SCORER', 'REVIEWER', 'ADMIN'))` |
| `email_verified_at` | `TIMESTAMPTZ` | Nullable |
| `is_active` | `BOOLEAN` | `NOT NULL`, default `true` |
| `last_login_at` | `TIMESTAMPTZ` | Nullable |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |

**Indexes:** `UNIQUE (email)`, `INDEX (role, is_active)`.

#### `sessions`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `user_id` | `UUID` | FK -> `users(id)` `ON DELETE CASCADE`, `NOT NULL` |
| `refresh_token_hash` | `TEXT` | `NOT NULL`, `UNIQUE` |
| `user_agent` | `TEXT` | Nullable |
| `ip_address` | `INET` | Nullable |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL` |
| `revoked_at` | `TIMESTAMPTZ` | Nullable |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |

**Indexes:** `INDEX (user_id, expires_at)`.

#### `email_tokens`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `user_id` | `UUID` | FK -> `users(id)` `ON DELETE CASCADE`, `NOT NULL` |
| `purpose` | `VARCHAR(30)` | `NOT NULL`, `CHECK (purpose IN ('EMAIL_VERIFY', 'PASSWORD_RESET'))` |
| `token_hash` | `TEXT` | `NOT NULL`, `UNIQUE` |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL` |
| `consumed_at` | `TIMESTAMPTZ` | Nullable |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |

**Indexes:** `INDEX (user_id, purpose, expires_at)`.

#### `event_configs`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `edition_year` | `SMALLINT` | `NOT NULL`, `UNIQUE` (e.g., `2026`) |
| `event_name` | `VARCHAR(120)` | `NOT NULL` (e.g., `"FIT Sixes 2K26"`) |
| `event_start_at` | `TIMESTAMPTZ` | Nullable (`null` -> `"--"` countdown) |
| `timezone` | `VARCHAR(40)` | `NOT NULL`, default `'Asia/Colombo'` |
| `hero_badge_text` | `VARCHAR(80)` | `NOT NULL`, default `'Date announcing soon'` |
| `is_preview_mode` | `BOOLEAN` | `NOT NULL`, default `false` |
| `preview_notice_text` | `VARCHAR(120)` | `NOT NULL`, default `'Design preview, not the live site'` |
| `registration_open_at` | `TIMESTAMPTZ` | Nullable |
| `registration_close_at` | `TIMESTAMPTZ` | Nullable |
| `squad_lock_at` | `TIMESTAMPTZ` | Nullable |
| `partner_section_label` | `VARCHAR(80)` | `NOT NULL`, default `'Our 2026 partners'` |
| `partner_display_year` | `SMALLINT` | `NOT NULL`, default `2026` |
| `venue_name` | `VARCHAR(160)` | Nullable |
| `venue_map_url` | `TEXT` | Nullable |
| `contact_email` | `VARCHAR(255)` | Nullable |
| `contact_phone` | `VARCHAR(30)` | Nullable |
| `divisions_config` | `JSONB` | `NOT NULL` (fee, maxTeams, minSquad, maxSquad, oversPerInnings per division) |
| `how_to_register_md` | `TEXT` | `NOT NULL`, default `''` (steps, rules, bank details for `/how-to-register`) |
| `is_active` | `BOOLEAN` | `NOT NULL`, default `true` |
| `updated_by` | `UUID` | FK -> `users(id)` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |

**Indexes:** `UNIQUE (edition_year)`, partial `UNIQUE (is_active) WHERE is_active = true`.

#### `teams`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `edition_year` | `SMALLINT` | `NOT NULL`, default `2026` |
| `registration_code` | `VARCHAR(24)` | `UNIQUE`, nullable until approved (e.g., `FS26-MI-001`) |
| `captain_user_id` | `UUID` | FK -> `users(id)`, `NOT NULL` |
| `division` | `VARCHAR(30)` | `NOT NULL`, `CHECK (division IN ('MENS_INDUSTRY', 'WOMENS_INDUSTRY', 'MENS_UNIVERSITY', 'WOMENS_UNIVERSITY'))` |
| `team_name` | `VARCHAR(100)` | `NOT NULL` |
| `organization_name` | `VARCHAR(150)` | `NOT NULL` |
| `captain_name` | `VARCHAR(120)` | `NOT NULL` |
| `captain_email` | `VARCHAR(255)` | `NOT NULL` |
| `captain_phone` | `VARCHAR(30)` | `NOT NULL` |
| `vice_captain_phone` | `VARCHAR(30)` | Nullable |
| `status` | `VARCHAR(30)` | `NOT NULL`, default `'DRAFT'`, `CHECK (status IN ('DRAFT', 'PENDING_VERIFICATION', 'CHANGES_REQUESTED', 'APPROVED', 'WAITLISTED', 'REJECTED', 'WITHDRAWN'))` |
| `fee_amount_lkr` | `INTEGER` | `NOT NULL`, `CHECK (fee_amount_lkr >= 0)` |
| `review_notes` | `TEXT` | Nullable |
| `reviewed_by` | `UUID` | FK -> `users(id)`, nullable |
| `reviewed_at` | `TIMESTAMPTZ` | Nullable |
| `submitted_at` | `TIMESTAMPTZ` | Nullable |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |

**Indexes:** `UNIQUE (edition_year, division, lower(team_name))` where `status <> 'WITHDRAWN'`, `INDEX (captain_user_id)`, `INDEX (edition_year, status, division)`.

#### `players`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `team_id` | `UUID` | FK -> `teams(id)` `ON DELETE CASCADE`, `NOT NULL` |
| `full_name` | `VARCHAR(120)` | `NOT NULL` |
| `role` | `VARCHAR(20)` | `NOT NULL`, `CHECK (role IN ('BATTER', 'BOWLER', 'ALL_ROUNDER', 'WICKET_KEEPER'))` |
| `is_captain` | `BOOLEAN` | `NOT NULL`, default `false` |
| `is_substitute` | `BOOLEAN` | `NOT NULL`, default `false` |
| `identifier_type` | `VARCHAR(20)` | `NOT NULL`, `CHECK (identifier_type IN ('NIC', 'UNIVERSITY_ID', 'COMPANY_ID'))` |
| `identifier_number` | `VARCHAR(40)` | `NOT NULL` |
| `jersey_number` | `SMALLINT` | Nullable |
| `tshirt_size` | `VARCHAR(8)` | Nullable (`XS`, `S`, `M`, `L`, `XL`, `XXL`) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |

**Indexes:** `INDEX (team_id)`, `INDEX (identifier_number)`.

#### `payment_slips`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `team_id` | `UUID` | FK -> `teams(id)` `ON DELETE CASCADE`, `NOT NULL` |
| `uploaded_by` | `UUID` | FK -> `users(id)`, `NOT NULL` |
| `file_key` | `TEXT` | `NOT NULL` (private object storage key) |
| `file_mime_type` | `VARCHAR(80)` | `NOT NULL` |
| `file_size_bytes` | `INTEGER` | `NOT NULL` |
| `bank_name` | `VARCHAR(100)` | `NOT NULL` |
| `payment_method` | `VARCHAR(40)` | `NOT NULL` (`BANK_TRANSFER`, `CASH_DEPOSIT`, `ONLINE_TRANSFER`) |
| `reference_number` | `VARCHAR(100)` | `NOT NULL` |
| `paid_amount_lkr` | `INTEGER` | `NOT NULL`, `CHECK (paid_amount_lkr > 0)` |
| `paid_at` | `TIMESTAMPTZ` | `NOT NULL` |
| `status` | `VARCHAR(20)` | `NOT NULL`, default `'PENDING'`, `CHECK (status IN ('PENDING', 'VERIFIED', 'REJECTED'))` |
| `reviewer_notes` | `TEXT` | Nullable |
| `reviewed_by` | `UUID` | FK -> `users(id)`, nullable |
| `reviewed_at` | `TIMESTAMPTZ` | Nullable |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |

**Indexes:** `INDEX (team_id, created_at DESC)`, `INDEX (status, created_at ASC)`, `INDEX (reference_number)`.

#### `groups`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `edition_year` | `SMALLINT` | `NOT NULL` |
| `division` | `VARCHAR(30)` | `NOT NULL` |
| `name` | `VARCHAR(40)` | `NOT NULL` (e.g., `"Group A"`) |
| `sort_order` | `SMALLINT` | `NOT NULL`, default `0` |

**Indexes:** `UNIQUE (edition_year, division, name)`.

#### `group_standings`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `group_id` | `UUID` | FK -> `groups(id)` `ON DELETE CASCADE`, `NOT NULL` |
| `team_id` | `UUID` | FK -> `teams(id)` `ON DELETE CASCADE`, `NOT NULL` |
| `played` | `SMALLINT` | `NOT NULL`, default `0` |
| `won` | `SMALLINT` | `NOT NULL`, default `0` |
| `lost` | `SMALLINT` | `NOT NULL`, default `0` |
| `tied` | `SMALLINT` | `NOT NULL`, default `0` |
| `no_result` | `SMALLINT` | `NOT NULL`, default `0` |
| `points` | `SMALLINT` | `NOT NULL`, default `0` |
| `runs_for` | `INTEGER` | `NOT NULL`, default `0` |
| `balls_faced` | `INTEGER` | `NOT NULL`, default `0` |
| `runs_against` | `INTEGER` | `NOT NULL`, default `0` |
| `balls_bowled` | `INTEGER` | `NOT NULL`, default `0` |
| `net_run_rate` | `NUMERIC(6,3)` | `NOT NULL`, default `0.000` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |

**Indexes:** `UNIQUE (group_id, team_id)`, `INDEX (group_id, points DESC, net_run_rate DESC)`.

#### `matches`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `edition_year` | `SMALLINT` | `NOT NULL` |
| `match_number` | `SMALLINT` | `NOT NULL` |
| `division` | `VARCHAR(30)` | `NOT NULL` |
| `stage` | `VARCHAR(25)` | `NOT NULL`, `CHECK (stage IN ('GROUP', 'ROUND_OF_16', 'QUARTER_FINAL', 'SEMI_FINAL', 'THIRD_PLACE', 'FINAL'))` |
| `group_id` | `UUID` | FK -> `groups(id)` `ON DELETE SET NULL`, nullable |
| `pitch_name` | `VARCHAR(50)` | `NOT NULL` |
| `scheduled_start_at` | `TIMESTAMPTZ` | `NOT NULL` |
| `overs_per_innings` | `SMALLINT` | `NOT NULL`, default `5` |
| `team_a_id` | `UUID` | FK -> `teams(id)`, nullable (for TBD knockouts) |
| `team_b_id` | `UUID` | FK -> `teams(id)`, nullable |
| `team_a_placeholder` | `VARCHAR(60)` | Nullable (e.g., `"Winner Group A"`) |
| `team_b_placeholder` | `VARCHAR(60)` | Nullable |
| `toss_winner_team_id` | `UUID` | FK -> `teams(id)`, nullable |
| `toss_decision` | `VARCHAR(10)` | Nullable, `CHECK (toss_decision IN ('BAT', 'BOWL'))` |
| `status` | `VARCHAR(20)` | `NOT NULL`, default `'SCHEDULED'`, `CHECK (status IN ('SCHEDULED', 'TOSS', 'LIVE', 'INNINGS_BREAK', 'COMPLETED', 'ABANDONED', 'WALKOVER'))` |
| `winner_team_id` | `UUID` | FK -> `teams(id)`, nullable |
| `result_summary` | `VARCHAR(160)` | Nullable (e.g., `"Revocare won by 14 runs"`) |
| `scorer_user_id` | `UUID` | FK -> `users(id)`, nullable |
| `version` | `INTEGER` | `NOT NULL`, default `1` (optimistic locking) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |

**Indexes:** `UNIQUE (edition_year, match_number)`, `INDEX (edition_year, status, scheduled_start_at)`, `INDEX (division, stage)`.

#### `match_innings`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `match_id` | `UUID` | FK -> `matches(id)` `ON DELETE CASCADE`, `NOT NULL` |
| `innings_number` | `SMALLINT` | `NOT NULL`, `CHECK (innings_number IN (1, 2))` |
| `batting_team_id` | `UUID` | FK -> `teams(id)`, `NOT NULL` |
| `bowling_team_id` | `UUID` | FK -> `teams(id)`, `NOT NULL` |
| `runs` | `SMALLINT` | `NOT NULL`, default `0` |
| `wickets` | `SMALLINT` | `NOT NULL`, default `0` |
| `balls_bowled` | `SMALLINT` | `NOT NULL`, default `0` (displayed as `overs.balls`) |
| `extras` | `SMALLINT` | `NOT NULL`, default `0` |
| `is_all_out` | `BOOLEAN` | `NOT NULL`, default `false` |
| `is_completed` | `BOOLEAN` | `NOT NULL`, default `false` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |

**Indexes:** `UNIQUE (match_id, innings_number)`.

#### `winners`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `edition_year` | `SMALLINT` | `NOT NULL` |
| `division` | `VARCHAR(30)` | `NOT NULL` |
| `title` | `VARCHAR(100)` | `NOT NULL` (e.g., `"2024 men's champions"`) |
| `team_name` | `VARCHAR(120)` | `NOT NULL` |
| `runner_up_team_name` | `VARCHAR(120)` | Nullable |
| `image_url` | `TEXT` | `NOT NULL` |
| `sort_order` | `SMALLINT` | `NOT NULL`, default `0` |
| `is_published` | `BOOLEAN` | `NOT NULL`, default `true` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |

**Indexes:** `INDEX (is_published, sort_order ASC, edition_year DESC)`.

#### `partners`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `edition_year` | `SMALLINT` | `NOT NULL` |
| `name` | `VARCHAR(120)` | `NOT NULL` |
| `tier` | `VARCHAR(30)` | `NOT NULL` (`PLATINUM`, `GOLD`, `SILVER`, `BRONZE`, `MEDIA`, `OTHER`) |
| `logo_url` | `TEXT` | `NOT NULL` |
| `website_url` | `TEXT` | Nullable |
| `dark_background` | `BOOLEAN` | `NOT NULL`, default `false` (maps to `Partner.dark`) |
| `sort_order` | `SMALLINT` | `NOT NULL`, default `0` |
| `is_published` | `BOOLEAN` | `NOT NULL`, default `true` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |

**Indexes:** `INDEX (edition_year, is_published, sort_order ASC)`.

#### `media_assets`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `edition_year` | `SMALLINT` | `NOT NULL`, default `2026` |
| `image_url` | `TEXT` | `NOT NULL` |
| `alt_text` | `VARCHAR(180)` | `NOT NULL` |
| `gallery_column` | `SMALLINT` | `NOT NULL`, `CHECK (gallery_column IN (1, 2, 3))` |
| `gallery_order` | `SMALLINT` | `NOT NULL`, default `0` |
| `show_in_ring` | `BOOLEAN` | `NOT NULL`, default `false` |
| `ring_order` | `SMALLINT` | Nullable |
| `width` | `INTEGER` | Nullable |
| `height` | `INTEGER` | Nullable |
| `is_published` | `BOOLEAN` | `NOT NULL`, default `true` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |

**Indexes:** `INDEX (is_published, gallery_column, gallery_order)`, partial `INDEX (ring_order) WHERE is_published = true AND show_in_ring = true`.

#### `site_stats`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `key` | `VARCHAR(40)` | `NOT NULL`, `UNIQUE` (`undergraduates`, `matches`, `companies`) |
| `label` | `VARCHAR(60)` | `NOT NULL` |
| `manual_value` | `INTEGER` | `NOT NULL` |
| `suffix` | `VARCHAR(8)` | `NOT NULL`, default `'+'` |
| `background_image_url` | `TEXT` | `NOT NULL` |
| `mode` | `VARCHAR(20)` | `NOT NULL`, default `'MANUAL'`, `CHECK (mode IN ('MANUAL', 'AUTO_COMPUTED'))` |
| `computed_source` | `VARCHAR(30)` | Nullable (`PARTICIPANTS`, `MATCHES`, `ORGANIZATIONS`) |
| `sort_order` | `SMALLINT` | `NOT NULL`, default `0` |
| `is_published` | `BOOLEAN` | `NOT NULL`, default `true` |

#### `announcements`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `title` | `VARCHAR(140)` | `NOT NULL` |
| `body` | `TEXT` | `NOT NULL` |
| `severity` | `VARCHAR(20)` | `NOT NULL`, default `'INFO'`, `CHECK (severity IN ('INFO', 'WARNING', 'URGENT'))` |
| `target_audience` | `VARCHAR(20)` | `NOT NULL`, default `'ALL'`, `CHECK (target_audience IN ('ALL', 'CAPTAINS', 'PUBLIC'))` |
| `is_pinned` | `BOOLEAN` | `NOT NULL`, default `false` |
| `published_at` | `TIMESTAMPTZ` | Nullable |
| `expires_at` | `TIMESTAMPTZ` | Nullable |
| `created_by` | `UUID` | FK -> `users(id)`, `NOT NULL` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |

#### `audit_logs`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `actor_user_id` | `UUID` | FK -> `users(id)`, nullable (system actions) |
| `action` | `VARCHAR(60)` | `NOT NULL` (e.g., `SLIP_VERIFIED`, `TEAM_APPROVED`, `SCORE_UPDATED`, `CONFIG_UPDATED`) |
| `entity_type` | `VARCHAR(40)` | `NOT NULL` |
| `entity_id` | `UUID` | `NOT NULL` |
| `before_state` | `JSONB` | Nullable |
| `after_state` | `JSONB` | Nullable |
| `ip_address` | `INET` | Nullable |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, default `now()` |

**Indexes:** `INDEX (entity_type, entity_id, created_at DESC)`, `INDEX (actor_user_id, created_at DESC)`.

---

## 6. REST API Specification

### 6.1 Conventions, Envelopes & Error Format
- **Base URL:** `/api/v1` (all JSON payloads use `camelCase`).
- **Authentication:** HTTP-only cookie `fs_access` (or `Authorization: Bearer <token>` for API clients) + `fs_refresh` cookie for `/auth/refresh`.
- **Standard Success Envelope:**
  ```json
  {
    "data": { },
    "meta": { "requestId": "req_01J...", "timestamp": "2026-11-28T10:45:00+05:30" }
  }
  ```
- **Paginated List Envelope:**
  Query params: `?page=1&limit=20&sort=createdAt:desc`.
  ```json
  {
    "data": [],
    "pagination": { "page": 1, "limit": 20, "total": 64, "totalPages": 4 },
    "meta": { "requestId": "req_01J..." }
  }
  ```
- **Standard Error Envelope:**
  ```json
  {
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Squad must contain between 6 and 8 players before submission.",
      "details": [{ "field": "players", "issue": "MIN_PLAYERS_NOT_MET" }],
      "requestId": "req_01J..."
    }
  }
  ```
- **Standard HTTP Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict` (duplicate team/player ID, division full, optimistic lock mismatch), `413 Payload Too Large`, `422 Unprocessable Entity`, `429 Too Many Requests`, `500 Internal Server Error`.

### 6.2 Endpoint Catalog

#### A. Health & Auth (`/api/v1/auth/*`)
| Method & Path | Auth | Purpose |
| :--- | :--- | :--- |
| `GET /api/v1/health` | Public | Liveness & DB connectivity probe. |
| `POST /api/v1/auth/signup` | Public | Create user (`CAPTAIN`) & send verification email. |
| `POST /api/v1/auth/login` | Public | Authenticate credentials & set HTTP-only session cookies. |
| `POST /api/v1/auth/refresh` | Cookie | Rotate refresh token & issue fresh access cookie. |
| `POST /api/v1/auth/logout` | Auth | Revoke current refresh session & clear cookies. |
| `POST /api/v1/auth/verify-email` | Public | Confirm email with `{ token }`. |
| `POST /api/v1/auth/resend-verification` | Auth | Re-send verification email (rate-limited). |
| `POST /api/v1/auth/forgot-password` | Public | Trigger reset email for `{ email }`. |
| `POST /api/v1/auth/reset-password` | Public | Reset password with `{ token, newPassword }`. |
| `GET /api/v1/auth/me` | Auth | Return current authenticated user profile & role. |

#### B. Public Content & Landing Aggregation (`/api/v1/public/*`)
| Method & Path | Auth | Purpose |
| :--- | :--- | :--- |
| `GET /api/v1/public/landing` | Public | Single SSR/ISR payload returning `eventConfig`, `stats`, `gallery` (3 columns), `ringPhotos` (ordered), `winners`, `partners` (+ `partnerSectionLabel`), and pinned `announcements`. |
| `GET /api/v1/public/event-config` | Public | Active edition config (`eventStartAt`, `heroBadgeText`, registration dates, `isPreviewMode`, divisions). |
| `GET /api/v1/public/how-to-register` | Public | Structured registration steps, division fees/capacity, bank details, and rules markdown. |
| `GET /api/v1/public/winners` | Public | Paginated winners archive (`?year=&division=`). |
| `GET /api/v1/public/partners` | Public | Partners list (`?year=`). |
| `GET /api/v1/public/media` | Public | Gallery & ring photos (`?ringOnly=true`). |
| `GET /api/v1/public/announcements` | Public | Active announcements (`?audience=PUBLIC`). |

#### C. Captain Registration & Squad Portal (`/api/v1/teams/*`)
| Method & Path | Auth | Purpose |
| :--- | :--- | :--- |
| `GET /api/v1/teams/my` | `CAPTAIN` | List teams owned by authenticated captain, including players & latest slip status. |
| `POST /api/v1/teams` | `CAPTAIN` | Create a new `DRAFT` team in a division. |
| `GET /api/v1/teams/:teamId` | Owner / `REVIEWER` / `ADMIN` | Fetch team details, players, and payment slips. |
| `PATCH /api/v1/teams/:teamId` | Owner / `ADMIN` | Update team metadata (allowed in `DRAFT` or `CHANGES_REQUESTED`). |
| `PUT /api/v1/teams/:teamId/players` | Owner / `ADMIN` | Replace/upsert full squad (validates 6–8 players, 1 captain, unique IDs). |
| `POST /api/v1/teams/:teamId/payment-slips` | Owner / `ADMIN` | Multipart upload or attach presigned slip key + bank transfer metadata. |
| `POST /api/v1/teams/:teamId/submit` | Owner | Validates email verified, squad bounds, and >=1 slip; transitions to `PENDING_VERIFICATION`. |
| `GET /api/v1/payment-slips/:slipId/download-url` | Owner / `REVIEWER` / `ADMIN` | Returns short-lived (60s) signed URL to inspect uploaded slip safely. |

#### D. Fixtures, Standings & Live Scoring (`/api/v1/matches/*`, `/api/v1/groups/*`)
| Method & Path | Auth | Purpose |
| :--- | :--- | :--- |
| `GET /api/v1/groups` | Public | Groups with assigned teams and computed `group_standings` (`?division=&year=`). |
| `GET /api/v1/matches` | Public | Filterable fixtures (`?division=&groupId=&status=&pitch=&date=`). |
| `GET /api/v1/matches/:matchId` | Public | Match details with both innings scorecards. |
| `GET /api/v1/matches/live/stream` | Public | SSE stream emitting live score/status deltas for `/scores`. |
| `PATCH /api/v1/matches/:matchId/score` | `SCORER` / `ADMIN` | Update toss, match `status`, innings runs/wickets/balls/extras, and `version`. |
| `POST /api/v1/matches/:matchId/finalize` | `SCORER` / `ADMIN` | Complete match, set `winnerTeamId` & `resultSummary`, and atomically recompute standings. |

#### E. Admin & Committee Verification (`/api/v1/admin/*`)
| Method & Path | Auth | Purpose |
| :--- | :--- | :--- |
| `GET /api/v1/admin/teams` | `REVIEWER` / `ADMIN` | Filterable team queue (`?status=&division=&search=&page=`). |
| `POST /api/v1/admin/teams/:teamId/review` | `REVIEWER` / `ADMIN` | Approve, request changes, waitlist, or reject a team + latest slip. |
| `PUT /api/v1/admin/event-config` | `ADMIN` | Update `eventStartAt`, `heroBadgeText`, `isPreviewMode`, `partnerDisplayYear`, registration window, and rules. |
| `POST /api/v1/admin/groups` & `POST /api/v1/admin/groups/:groupId/teams` | `ADMIN` | Create groups and assign approved teams. |
| `POST /api/v1/admin/matches` & `PATCH /api/v1/admin/matches/:matchId` | `ADMIN` | Create/edit fixture schedule, pitch, and scorer assignment. |
| `POST/PATCH/DELETE /api/v1/admin/winners` | `ADMIN` | Manage winners archive records & ordering. |
| `POST/PATCH/DELETE /api/v1/admin/partners` | `ADMIN` | Manage partners, tiers, `darkBackground`, and `websiteUrl`. |
| `POST/PATCH/DELETE /api/v1/admin/media` | `ADMIN` | Upload/curate gallery columns (`1..3`) and `PhotoRing` items (`showInRing`, `ringOrder`). |
| `PATCH /api/v1/admin/stats/:statId` | `ADMIN` | Configure manual value or `AUTO_COMPUTED` mode for stats panels. |
| `POST/PATCH/DELETE /api/v1/admin/announcements` | `REVIEWER` / `ADMIN` | Publish/unpublish announcements. |
| `PATCH /api/v1/admin/users/:userId/role` | `ADMIN` | Assign `SCORER`, `REVIEWER`, `ADMIN`, or `CAPTAIN` role. |
| `GET /api/v1/admin/audit-logs` | `ADMIN` | Paginated immutable audit log viewer (`?actorId=&entityType=&action=`). |

### 6.3 Example Payloads

#### `GET /api/v1/public/landing` (Response `200 OK`)
```json
{
  "data": {
    "eventConfig": {
      "editionYear": 2026,
      "eventName": "FIT Sixes 2K26",
      "eventStartAt": null,
      "timezone": "Asia/Colombo",
      "heroBadgeText": "Date announcing soon",
      "isPreviewMode": false,
      "previewNoticeText": "Design preview, not the live site",
      "partnerSectionLabel": "Our 2026 partners",
      "registrationOpen": true
    },
    "stats": [
      { "key": "undergraduates", "value": 1000, "suffix": "+", "label": "Undergraduates", "bg": "https://cdn.fitsixes.lk/media/team-walk.webp" }
    ],
    "gallery": [
      [{ "id": "...", "src": "https://cdn.fitsixes.lk/media/high-five.webp", "alt": "Players high-fiving" }],
      [],
      []
    ],
    "ringPhotos": [
      { "id": "...", "src": "https://cdn.fitsixes.lk/media/high-five.webp", "alt": "Players high-fiving" }
    ],
    "winners": [
      { "id": "...", "editionYear": 2024, "division": "MENS_INDUSTRY", "img": "https://cdn.fitsixes.lk/winners/2024-men.webp", "title": "2024 men's champions", "team": "Revocare Solutions" }
    ],
    "partners": [
      { "id": "...", "name": "Cloud Solutions International", "logo": "https://cdn.fitsixes.lk/partners/csi.webp", "tier": "Platinum", "dark": false, "websiteUrl": "https://example.com" }
    ],
    "announcements": []
  }
}
```

#### `POST /api/v1/admin/teams/:teamId/review` (Request & `200 OK`)
```json
// Request
{
  "decision": "APPROVE",
  "slipId": "a4c1d9e0-1234-4b5a-9cde-112233445566",
  "notes": "Verified BOC ref #8849201 for LKR 25,000."
}
```
```json
// Response
{
  "data": {
    "teamId": "d9f0...",
    "registrationCode": "FS26-MI-014",
    "status": "APPROVED",
    "slipStatus": "VERIFIED",
    "reviewedAt": "2026-11-28T11:15:00+05:30"
  }
}
```

---

## 7. Non-Functional Requirements

### 7.1 Security & Privacy
- **Password & Token Security:** Hash passwords with Argon2id (fallback bcrypt cost >= 12); store only SHA-256 hashes of refresh tokens and `email_tokens` in DB.
- **Transport & Cookies:** Enforce TLS 1.2+; auth cookies use `HttpOnly`, `Secure`, `SameSite=Lax` (`SameSite=Strict` on sensitive admin routes or explicit CSRF double-submit header for state-changing requests).
- **Authorization:** Enforce server-side RBAC + resource ownership checks on every endpoint (captains can never read/edit another team's players or payment slips).
- **PII Protection:** Player `identifierNumber` (NIC / ID) and `payment_slips` must never appear in public endpoints or unauthenticated caches. Payment slips reside in a **private** object storage bucket accessed exclusively via 60-second pre-signed URLs.
- **Validation & Headers:** Strict schema validation (e.g., Zod) on all payloads; configure `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: strict-origin-when-cross-origin`.

### 7.2 File Uploads & Media Pipeline
- **Allowed Types & Sizes:**
  - Payment slips: `image/jpeg`, `image/png`, `image/webp`, `application/pdf`; max **5 MB**.
  - CMS Gallery / Winners / Partners: `image/jpeg`, `image/png`, `image/webp` (plus `image/svg+xml` sanitized for partner logos only if permitted by admin); max **10 MB**.
- **Magic-Byte Inspection:** Verify file headers (magic bytes) server-side rather than trusting `Content-Type` or filename extension; reject executables/scripts.
- **Processing:** Strip EXIF metadata from uploaded photos; transcode public CMS photos to `.webp` variants and store on S3/Cloudflare R2/Vercel Blob behind a CDN.

### 7.3 Rate Limiting
| Endpoint Group | Limit | Window | Key |
| :--- | :--- | :--- | :--- |
| `POST /auth/login`, `/signup`, `/forgot-password` | 10 requests | 15 min | IP + normalized email |
| `POST /auth/resend-verification` | 3 requests | 15 min | User ID |
| `POST /teams/:id/payment-slips` | 10 uploads | 1 hour | User ID |
| Public read APIs (`/public/*`, `/matches`, `/groups`) | 120 requests | 1 min | IP |
| Live scoring (`PATCH /matches/:id/score`) | 60 requests | 1 min | User ID |

Return `429 Too Many Requests` with `Retry-After` and `X-RateLimit-*` headers.

### 7.4 Caching & Performance
- **Target Latency:** Public read APIs `p95 < 150 ms`; authenticated writes `p95 < 350 ms`.
- **Landing Page Caching:** `/api/v1/public/landing` served with `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` (or Next.js `fetch` cache tags: `landing`, `event-config`, `winners`, `partners`, `media`, `stats`).
- **On-Demand Revalidation:** Any `ADMIN` mutation to `event_configs`, `winners`, `partners`, `media_assets`, `site_stats`, or `announcements` triggers Next.js `revalidateTag(...)` so updates appear within seconds without redeploying.
- **No-Store Routes:** `/api/v1/auth/*`, `/api/v1/teams/*`, `/api/v1/admin/*`, and `/api/v1/matches/live/stream` must return `Cache-Control: no-store`.

### 7.5 Backups, Availability & Observability
- **Backups:** Automated daily PostgreSQL snapshots + continuous WAL archiving (Point-in-Time Recovery >= 7 days). Object storage bucket versioning enabled for payment slips.
- **Availability:** Target `99.9%` uptime during registration and tournament week; stateless API tier behind health-checked load balancing; SSE live stream supports graceful reconnect with `Last-Event-ID`.
- **Observability:** Structured JSON logs (`timestamp`, `level`, `requestId`, `userId`, `route`, `statusCode`, `durationMs`), error tracking, and alerts on 5xx spikes or failed DB backups.

---

## 8. Frontend Integration Plan (`fit-sixes-2k26-frontend`)

This plan replaces `src/lib/data.ts` and all `#register` stubs while preserving existing GSAP animations (`Hero.tsx`, `Gallery.tsx`, `Stats.tsx`), `prefers-reduced-motion` behavior (`src/lib/hooks.ts`), and Tailwind v4 theme styling (`src/app/globals.css`).

### 8.1 File-by-File Migration Map
1. **`src/app/page.tsx` & `src/lib/data.ts`:**
   - Keep `src/lib/data.ts` exports as typed fallback constants/types during initial boot or static error fallback, and introduce `src/lib/api.ts` (typed server/client fetch wrapper) + `src/lib/types.ts`.
   - Convert `Home` in `src/app/page.tsx` to an `async` Server Component fetching `GET /api/v1/public/landing` with `next: { tags: ["landing"], revalidate: 60 }`, passing props into `Hero`, `Stats`, `Gallery`, `Intro`/`PhotoRing`, `Winners`, `Partners`, and `Footer`.
2. **`src/components/Hero.tsx` & `src/components/Countdown.tsx`:**
   - Pass `eventStartAt: string | null` and `heroBadgeText: string` as props from `page.tsx`.
   - Replace hardcoded `"Date announcing soon"` (`Hero.tsx:149–151`) with `{heroBadgeText}`.
   - Update `Countdown` (`Countdown.tsx:20–48`) to read `eventStartAt` prop instead of importing `EVENT_DATE` from `src/lib/data.ts`; keep `"--"` initial state on SSR/first client render to avoid hydration mismatches.
3. **`src/components/Nav.tsx` & `NAV_LINKS` (`src/lib/data.ts:64–70`):**
   - Replace `{ href: "#register", label: "How to register" }` (`src/lib/data.ts:69`) with `{ href: "/how-to-register", label: "How to register" }`, and add `{ href: "/fixtures", label: "Fixtures" }` / `{ href: "/scores", label: "Live Scores" }` when Phase 3 ships.
   - Replace `<a href="#register">Login</a>` (`Nav.tsx:81–83`) with `/login` and `<a href="#register">Sign up</a>` (`Nav.tsx:84–86`) with `/signup` (using `next/link`).
   - When authenticated (`GET /api/v1/auth/me`), swap `Login` / `Sign up` for `Dashboard` (`/dashboard` or `/admin` for staff) and `Logout`.
   - Note: On subpages without `#heroPin`, `Nav.tsx:15–16` currently returns early if `#heroPin` is absent; update `Nav` to render solid (`solid = true`, `showLogo = true`) automatically when `pathname !== "/"`.
4. **`src/components/Cta.tsx`:**
   - Replace `<a href="#register">` (`Cta.tsx:25–30`) with `<Link href="/register">` (or `/dashboard` when signed in with an active team).
5. **`src/components/Intro.tsx` & `src/components/PhotoRing.tsx`:**
   - Pass `ringPhotos: Photo[]` prop into `Intro` -> `PhotoRing` (replacing direct `RING_PHOTOS` import in `PhotoRing.tsx:4`). Keep `N = photos.length` dynamic; guard empty array gracefully.
6. **`src/components/Stats.tsx`:**
   - Pass `stats` prop from `page.tsx` (replacing `STATS` import in `Stats.tsx:4`), optionally adding `id="stats"` to `<section>` (`Stats.tsx:61`) and rendering `{suffix}` dynamically.
7. **`src/components/Gallery.tsx`:**
   - Pass `columns: Photo[][]` prop from `page.tsx` (replacing `GALLERY` import in `Gallery.tsx:4`), preserving the 3-column `[data-col]` GSAP parallax structure (`Gallery.tsx:45–61`).
8. **`src/components/Winners.tsx`:**
   - Pass `winners: Winner[]` prop (replacing `WINNERS` import in `Winners.tsx:4`); compute `N = winners.length` dynamically and guard `N === 0`.
9. **`src/components/Partners.tsx`:**
   - Pass `partners: Partner[]` and `sectionLabel: string` (e.g., `"Our 2026 partners"`) from `page.tsx`, replacing hardcoded `"Our 2025 partners"` (`Partners.tsx:50`) and `PARTNERS` import (`Partners.tsx:4`).
   - Wrap the spotlight logo in an external link (`target="_blank" rel="noopener noreferrer"`) when `p.websiteUrl` is present, and retain `p.dark` -> `bg-ocean` styling (`Partners.tsx:43, 72`).
10. **`src/components/Footer.tsx`:**
    - Pass `isPreviewMode`, `previewNoticeText`, `contactEmail`, `contactPhone` props from `page.tsx` so `"Design preview, not the live site"` (`Footer.tsx:37`) is hidden in production (`isPreviewMode = false`) and replaced by live contact/rules/privacy links (`/how-to-register`, `mailto:`).
11. **`next.config.ts` & New Packages:**
    - Configure `images: { remotePatterns: [...] }` in `next.config.ts` for CDN-hosted uploads and add security headers / optional `/api/v1` backend proxy rewrites.
    - Add frontend dependencies: `zod` (shared request/form validation) and `react-hook-form` (or React 19 `useActionState` forms).
    - Create `src/app/not-found.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx`, and `src/app/loading.tsx`.

---

## 9. Phased Delivery & Acceptance Criteria

### Phase 1 — Core Backend, Auth & Dynamic Landing CMS
- **Scope:** PostgreSQL schema & migrations (`users`, `sessions`, `email_tokens`, `event_configs`, `winners`, `partners`, `media_assets`, `site_stats`, `announcements`, `audit_logs`); Auth endpoints (`/signup`, `/login`, `/refresh`, `/logout`, `/verify-email`, `/forgot-password`, `/reset-password`); `/public/landing` + `/admin` CMS & config endpoints; frontend routes `/login`, `/signup`, `/verify-email`, `/forgot-password`, `/admin/cms`, `/admin/config`, plus `not-found.tsx` / `error.tsx`; integration of `page.tsx`, `Nav`, `Hero`, `Countdown`, `Stats`, `Gallery`, `PhotoRing`, `Winners`, `Partners`, and `Footer`.
- **Acceptance Criteria:**
  1. Zero `#register` stub links remain in `Nav.tsx` or `NAV_LINKS`; `Nav` links route to working `/login`, `/signup`, and `/how-to-register` (or `/register` CTA).
  2. Updating `eventStartAt`, `heroBadgeText`, `partnerSectionLabel`, or `isPreviewMode` in `/admin/config` updates `/` within 5 seconds via tag revalidation (`"Date announcing soon"`, `"Our 2025 partners"`, and `"Design preview, not the live site"` are no longer hardcoded).
  3. All existing GSAP animations (`Hero` ball flight, `Gallery` parallax, `Stats` counters) and `npm run typecheck` / `npm run build` pass with zero errors.

### Phase 2 — Team Registration, Squads & Payment Slip Verification
- **Scope:** `teams`, `players`, `payment_slips` tables; private object storage + signed URLs; `/how-to-register`, `/register`, `/dashboard`, and `/admin/teams` verification queue; email notifications for submission, approval, and change requests.
- **Acceptance Criteria:**
  1. Unverified accounts cannot submit a team; verified captains can register a 6–8 player squad, upload a <=5 MB bank slip, and submit.
  2. Duplicate team names (same edition/division) or duplicate active player IDs return `409 Conflict` with field-level error details.
  3. `REVIEWER` / `ADMIN` can inspect slips via expiring signed URLs and `APPROVE`, `REQUEST_CHANGES`, or `REJECT`, updating team status, generating `registrationCode`, and writing an `audit_logs` record.
  4. `Cta.tsx` `"Register your team"` navigates to `/register` (or `/dashboard`) end-to-end.

### Phase 3 — Groups, Fixtures, Standings & Live Scoring
- **Scope:** `groups`, `group_standings`, `matches`, `match_innings` tables; `/fixtures`, `/scores`, `/admin/matches`, and `SCORER` mobile-friendly scoring console; SSE live stream (`/matches/live/stream`) + NRR calculation.
- **Acceptance Criteria:**
  1. Creating/finalizing a `GROUP` match automatically updates `group_standings` (`points` and `netRunRate`) transactionally.
  2. Concurrent score updates with stale `version` return `409 Conflict` rather than silently overwriting runs/wickets.
  3. Live score changes appear on `/scores` within 3 seconds without full page reload.

### Phase 4 — Hardening, Load Testing & Production Cutover
- **Scope:** Rate-limiting verification, OWASP/RBAC security tests, automated DB backup/restore drill, load testing for registration rush & tournament-day `/scores` traffic, `isPreviewMode = false` cutover.
- **Acceptance Criteria:**
  1. Penetration/authz tests confirm `CAPTAIN` cannot access other teams' slips or `/admin/*` endpoints (`403 Forbidden`).
  2. Load test sustains expected tournament-day concurrent readers on `/scores` and `/` with `p95 < 200 ms` and 0% 5xx errors.
  3. PostgreSQL backup restore drill succeeds within RTO/RPO targets prior to go-live.
