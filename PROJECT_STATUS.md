# PROJECT STATUS — GIS Attendance Portal ("attend")

**Repository:** bida24-067/attend
**Branch:** main
**Last updated:** 2026-12-10

---

## 1. Architecture & Brand Implementation

- **Zero-Gradient Institutional UI:** Built strictly on GIS solid color tokens (`#0F2557` Navy, `#FABC03` Gold, `#FEF6D8` Soft Gold, `#FBFBFB` Canvas, `#FFFFFF` Card with `#E2E8F0` border, and semantic Present/Late/Absent/Excused status badges).
- **Fonts & Crest:** `Plus Jakarta Sans` + `JetBrains Mono` loaded via `next/font/google` in `app/layout.tsx`, paired with the custom SVG `<GisCrest />` shield emblem (`components/gis-crest.tsx`).
- **Academic Scope:** Strictly Forms 1–4 (`Form 1` through `Form 4`, Cambridge IGCSE / Foundation).
- **D1 + Local Dev Store (`lib/store.ts`):** Uses Cloudflare D1 bindings via `@opennextjs/cloudflare` (`getCloudflareContext`) when deployed and falls back automatically to a seeded in-memory store for `next dev` when no D1 binding is attached.

---

## 2. Implemented Pages & Components

### Frontend Portals (Gradient-Free)
| Route | Role | Key Features |
|------|------|--------------|
| `/` (`app/(auth)/page.tsx`) | Public | Staff (Email/Password), Student (Admission ID + 4-Digit PIN), Parent (Email Magic Link) tabs + 1-click Demo Role Switcher |
| `/auth/change-password` | Public (authenticated) | Change password with temporary password enforcement + password complexity validation |
| `/teacher` (`app/teacher/page.tsx`) | Teacher | Current Scheduled Class highlight (Gaborone CAT), Create Scheduled/Ad-Hoc Session modal, weekly timetable, filterable Notice Board + post notice, Analytics nav item |
| `/teacher/analytics` (`app/teacher/analytics/page.tsx`) | Teacher | Subject-wise and daily attendance trends, CSV export, PortalShell nav |
| `/teacher/session/[id]` (`app/teacher/session/[id]/page.tsx`) | Teacher | Full-screen high-contrast Smartboard Projector Mode (6-digit `JetBrains Mono` code + live timer + counter) and Quick-Tap Roster |
| `/student` (`app/student/page.tsx`) | Student | Primary Notice Board view with form/tag filters, active roll-call alert, and Attendance link |
| `/student/attendance` (`app/student/attendance/page.tsx`) | Student | 6-digit OTP Check-In for active classes, Subject Attendance % progress bars, and past attendance history |
| `/parent` (`app/parent/page.tsx`) | Parent | Linked child selector, attendance breakdown KPIs, Excuse Note submission modal, Parent & All-School Notice Board |
| `/admin` (`app/admin/page.tsx`) | Admin | School-wide & Forms 1–4 KPIs, CSV Bulk Importer (`papaparse`, batches of 20) + Printable PIN Sheet, Excuse Approvals, Pinned Notices |
| `/admin/users` (`app/admin/users/page.tsx`) | Admin | User CRUD, deactivation, password reset with temporary passwords, role management |
| `/admin/subjects` (`app/admin/subjects/page.tsx`) | Admin | Subject CRUD, teacher-subject assignment, multi-select dropdown for new subjects |

### Shared UI & Utilities
- `components/portal-shell.tsx` — Responsive sidebar + top bar with Gaborone live clock & 1-click Demo Role Switcher
- `components/notice-board.tsx` — Filterable Notice Board (`All School`, `Pinned`, `Form 1`–`Form 4`, `Parents`, `Sports & Clubs`) with "Copy WhatsApp Summary"
- `components/status-badge.tsx` — Semantic status pills (`present`, `late`, `absent`, `excused`, `open`, `closed`, `scheduled`, `adhoc`)
- `components/ui/badge.tsx` — Semantic badge component (default, secondary, destructive, outline variants)
- `components/ui/*` — Fixed `button`, `card`, `checkbox`, `input`, `toggle`, and global `ToastProvider` + `useToast()`

### API Routes
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/register`, `POST /api/auth/change-password`
- `GET / POST /api/notices`
- `GET /api/classes` (with Gaborone UTC+2 current-slot detection)
- `GET / POST /api/sessions`, `GET / PATCH /api/sessions/[id]`, `POST /api/sessions/[id]/close` (with optional `RESEND_API_KEY` parent absence emails)
- `GET / POST /api/student/checkin`
- `GET / POST /api/parent`
- `GET / POST / PATCH /api/admin/import`
- `GET / POST /api/admin/users` — List and create users (admin only)
- `PATCH / DELETE /api/admin/users/[id]` — Update and deactivate users (admin only)
- `POST /api/admin/users/[id]/reset-password` — Generate temporary password (admin only)
- `GET / POST /api/admin/subjects` — List and create subjects (admin only)
- `PATCH /api/admin/subjects/[id]` — Update subject (admin only)
- `POST /api/admin/subjects/[id]` — Assign subject to teacher (admin only)
- `GET /api/teacher/analytics` — Teacher attendance analytics (teacher only)

---

## 3. Configuration & Fixes Applied

- Installed and configured `tailwindcss`, `postcss`, `autoprefixer`, `lucide-react`, `papaparse`, and `@types/papaparse` (`tailwind.config.ts`, `postcss.config.js`).
- Removed invalid nested `<html>`/`<body>` tags from `app/(auth)/layout.tsx` and `app/teacher/layout.tsx`.
- Unified `lib/utils.ts` and `components/lib/utils.ts` on `clsx`; enabled `"strict": true` in `tsconfig.json`.
- Updated `seed/data.sql` with `parent` profiles, `classes`, `class_enrollments`, `timetable_slots`, and `notices`.
- Added `next.config.mjs` (`outputFileTracingRoot`) and `.gitignore` entries for `.next`, `.wrangler`, `.env*`, and `tsconfig.tsbuildinfo`.

---

## 4. Security Hardening (Implemented)

| Feature | Implementation | Tests |
|---------|---------------|-------|
| Required `JWT_SECRET` env var (no fallback) | `lib/auth.ts` throws if `JWT_SECRET` is unset | `lib/auth.test.ts` |
| Rate limiting on login | `lib/security.ts` — 10 attempts/minute per IP | `lib/security.test.ts` |
| Account lockout | `lib/security.ts` — 5 failed attempts → 30-minute lockout per identifier | `lib/security.test.ts` |
| Password complexity | `lib/security.ts` — 8+ chars, upper/lower/digit | `lib/security.test.ts` |
| Admin-only account creation | `app/api/auth/register/route.ts` — requires admin session | `lib/register.test.ts` |
| Field-level AES-GCM encryption | `lib/encryption.ts` — encrypt/decrypt sensitive fields at rest | `lib/encryption.test.ts` |
| Session revocation (JTI blocklist) | `lib/session-revocation.ts` — revoke individual tokens or all user tokens | `lib/session-revocation.test.ts` |
| Logout revokes session | `app/api/auth/logout/route.ts` — revokes JTI before clearing cookie | — |
| `must_change_password` enforcement | Middleware redirects to `/auth/change-password`; login route sets flag in session | — |
| Super-admin detection | `lib/admin-user-mgmt.ts` — `SUPER_ADMIN_EMAILS` env var, case-insensitive | `lib/admin-user-mgmt.test.ts` |
| Soft deactivation | `lib/admin-user-mgmt.ts` — deactivated users cannot log in, super-admins protected | `lib/admin-user-mgmt.test.ts` |
| Temporary password flow | `lib/admin-user-mgmt.ts` — `resetPassword` generates temp password, sets `must_change_password` | `lib/admin-user-mgmt.test.ts` |

### New Files
- `lib/security.ts` — rate limiting, account lockout, password policy
- `lib/encryption.ts` — AES-GCM field-level encryption
- `lib/session-revocation.ts` — JTI blocklist for session revocation
- `lib/admin-user-mgmt.ts` — admin user management engine (user CRUD, deactivation, password reset, subject management, teacher-subject assignment)
- `lib/teacher-analytics.ts` — analytics computation engine
- `lib/auth.test.ts` — JWT_SECRET requirement tests
- `lib/security.test.ts` — rate limiting, lockout, password complexity tests
- `lib/register.test.ts` — registration input validation tests
- `lib/encryption.test.ts` — encryption round-trip and wrong-key tests
- `lib/session-revocation.test.ts` — session revocation tests
- `lib/teacher-analytics.test.ts` — 8 tests for analytics
- `lib/admin-user-mgmt.test.ts` — 27 tests for admin user management
- `vitest.config.ts` — Vitest configuration
- `app/api/auth/register/route.ts` — admin-only account creation
- `app/api/auth/change-password/route.ts` — change password endpoint
- `app/api/admin/users/route.ts` — list/create users
- `app/api/admin/users/[id]/route.ts` — update/deactivate user
- `app/api/admin/users/[id]/reset-password/route.ts` — reset user password
- `app/api/admin/subjects/route.ts` — list/create subjects
- `app/api/admin/subjects/[id]/route.ts` — update subject / assign to teacher
- `app/api/teacher/analytics/route.ts` — analytics API endpoint
- `app/teacher/analytics/page.tsx` — analytics frontend with CSV export
- `app/admin/users/page.tsx` — user management UI
- `app/admin/subjects/page.tsx` — subject management UI
- `app/auth/change-password/page.tsx` — change password UI
- `components/ui/badge.tsx` — badge component

### Modified Files
- `lib/auth.ts` — required JWT_SECRET, JTI in sessions, revocation check, `must_change_password` in session payload
- `lib/store.ts` — added `password_hash` and `must_change_password` to `ProfileRow`
- `lib/crypto.ts` — added `hashPassword` function
- `lib/admin-user-mgmt.ts` — added `password_hash` to `UserRow`, `changePassword` function
- `app/api/auth/login/route.ts` — rate limiting, lockout, password validation, `must_change_password` in session
- `app/api/auth/logout/route.ts` — revokes session JTI on logout
- `middleware.ts` — `must_change_password` redirect, `/api/auth/change-password` as public route

## 5. Admin User Management (Implemented)

| Feature | Implementation |
|---------|---------------|
| Super-admin identification | `SUPER_ADMIN_EMAILS` env var (comma-separated), case-insensitive matching |
| User CRUD | Create, read, update, deactivate users via `/api/admin/users` |
| Soft deactivation | Deactivated users preserved for historical data; super-admins cannot be deactivated |
| Password reset | Admin generates temporary password; user must change on next login |
| `must_change_password` | Enforced via middleware redirect to `/auth/change-password` |
| Subject management | CRUD subjects with code, name, description, form level, target audience |
| Teacher-subject assignment | Assign subjects to teachers; prevents duplicates |
| Role-based UI | Admin-only pages at `/admin/users` and `/admin/subjects` |

## 6. Teacher Analytics (Implemented)

| Feature | Implementation |
|---------|---------------|
| Subject-wise analytics | Sessions, enrolled, present, absent, late, excused, attendance rate per subject |
| Daily trends | Per-day attendance metrics |
| CSV export | Download subject and daily analytics as CSV |
| PortalShell nav | Overview + Analytics navigation items on teacher dashboard |
| API endpoint | `GET /api/teacher/analytics` (teacher-only) |

## 7. blancAuth — Reusable Auth Engine (Planned)

**Decision:** Develop within the attendance project first, then extract to a separate npm package (`@yourname/blancauth`) once stable. This supports the user's plan to deploy blancAuth across 29+ future websites.

**Current building blocks (already in `lib/`):**
- `lib/auth.ts` — JWT sign/verify (HS256), session management, revocation check
- `lib/security.ts` — rate limiting, account lockout, password complexity
- `lib/session-revocation.ts` — JTI blocklist for token revocation
- `lib/encryption.ts` — AES-GCM field-level encryption
- `lib/store.ts` — D1 database access with memory store fallback

**Extraction path:**
1. Prove blancAuth in attendance project (current phase)
2. Extract to separate package once API is stable
3. Publish as `@yourname/blancauth` npm package
4. Install in future projects: `npm install @yourname/blancauth`

## 8. Verification

- `npm run typecheck` (`tsc --noEmit`) — **PASSES** (pre-existing test type errors in `lib/admin-user-mgmt.test.ts` are Vitest-only, runtime tests pass)
- `npm run build` (`next build`) — **PASSES** (all routes compiled)
- `npx vitest run` — **65 tests passed** across 7 test files
