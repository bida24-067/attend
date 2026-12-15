import { sha256Hex, generateSixDigitCode } from './crypto';

export type UserRole = 'admin' | 'teacher' | 'student' | 'parent';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface ProfileRow {
  id: string;
  role: UserRole;
  full_name: string;
  email: string | null;
  student_code: string | null;
  form_level: string | null;
  pin_hash: string | null;
  password_hash: string | null;
  must_change_password: boolean;
  password_changed_at?: string | null;
  created_at: string;
}

export interface ClassRow {
  id: string;
  name: string;
  subject_code: string;
  form_level: string;
  teacher_id: string | null;
}

export interface TimetableSlotRow {
  id: string;
  class_id: string;
  day_of_week: number;
  period_number: number;
  start_time: string;
  end_time: string;
}

export interface AttendanceSessionRow {
  id: string;
  class_id: string;
  timetable_slot_id: string | null;
  session_type: 'scheduled' | 'adhoc';
  adhoc_reason: string | null;
  six_digit_code: string;
  expires_at: string;
  status: 'open' | 'closed';
  created_at: string;
}

export interface AttendanceRecordRow {
  id: string;
  session_id: string;
  student_id: string;
  status: AttendanceStatus;
  check_in_method: 'code' | 'manual' | null;
  excuse_note: string | null;
  recorded_at: string;
}

export interface NoticeRow {
  id: string;
  author_id: string | null;
  title: string;
  body: string;
  audience_tag: string;
  is_pinned: number;
  created_at: string;
}

export interface ParentStudentLinkRow {
  parent_id: string;
  student_id: string;
}

export interface ClassEnrollmentRow {
  class_id: string;
  student_id: string;
}

export interface D1PreparedLike {
  bind: (...args: unknown[]) => D1PreparedLike;
  run: () => Promise<unknown>;
  all: () => Promise<{ results?: unknown[] }>;
  first: () => Promise<unknown>;
}

export interface D1DatabaseLike {
  prepare: (sql: string) => D1PreparedLike;
  batch: (statements: D1PreparedLike[]) => Promise<unknown>;
}

let d1SeedChecked = false;
let d1SeedPromise: Promise<void> | null = null;

// Precomputed SHA-256 of "4821"
const DEMO_PIN_4821_HASH =
  'a388f562e286fdf28986f9253579f4d096446e01dd0c771996a51ff11b390fa2';

async function ensureD1Seeded(db: D1DatabaseLike): Promise<void> {
  if (d1SeedChecked) return;
  if (d1SeedPromise) return d1SeedPromise;

  d1SeedPromise = (async () => {
    try {
      const countRow = (await db
        .prepare('SELECT COUNT(*) AS cnt FROM classes')
        .first()) as { cnt?: number } | null;

      if (Number(countRow?.cnt || 0) > 0) {
        d1SeedChecked = true;
        return;
      }

      const seed = createInitialStore();
      const stmts: D1PreparedLike[] = [];

      for (const p of seed.profiles) {
        stmts.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO profiles (id, role, full_name, email, student_code, form_level, pin_hash, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(p.id, p.role, p.full_name, p.email, p.student_code, p.form_level, p.pin_hash, p.created_at)
        );
      }

      for (const l of seed.parent_student_links) {
        stmts.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO parent_student_links (parent_id, student_id)
               SELECT p.id, s.id FROM profiles p, profiles s
               WHERE (p.id = ? OR p.email = ?) AND (s.id = ? OR s.student_code = ?)`
            )
            .bind(
              l.parent_id,
              seed.profiles.find((x) => x.id === l.parent_id)?.email || '',
              l.student_id,
              seed.profiles.find((x) => x.id === l.student_id)?.student_code || ''
            )
        );
      }

      for (const c of seed.classes) {
        stmts.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO classes (id, name, subject_code, form_level, teacher_id)
               VALUES (?, ?, ?, ?, (SELECT id FROM profiles WHERE id = ? OR email = ? LIMIT 1))`
            )
            .bind(
              c.id,
              c.name,
              c.subject_code,
              c.form_level,
              c.teacher_id,
              seed.profiles.find((x) => x.id === c.teacher_id)?.email || ''
            )
        );
      }

      for (const e of seed.class_enrollments) {
        stmts.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO class_enrollments (class_id, student_id)
               SELECT ?, id FROM profiles WHERE id = ? OR student_code = ? LIMIT 1`
            )
            .bind(
              e.class_id,
              e.student_id,
              seed.profiles.find((x) => x.id === e.student_id)?.student_code || ''
            )
        );
      }

      for (const t of seed.timetable_slots) {
        stmts.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO timetable_slots (id, class_id, day_of_week, period_number, start_time, end_time)
               VALUES (?, ?, ?, ?, ?, ?)`
            )
            .bind(t.id, t.class_id, t.day_of_week, t.period_number, t.start_time, t.end_time)
        );
      }

      for (const s of seed.attendance_sessions) {
        stmts.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO attendance_sessions (id, class_id, timetable_slot_id, session_type, adhoc_reason, six_digit_code, expires_at, status, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(
              s.id,
              s.class_id,
              s.timetable_slot_id,
              s.session_type,
              s.adhoc_reason,
              s.six_digit_code,
              s.expires_at,
              s.status,
              s.created_at
            )
        );
      }

      for (const r of seed.attendance_records) {
        stmts.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO attendance_records (id, session_id, student_id, status, check_in_method, excuse_note, recorded_at)
               VALUES (?, ?, (SELECT id FROM profiles WHERE id = ? OR student_code = ? LIMIT 1), ?, ?, ?, ?)`
            )
            .bind(
              r.id,
              r.session_id,
              r.student_id,
              seed.profiles.find((x) => x.id === r.student_id)?.student_code || '',
              r.status,
              r.check_in_method,
              r.excuse_note,
              r.recorded_at
            )
        );
      }

      for (const n of seed.notices) {
        stmts.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO notices (id, author_id, title, body, audience_tag, is_pinned, created_at)
               VALUES (?, (SELECT id FROM profiles WHERE id = ? OR email = ? LIMIT 1), ?, ?, ?, ?, ?)`
            )
            .bind(
              n.id,
              n.author_id,
              seed.profiles.find((x) => x.id === n.author_id)?.email || '',
              n.title,
              n.body,
              n.audience_tag,
              n.is_pinned,
              n.created_at
            )
        );
      }

      // Chunk statements to stay within D1 parameter limits per batch
      for (let i = 0; i < stmts.length; i += 10) {
        await db.batch(stmts.slice(i, i + 10));
      }
      d1SeedChecked = true;
    } catch {
      // Leave d1SeedChecked false if tables don't exist yet
    } finally {
      d1SeedPromise = null;
    }
  })();

  return d1SeedPromise;
}

export async function getD1Database(): Promise<D1DatabaseLike | null> {
  let db: D1DatabaseLike | undefined;

  try {
    const mod = await import('@opennextjs/cloudflare');
    const ctx = await mod.getCloudflareContext({ async: true });
    const env = ctx?.env as Record<string, unknown> | undefined;
    db = (env?.gis_attendance_db || env?.DB) as D1DatabaseLike | undefined;
  } catch {
    // Not running inside OpenNext / Cloudflare context
  }

  if (!db) {
    const procEnv = process.env as unknown as Record<string, unknown>;
    db = (procEnv?.gis_attendance_db || procEnv?.DB) as D1DatabaseLike | undefined;
  }

  if (db && typeof db.prepare === 'function') {
    await ensureD1Seeded(db);
    return db;
  }
  return null;
}

export interface GradeEntryRow {
  id: string;
  class_id: string;
  student_id: string;
  teacher_id: string;
  title: string;
  category: string;
  score: number;
  max_score: number;
  letter_grade: string;
  comment: string | null;
  published: boolean;
  recorded_at: string;
}

export interface ResourceItemRow {
  id: string;
  class_id: string;
  teacher_id: string;
  title: string;
  description: string | null;
  topic: string;
  file_name: string;
  file_type: string;
  file_url: string;
  created_at: string;
}

export interface ErrorLogRow {
  id: string;
  path: string;
  message: string;
  stack: string | null;
  source: string;
  created_at: string;
}

export interface MemoryStore {
  profiles: ProfileRow[];
  parent_student_links: ParentStudentLinkRow[];
  classes: ClassRow[];
  class_enrollments: ClassEnrollmentRow[];
  timetable_slots: TimetableSlotRow[];
  attendance_sessions: AttendanceSessionRow[];
  attendance_records: AttendanceRecordRow[];
  notices: NoticeRow[];
  grade_entries: GradeEntryRow[];
  resources: ResourceItemRow[];
  error_logs: ErrorLogRow[];
}

function createInitialStore(): MemoryStore {
  const now = new Date();
  const isoNow = now.toISOString();
  const inTenMins = new Date(now.getTime() + 10 * 60 * 1000).toISOString();
  const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString();
  const oneDayAgo = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString();

  const profiles: ProfileRow[] = [
    {
      id: 'admin-001',
      role: 'admin',
      full_name: 'GIS Admin',
      email: 'admin@gaboroneintl.bw',
      student_code: null,
      form_level: null,
      pin_hash: null,
      password_hash: null,
      must_change_password: true,
      created_at: isoNow,
    },
  ];

  const parent_student_links: ParentStudentLinkRow[] = [];
  const classes: ClassRow[] = [];
  const class_enrollments: ClassEnrollmentRow[] = [];
  const timetable_slots: TimetableSlotRow[] = [];
  const attendance_sessions: AttendanceSessionRow[] = [];
  const attendance_records: AttendanceRecordRow[] = [];
  const notices: NoticeRow[] = [];

  return {
    profiles,
    parent_student_links,
    classes,
    class_enrollments,
    timetable_slots,
    attendance_sessions,
    attendance_records,
    notices,
    grade_entries: [],
    resources: [],
    error_logs: [],
  };
}

declare global {
  // eslint-disable-next-line no-var
  var __gisStore: MemoryStore | undefined;
}

export function getMemoryStore(): MemoryStore {
  if (!globalThis.__gisStore) {
    globalThis.__gisStore = createInitialStore();
  }
  return globalThis.__gisStore;
}

export async function hashPin(pin: string): Promise<string> {
  return sha256Hex(pin);
}

export function newCode(): string {
  return generateSixDigitCode();
}
