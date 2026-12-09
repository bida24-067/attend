-- Migration: 0001_init.sql
-- GIS Attendance System D1 Schema

-- Create profiles table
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

-- Create parent_student_links table
CREATE TABLE parent_student_links (
  parent_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (parent_id, student_id)
);

-- Create classes table
CREATE TABLE classes (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  name TEXT NOT NULL,         -- e.g., 'Form 4A - IGCSE Mathematics'
  subject_code TEXT NOT NULL, -- e.g., 'MATH-0580'
  form_level TEXT NOT NULL,
  teacher_id TEXT REFERENCES profiles(id)
);

-- Create class_enrollments table
CREATE TABLE class_enrollments (
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (class_id, student_id)
);

-- Create timetable_slots table
CREATE TABLE timetable_slots (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 1 AND 5),
  period_number INTEGER NOT NULL,
  start_time TEXT NOT NULL,   -- '08:00'
  end_time TEXT NOT NULL      -- '08:45'
);

-- Create attendance_sessions table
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

-- Create attendance_records table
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

-- Create notices table
CREATE TABLE notices (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  author_id TEXT REFERENCES profiles(id),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  audience_tag TEXT NOT NULL, -- 'all', 'parents', 'Form 1', 'Form 2', 'Form 3', 'Form 4', 'clubs'
  is_pinned INTEGER NOT NULL DEFAULT 0, -- SQLite boolean (0 or 1)
  created_at TEXT DEFAULT (datetime('now'))
);

-- Create indexes
CREATE INDEX idx_sessions_code_status ON attendance_sessions(six_digit_code, status);
CREATE INDEX idx_records_student ON attendance_records(student_id);
CREATE INDEX idx_notices_audience ON notices(audience_tag, is_pinned);