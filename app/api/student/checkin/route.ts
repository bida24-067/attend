import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getGaboroneNow } from '@/lib/gaborone-time';
import {
  getD1Database,
  getMemoryStore,
  type AttendanceRecordRow,
  type AttendanceSessionRow,
  type ClassRow,
  type ProfileRow,
} from '@/lib/store';

export async function GET() {
  try {
    const auth = await getSession();
    if (!auth || auth.role !== 'student') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const gaboroneNow = getGaboroneNow();
    const db = await getD1Database();

    if (db) {
      try {
        const student = (await db
          .prepare('SELECT id, full_name, email, student_code, form_level FROM profiles WHERE id = ?')
          .bind(auth.userId)
          .first()) as ProfileRow | null;

        if (student) {
          const classesRes = await db
            .prepare(
              `SELECT c.* FROM class_enrollments ce
               JOIN classes c ON c.id = ce.class_id
               WHERE ce.student_id = ?`
            )
            .bind(student.id)
            .all();
          const classes = (classesRes.results || []) as ClassRow[];

          const recordsRes = await db
            .prepare(
              `SELECT ar.*, s.class_id, s.session_type, s.created_at AS session_date, c.name AS class_name, c.subject_code
               FROM attendance_records ar
               JOIN attendance_sessions s ON s.id = ar.session_id
               JOIN classes c ON c.id = s.class_id
               WHERE ar.student_id = ?
               ORDER BY ar.recorded_at DESC`
            )
            .bind(student.id)
            .all();

          const records = (recordsRes.results || []) as Array<
            AttendanceRecordRow & { class_id: string; class_name: string; subject_code: string }
          >;

          const subjectStats = classes.map((cls) => {
            const clsRecords = records.filter((r) => r.class_id === cls.id);
            const total = clsRecords.length;
            const attended = clsRecords.filter(
              (r) => r.status === 'present' || r.status === 'late' || r.status === 'excused'
            ).length;
            const pct = total > 0 ? Math.round((attended / total) * 100) : 100;
            return {
              class_id: cls.id,
              class_name: cls.name,
              subject_code: cls.subject_code,
              total_sessions: total,
              attended_sessions: attended,
              percentage: pct,
            };
          });

          const timetableRes = await db
            .prepare(
              `SELECT ts.*, c.name AS class_name, c.subject_code
               FROM timetable_slots ts
               JOIN class_enrollments ce ON ce.class_id = ts.class_id
               JOIN classes c ON c.id = ts.class_id
               WHERE ce.student_id = ?
               ORDER BY ts.day_of_week, ts.period_number`
            )
            .bind(student.id)
            .all();

          const openSessionsRes = await db
            .prepare(
              `SELECT s.id, s.six_digit_code, s.expires_at, c.name AS class_name
               FROM attendance_sessions s
               JOIN class_enrollments ce ON ce.class_id = s.class_id
               JOIN classes c ON c.id = s.class_id
               WHERE ce.student_id = ? AND s.status = 'open' AND s.expires_at > ?`
            )
            .bind(student.id, new Date().toISOString())
            .all();

          return NextResponse.json({
            student,
            gaboroneNow,
            subjectStats,
            recentRecords: records.slice(0, 12),
            timetable: timetableRes.results || [],
            activeSessionsHint: openSessionsRes.results || [],
          });
        }
      } catch {
        // Fallback below
      }
    }

    const store = getMemoryStore();
    const student =
      store.profiles.find((p) => p.id === auth.userId) ||
      store.profiles.find((p) => p.role === 'student');

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    const enrolledClassIds = store.class_enrollments
      .filter((e) => e.student_id === student.id)
      .map((e) => e.class_id);

    const classes = store.classes.filter((c) => enrolledClassIds.includes(c.id));
    const classMap = new Map(store.classes.map((c) => [c.id, c]));
    const sessionMap = new Map(store.attendance_sessions.map((s) => [s.id, s]));

    const records = store.attendance_records
      .filter((r) => r.student_id === student.id)
      .map((r) => {
        const sess = sessionMap.get(r.session_id);
        const cls = sess ? classMap.get(sess.class_id) : undefined;
        return {
          ...r,
          class_id: sess?.class_id || '',
          class_name: cls?.name || 'Class',
          subject_code: cls?.subject_code || '',
          session_type: sess?.session_type || 'scheduled',
        };
      })
      .sort((a, b) => (a.recorded_at < b.recorded_at ? 1 : -1));

    const subjectStats = classes.map((cls) => {
      const clsRecords = records.filter((r) => r.class_id === cls.id);
      const total = clsRecords.length;
      const attended = clsRecords.filter(
        (r) => r.status === 'present' || r.status === 'late' || r.status === 'excused'
      ).length;
      return {
        class_id: cls.id,
        class_name: cls.name,
        subject_code: cls.subject_code,
        total_sessions: total,
        attended_sessions: attended,
        percentage: total > 0 ? Math.round((attended / total) * 100) : 100,
      };
    });

    const timetable = store.timetable_slots
      .filter((t) => enrolledClassIds.includes(t.class_id))
      .map((t) => ({
        ...t,
        class_name: classMap.get(t.class_id)?.name || 'Class',
        subject_code: classMap.get(t.class_id)?.subject_code || '',
      }))
      .sort((a, b) => a.day_of_week - b.day_of_week || a.period_number - b.period_number);

    const nowIso = new Date().toISOString();
    const activeSessionsHint = store.attendance_sessions
      .filter(
        (s) =>
          s.status === 'open' &&
          s.expires_at > nowIso &&
          enrolledClassIds.includes(s.class_id)
      )
      .map((s) => ({
        id: s.id,
        six_digit_code: s.six_digit_code,
        expires_at: s.expires_at,
        class_name: classMap.get(s.class_id)?.name || 'Class',
      }));

    return NextResponse.json({
      student: {
        id: student.id,
        full_name: student.full_name,
        email: student.email,
        student_code: student.student_code,
        form_level: student.form_level,
      },
      gaboroneNow,
      subjectStats,
      recentRecords: records.slice(0, 12),
      timetable,
      activeSessionsHint,
    });
  } catch (error) {
    console.error('GET /api/student/checkin error:', error);
    return NextResponse.json({ error: 'Failed to load student dashboard' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getSession();
    if (!auth || auth.role !== 'student') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as { code?: string };
    const code = body.code?.trim();

    if (!code || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: 'Please enter a valid 6-digit numeric check-in code.' },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const db = await getD1Database();

    if (db) {
      try {
        const sess = (await db
          .prepare(
            "SELECT * FROM attendance_sessions WHERE six_digit_code = ? AND status = 'open' ORDER BY created_at DESC LIMIT 1"
          )
          .bind(code)
          .first()) as AttendanceSessionRow | null;

        if (!sess) {
          return NextResponse.json(
            { error: 'No active attendance session matches that 6-digit code.' },
            { status: 404 }
          );
        }

        if (sess.expires_at <= nowIso) {
          return NextResponse.json(
            { error: 'This session code has expired. Ask your teacher to reopen or mark you manually.' },
            { status: 410 }
          );
        }

        const enrolled = await db
          .prepare('SELECT 1 FROM class_enrollments WHERE class_id = ? AND student_id = ?')
          .bind(sess.class_id, auth.userId)
          .first();

        if (!enrolled) {
          return NextResponse.json(
            { error: 'You are not enrolled in the class for this session code.' },
            { status: 403 }
          );
        }

        await db
          .prepare(
            `INSERT INTO attendance_records (id, session_id, student_id, status, check_in_method, recorded_at)
             VALUES (lower(hex(randomblob(16))), ?, ?, 'present', 'code', datetime('now'))
             ON CONFLICT(session_id, student_id)
             DO UPDATE SET status = 'present', check_in_method = 'code', recorded_at = datetime('now')`
          )
          .bind(sess.id, auth.userId)
          .run();

        const cls = (await db
          .prepare('SELECT name FROM classes WHERE id = ?')
          .bind(sess.class_id)
          .first()) as { name: string } | null;

        return NextResponse.json({
          success: true,
          className: cls?.name || 'Class',
          message: 'Checked in successfully!',
        });
      } catch {
        // Fallback below
      }
    }

    const store = getMemoryStore();
    const sess = store.attendance_sessions.find(
      (s) => s.six_digit_code === code && s.status === 'open'
    );

    if (!sess) {
      return NextResponse.json(
        { error: 'No active attendance session matches that 6-digit code.' },
        { status: 404 }
      );
    }

    if (sess.expires_at <= nowIso) {
      return NextResponse.json(
        { error: 'This session code has expired. Ask your teacher to reopen or mark you manually.' },
        { status: 410 }
      );
    }

    const isEnrolled = store.class_enrollments.some(
      (e) => e.class_id === sess.class_id && e.student_id === auth.userId
    );
    if (!isEnrolled) {
      return NextResponse.json(
        { error: 'You are not enrolled in the class for this session code.' },
        { status: 403 }
      );
    }

    const existing = store.attendance_records.find(
      (r) => r.session_id === sess.id && r.student_id === auth.userId
    );
    if (existing) {
      existing.status = 'present';
      existing.check_in_method = 'code';
      existing.recorded_at = nowIso;
    } else {
      store.attendance_records.push({
        id: `rec-${Date.now()}`,
        session_id: sess.id,
        student_id: auth.userId,
        status: 'present',
        check_in_method: 'code',
        excuse_note: null,
        recorded_at: nowIso,
      });
    }

    const cls = store.classes.find((c) => c.id === sess.class_id);

    return NextResponse.json({
      success: true,
      className: cls?.name || 'Class',
      message: 'Checked in successfully!',
    });
  } catch (error) {
    console.error('POST /api/student/checkin error:', error);
    return NextResponse.json({ error: 'Check-in failed' }, { status: 500 });
  }
}
