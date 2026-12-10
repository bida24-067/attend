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
| `/teacher` (`app/teacher/page.tsx`) | Teacher | Current Scheduled Class highlight (Gaborone CAT), Create Scheduled/Ad-Hoc Session modal, weekly timetable, filterable Notice Board + post notice |
| `/teacher/session/[id]` (`app/teacher/session/[id]/page.tsx`) | Teacher | Full-screen high-contrast Smartboard Projector Mode (6-digit `JetBrains Mono` code + live timer + counter) and Quick-Tap Roster |
| `/student` (`app/student/page.tsx`) | Student | Primary Notice Board view with form/tag filters, active roll-call alert, and Attendance link |
| `/student/attendance` (`app/student/attendance/page.tsx`) | Student | 6-digit OTP Check-In for active classes, Subject Attendance % progress bars, and past attendance history |
| `/parent` (`app/parent/page.tsx`) | Parent | Linked child selector, attendance breakdown KPIs, Excuse Note submission modal, Parent & All-School Notice Board |
| `/admin` (`app/admin/page.tsx`) | Admin | School-wide & Forms 1–4 KPIs, CSV Bulk Importer (`papaparse`, batches of 20) + Printable PIN Sheet, Excuse Approvals, Pinned Notices |

### Shared UI & Utilities
- `components/portal-shell.tsx` — Responsive sidebar + top bar with Gaborone live clock & 1-click Demo Role Switcher
- `components/notice-board.tsx` — Filterable Notice Board (`All School`, `Pinned`, `Form 1`–`Form 4`, `Parents`, `Sports & Clubs`) with "Copy WhatsApp Summary"
- `components/status-badge.tsx` — Semantic status pills (`present`, `late`, `absent`, `excused`, `open`, `closed`, `scheduled`, `adhoc`)
- `components/ui/*` — Fixed `button`, `card`, `checkbox`, `input`, `toggle`, and global `ToastProvider` + `useToast()`

### API Routes
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET / POST /api/notices`
- `GET /api/classes` (with Gaborone UTC+2 current-slot detection)
- `GET / POST /api/sessions`, `GET / PATCH /api/sessions/[id]`, `POST /api/sessions/[id]/close` (with optional `RESEND_API_KEY` parent absence emails)
- `GET / POST /api/student/checkin`
- `GET / POST /api/parent`
- `GET / POST / PATCH /api/admin/import`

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

### New Files
- `lib/security.ts` — rate limiting, account lockout, password policy
- `lib/encryption.ts` — AES-GCM field-level encryption
- `lib/session-revocation.ts` — JTI blocklist for session revocation
- `lib/auth.test.ts` — JWT_SECRET requirement tests
- `lib/security.test.ts` — rate limiting, lockout, password complexity tests
- `lib/register.test.ts` — registration input validation tests
- `lib/encryption.test.ts` — encryption round-trip and wrong-key tests
- `lib/session-revocation.test.ts` — session revocation tests
- `vitest.config.ts` — Vitest configuration
- `app/api/auth/register/route.ts` — admin-only account creation

### Modified Files
- `lib/auth.ts` — required JWT_SECRET, JTI in sessions, revocation check in verifySession
- `app/api/auth/login/route.ts` — rate limiting, lockout, password validation, lockout info in errors
- `app/api/auth/logout/route.ts` — revokes session JTI on logout

## 5. Verification

- `npm run typecheck` (`tsc --noEmit`) — **PASSES**
- `npm run build` (`next build`) — **PASSES** (17/17 routes compiled)
- `npx vitest run` — **30 tests passed** across 5 test files
