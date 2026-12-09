# System Architecture & Cloudflare D1 Schema

## 1. Zero-Cost Tech Stack
- **Framework:** Next.js (App Router, TypeScript, Tailwind CSS) deployed to **Cloudflare Workers** via `@opennextjs/cloudflare` (or `vinext`).
- **Database:** **Cloudflare D1** (SQLite at the edge) accessed via Drizzle ORM or raw D1 bindings (`env.DB`).
- **Session Auth:** Signed HTTP-only JWT cookies (`jose` library — Web Crypto API compatible, works natively on Cloudflare Workers).
- **Email Notifications:** **Resend** (`resend` SDK via server route) for parent absence alerts and magic links.
- **Deployment Model:** Single-tenant isolated Worker + isolated D1 database per school.

## 2. User Roles & Authentication Flows
1. **Admin (`admin`):** Email + Password login. Manages CSV imports, master timetable, pinned notices, and parent excuse approvals.
2. **Teacher (`teacher`):** Email + Password login. Launches scheduled or ad-hoc attendance sessions, toggles Quick-Tap manual roster, posts class/club notices.
3. **Student (`student`):** **Student Admission ID + 4-Digit PIN** (e.g., ID `GIS-2026-0412`, PIN `4821`). Enters 6-digit class codes, views subject attendance %, reads Form-filtered notices.
4. **Parent (`parent`):** Passwordless **Email Magic Link** (signed JWT token sent via Resend). Linked to one or more children (`parent_student_links`). Views child's attendance breakdown, submits excuse notes, reads Parent & All-School notices.

## 3. Cloudflare D1 Schema (`migrations/0001_init.sql` — SQLite Syntax)
```sql
CREATE TABLE profiles (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  role TEXT NOT NULL CHECK (role IN ('admin', 'teacher', 'student', 'parent')),
  full_name TEXT NOT NULL,
  email TEXT UNIQUE,
  student_code TEXT UNIQUE, -- e.g., 'GIS-2026-0412' (Students only)
  form_level TEXT,          -- 'Form 1', 'Form 2', 'Form 3', 'Form 4'
  pin_hash TEXT,            -- SHA-256 hash via Web Crypto API
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE parent_student_links (
  parent_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (parent_id, student_id)
);

CREATE TABLE classes (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  name TEXT NOT NULL,         -- e.g., 'Form 4A - IGCSE Mathematics'
  subject_code TEXT NOT NULL, -- e.g., 'MATH-0580'
  form_level TEXT NOT NULL,
  teacher_id TEXT REFERENCES profiles(id)
);

CREATE TABLE class_enrollments (
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (class_id, student_id)
);

CREATE TABLE timetable_slots (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 1 AND 5),
  period_number INTEGER NOT NULL,
  start_time TEXT NOT NULL,   -- '08:00'
  end_time TEXT NOT NULL      -- '08:45'
);

CREATE TABLE attendance_sessions (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  timetable_slot_id TEXT REFERENCES timetable_slots(id) ON DELETE SET NULL,
  session_type TEXT NOT NULL DEFAULT 'scheduled' CHECK (session_type IN ('scheduled', 'adhoc')),
  adhoc_reason TEXT,
  six_digit_code TEXT NOT NULL,
  expires_at TEXT NOT NULL,   -- ISO-8601 UTC timestamp
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE attendance_records (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  session_id TEXT NOT NULL REFERENCES attendance_sessions(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'absent' CHECK (status IN ('present', 'absent', 'late', 'excused')),
  check_in_method TEXT CHECK (check_in_method IN ('code', 'manual')),
  excuse_note TEXT,
  recorded_at TEXT DEFAULT (datetime('now')),
  UNIQUE (session_id, student_id)
);

CREATE TABLE notices (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  author_id TEXT REFERENCES profiles(id),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  audience_tag TEXT NOT NULL, -- 'all', 'parents', 'Form 1', 'Form 2', 'Form 3', 'Form 4', 'clubs'
  is_pinned INTEGER NOT NULL DEFAULT 0, -- SQLite boolean (0 or 1)
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_sessions_code_status ON attendance_sessions(six_digit_code, status);
CREATE INDEX idx_records_student ON attendance_records(student_id);
CREATE INDEX idx_notices_audience ON notices(audience_tag, is_pinned);