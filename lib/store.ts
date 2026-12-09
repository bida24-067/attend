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

export interface MemoryStore {
  profiles: ProfileRow[];
  parent_student_links: ParentStudentLinkRow[];
  classes: ClassRow[];
  class_enrollments: ClassEnrollmentRow[];
  timetable_slots: TimetableSlotRow[];
  attendance_sessions: AttendanceSessionRow[];
  attendance_records: AttendanceRecordRow[];
  notices: NoticeRow[];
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
      full_name: 'Mrs. T. Mogotsi',
      email: 'admin@gaboroneintl.bw',
      student_code: null,
      form_level: null,
      pin_hash: null,
      created_at: isoNow,
    },
    {
      id: 'teacher-001',
      role: 'teacher',
      full_name: 'Mr. D. Johnson',
      email: 'johnson@gaboroneintl.bw',
      student_code: null,
      form_level: 'Form 4',
      pin_hash: null,
      created_at: isoNow,
    },
    {
      id: 'teacher-002',
      role: 'teacher',
      full_name: 'Ms. K. Williams',
      email: 'williams@gaboroneintl.bw',
      student_code: null,
      form_level: 'Form 3',
      pin_hash: null,
      created_at: isoNow,
    },
    {
      id: 'parent-001',
      role: 'parent',
      full_name: 'Mrs. N. Modise',
      email: 'parent@gaboroneintl.bw',
      student_code: null,
      form_level: null,
      pin_hash: null,
      created_at: isoNow,
    },
    {
      id: 'parent-002',
      role: 'parent',
      full_name: 'Mr. B. Khama',
      email: 'khama.parent@gaboroneintl.bw',
      student_code: null,
      form_level: null,
      pin_hash: null,
      created_at: isoNow,
    },
    // Form 1
    {
      id: 'stu-101',
      role: 'student',
      full_name: 'Thabo Modise',
      email: 'student01@gaboroneintl.bw',
      student_code: 'GIS-2026-0101',
      form_level: 'Form 1',
      pin_hash: DEMO_PIN_4821_HASH,
      created_at: isoNow,
    },
    {
      id: 'stu-102',
      role: 'student',
      full_name: 'Kelebogile Kgosi',
      email: 'student02@gaboroneintl.bw',
      student_code: 'GIS-2026-0102',
      form_level: 'Form 1',
      pin_hash: DEMO_PIN_4821_HASH,
      created_at: isoNow,
    },
    {
      id: 'stu-103',
      role: 'student',
      full_name: 'Amantle Sebego',
      email: 'student03@gaboroneintl.bw',
      student_code: 'GIS-2026-0103',
      form_level: 'Form 1',
      pin_hash: DEMO_PIN_4821_HASH,
      created_at: isoNow,
    },
    {
      id: 'stu-104',
      role: 'student',
      full_name: 'Bontle Dithebe',
      email: 'student04@gaboroneintl.bw',
      student_code: 'GIS-2026-0104',
      form_level: 'Form 1',
      pin_hash: DEMO_PIN_4821_HASH,
      created_at: isoNow,
    },
    // Form 2
    {
      id: 'stu-111',
      role: 'student',
      full_name: 'Kabo Khama',
      email: 'student11@gaboroneintl.bw',
      student_code: 'GIS-2026-0111',
      form_level: 'Form 2',
      pin_hash: DEMO_PIN_4821_HASH,
      created_at: isoNow,
    },
    {
      id: 'stu-112',
      role: 'student',
      full_name: 'Masego Molefe',
      email: 'student12@gaboroneintl.bw',
      student_code: 'GIS-2026-0112',
      form_level: 'Form 2',
      pin_hash: DEMO_PIN_4821_HASH,
      created_at: isoNow,
    },
    // Form 3
    {
      id: 'stu-201',
      role: 'student',
      full_name: 'Mpho Modise',
      email: 'student21@gaboroneintl.bw',
      student_code: 'GIS-2026-0201',
      form_level: 'Form 3',
      pin_hash: DEMO_PIN_4821_HASH,
      created_at: isoNow,
    },
    {
      id: 'stu-202',
      role: 'student',
      full_name: 'Tefo Ramotswe',
      email: 'student22@gaboroneintl.bw',
      student_code: 'GIS-2026-0202',
      form_level: 'Form 3',
      pin_hash: DEMO_PIN_4821_HASH,
      created_at: isoNow,
    },
    {
      id: 'stu-203',
      role: 'student',
      full_name: 'Dineo Kgalagadi',
      email: 'student23@gaboroneintl.bw',
      student_code: 'GIS-2026-0203',
      form_level: 'Form 3',
      pin_hash: DEMO_PIN_4821_HASH,
      created_at: isoNow,
    },
    // Form 4
    {
      id: 'stu-301',
      role: 'student',
      full_name: 'Neo Letshwiti',
      email: 'student26@gaboroneintl.bw',
      student_code: 'GIS-2026-0301',
      form_level: 'Form 4',
      pin_hash: DEMO_PIN_4821_HASH,
      created_at: isoNow,
    },
    {
      id: 'stu-302',
      role: 'student',
      full_name: 'Kesaobaka Sekgoma',
      email: 'student27@gaboroneintl.bw',
      student_code: 'GIS-2026-0302',
      form_level: 'Form 4',
      pin_hash: DEMO_PIN_4821_HASH,
      created_at: isoNow,
    },
    {
      id: 'stu-303',
      role: 'student',
      full_name: 'Tshegofatso Lekoko',
      email: 'student28@gaboroneintl.bw',
      student_code: 'GIS-2026-0303',
      form_level: 'Form 4',
      pin_hash: DEMO_PIN_4821_HASH,
      created_at: isoNow,
    },
    {
      id: 'stu-304',
      role: 'student',
      full_name: 'Phemelo Mogae',
      email: 'student29@gaboroneintl.bw',
      student_code: 'GIS-2026-0304',
      form_level: 'Form 4',
      pin_hash: DEMO_PIN_4821_HASH,
      created_at: isoNow,
    },
    {
      id: 'stu-305',
      role: 'student',
      full_name: 'Oratile Motsumi',
      email: 'student30@gaboroneintl.bw',
      student_code: 'GIS-2026-0305',
      form_level: 'Form 4',
      pin_hash: DEMO_PIN_4821_HASH,
      created_at: isoNow,
    },
  ];

  const parent_student_links: ParentStudentLinkRow[] = [
    { parent_id: 'parent-001', student_id: 'stu-101' },
    { parent_id: 'parent-001', student_id: 'stu-201' },
    { parent_id: 'parent-002', student_id: 'stu-111' },
  ];

  const classes: ClassRow[] = [
    {
      id: 'cls-f4-math',
      name: 'Form 4A - IGCSE Mathematics',
      subject_code: 'MATH-0580',
      form_level: 'Form 4',
      teacher_id: 'teacher-001',
    },
    {
      id: 'cls-f4-phys',
      name: 'Form 4A - IGCSE Physics',
      subject_code: 'PHYS-0625',
      form_level: 'Form 4',
      teacher_id: 'teacher-001',
    },
    {
      id: 'cls-f3-eng',
      name: 'Form 3B - IGCSE English Language',
      subject_code: 'ENG-0500',
      form_level: 'Form 3',
      teacher_id: 'teacher-002',
    },
    {
      id: 'cls-f2-chem',
      name: 'Form 2A - Coordinated Chemistry',
      subject_code: 'CHEM-0620',
      form_level: 'Form 2',
      teacher_id: 'teacher-002',
    },
    {
      id: 'cls-f1-math',
      name: 'Form 1A - Foundation Mathematics',
      subject_code: 'MATH-F1',
      form_level: 'Form 1',
      teacher_id: 'teacher-001',
    },
  ];

  const class_enrollments: ClassEnrollmentRow[] = [
    { class_id: 'cls-f1-math', student_id: 'stu-101' },
    { class_id: 'cls-f1-math', student_id: 'stu-102' },
    { class_id: 'cls-f1-math', student_id: 'stu-103' },
    { class_id: 'cls-f1-math', student_id: 'stu-104' },
    { class_id: 'cls-f2-chem', student_id: 'stu-111' },
    { class_id: 'cls-f2-chem', student_id: 'stu-112' },
    { class_id: 'cls-f3-eng', student_id: 'stu-201' },
    { class_id: 'cls-f3-eng', student_id: 'stu-202' },
    { class_id: 'cls-f3-eng', student_id: 'stu-203' },
    { class_id: 'cls-f4-math', student_id: 'stu-301' },
    { class_id: 'cls-f4-math', student_id: 'stu-302' },
    { class_id: 'cls-f4-math', student_id: 'stu-303' },
    { class_id: 'cls-f4-math', student_id: 'stu-304' },
    { class_id: 'cls-f4-math', student_id: 'stu-305' },
    { class_id: 'cls-f4-phys', student_id: 'stu-301' },
    { class_id: 'cls-f4-phys', student_id: 'stu-302' },
    { class_id: 'cls-f4-phys', student_id: 'stu-303' },
    { class_id: 'cls-f4-phys', student_id: 'stu-304' },
    { class_id: 'cls-f4-phys', student_id: 'stu-305' },
  ];

  const timetable_slots: TimetableSlotRow[] = [
    { id: 'tt-1', class_id: 'cls-f4-math', day_of_week: 1, period_number: 1, start_time: '07:45', end_time: '08:30' },
    { id: 'tt-2', class_id: 'cls-f4-phys', day_of_week: 1, period_number: 2, start_time: '08:35', end_time: '09:20' },
    { id: 'tt-3', class_id: 'cls-f3-eng', day_of_week: 1, period_number: 3, start_time: '09:40', end_time: '10:25' },
    { id: 'tt-4', class_id: 'cls-f1-math', day_of_week: 1, period_number: 4, start_time: '10:30', end_time: '11:15' },
    { id: 'tt-5', class_id: 'cls-f2-chem', day_of_week: 2, period_number: 1, start_time: '07:45', end_time: '08:30' },
    { id: 'tt-6', class_id: 'cls-f4-math', day_of_week: 2, period_number: 2, start_time: '08:35', end_time: '09:20' },
    { id: 'tt-7', class_id: 'cls-f3-eng', day_of_week: 3, period_number: 1, start_time: '07:45', end_time: '08:30' },
    { id: 'tt-8', class_id: 'cls-f4-phys', day_of_week: 3, period_number: 3, start_time: '09:40', end_time: '10:25' },
    { id: 'tt-9', class_id: 'cls-f1-math', day_of_week: 4, period_number: 2, start_time: '08:35', end_time: '09:20' },
    { id: 'tt-10', class_id: 'cls-f4-math', day_of_week: 5, period_number: 1, start_time: '07:45', end_time: '08:30' },
  ];

  const attendance_sessions: AttendanceSessionRow[] = [
    {
      id: 'sess-live-1',
      class_id: 'cls-f1-math',
      timetable_slot_id: 'tt-4',
      session_type: 'scheduled',
      adhoc_reason: null,
      six_digit_code: '482915',
      expires_at: inTenMins,
      status: 'open',
      created_at: isoNow,
    },
    {
      id: 'sess-live-2',
      class_id: 'cls-f4-math',
      timetable_slot_id: 'tt-1',
      session_type: 'adhoc',
      adhoc_reason: 'IGCSE Paper 4 Revision Clinic',
      six_digit_code: '731904',
      expires_at: inTenMins,
      status: 'open',
      created_at: isoNow,
    },
    {
      id: 'sess-hist-1',
      class_id: 'cls-f1-math',
      timetable_slot_id: 'tt-4',
      session_type: 'scheduled',
      adhoc_reason: null,
      six_digit_code: '119204',
      expires_at: oneDayAgo,
      status: 'closed',
      created_at: oneDayAgo,
    },
    {
      id: 'sess-hist-2',
      class_id: 'cls-f3-eng',
      timetable_slot_id: 'tt-3',
      session_type: 'scheduled',
      adhoc_reason: null,
      six_digit_code: '502841',
      expires_at: twoDaysAgo,
      status: 'closed',
      created_at: twoDaysAgo,
    },
  ];

  const attendance_records: AttendanceRecordRow[] = [
    // Live session 1 partial check-ins
    { id: 'rec-1', session_id: 'sess-live-1', student_id: 'stu-102', status: 'present', check_in_method: 'code', excuse_note: null, recorded_at: isoNow },
    { id: 'rec-2', session_id: 'sess-live-1', student_id: 'stu-103', status: 'late', check_in_method: 'manual', excuse_note: null, recorded_at: isoNow },
    // Historical session 1
    { id: 'rec-3', session_id: 'sess-hist-1', student_id: 'stu-101', status: 'present', check_in_method: 'code', excuse_note: null, recorded_at: oneDayAgo },
    { id: 'rec-4', session_id: 'sess-hist-1', student_id: 'stu-102', status: 'present', check_in_method: 'code', excuse_note: null, recorded_at: oneDayAgo },
    { id: 'rec-5', session_id: 'sess-hist-1', student_id: 'stu-103', status: 'absent', check_in_method: 'manual', excuse_note: null, recorded_at: oneDayAgo },
    { id: 'rec-6', session_id: 'sess-hist-1', student_id: 'stu-104', status: 'present', check_in_method: 'code', excuse_note: null, recorded_at: oneDayAgo },
    // Historical session 2 (Form 3 English — stu-201 absent for parent excuse demo)
    { id: 'rec-7', session_id: 'sess-hist-2', student_id: 'stu-201', status: 'absent', check_in_method: 'manual', excuse_note: null, recorded_at: twoDaysAgo },
    { id: 'rec-8', session_id: 'sess-hist-2', student_id: 'stu-202', status: 'present', check_in_method: 'code', excuse_note: null, recorded_at: twoDaysAgo },
    { id: 'rec-9', session_id: 'sess-hist-2', student_id: 'stu-203', status: 'excused', check_in_method: 'manual', excuse_note: 'Medical appointment at Bokamoso Private Hospital', recorded_at: twoDaysAgo },
  ];

  const notices: NoticeRow[] = [
    {
      id: 'not-1',
      author_id: 'admin-001',
      title: 'Cambridge IGCSE Mock Examination Timetable Released',
      body: 'Form 4 students must report to the Main Hall at 07:30 CAT with transparent pencil cases and valid student ID cards. Scientific calculators are required for MATH-0580 Paper 2 & 4.',
      audience_tag: 'Form 4',
      is_pinned: 1,
      created_at: isoNow,
    },
    {
      id: 'not-2',
      author_id: 'admin-001',
      title: 'Term 1 Parent-Teacher Consultation Afternoon',
      body: 'Parents and guardians of Forms 1–4 are invited to Block 8 Campus this Friday from 14:00 to 17:00 CAT. Please submit attendance excuse notes via the Parent Portal prior to arrival.',
      audience_tag: 'parents',
      is_pinned: 1,
      created_at: isoNow,
    },
    {
      id: 'not-3',
      author_id: 'teacher-001',
      title: 'Inter-House Athletics & Botswana Debate Trials',
      body: 'Sign-ups for Botswana National Debate qualifiers and U17 Track & Field close Wednesday at 15:30. All Forms 1–4 students are encouraged to participate.',
      audience_tag: 'clubs',
      is_pinned: 0,
      created_at: oneDayAgo,
    },
    {
      id: 'not-4',
      author_id: 'teacher-002',
      title: 'Morning Gate Check-In Reminder (07:45 CAT)',
      body: 'Students arriving after 07:45 CAT will be marked Late during Period 1 registration. Ensure your 4-digit check-in PIN is active at the Form office.',
      audience_tag: 'all',
      is_pinned: 0,
      created_at: oneDayAgo,
    },
  ];

  return {
    profiles,
    parent_student_links,
    classes,
    class_enrollments,
    timetable_slots,
    attendance_sessions,
    attendance_records,
    notices,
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
