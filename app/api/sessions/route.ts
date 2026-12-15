import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  getD1Database,
  getMemoryStore,
  newCode,
  type AttendanceSessionRow,
  type ClassRow,
} from '@/lib/store';

export async function GET() {
  try {
    const db = await getD1Database();
    if (db) {
      try {
        const res = await db
          .prepare(
            `SELECT s.*, c.name AS class_name, c.subject_code, c.form_level,
                    (SELECT COUNT(*) FROM class_enrollments ce WHERE ce.class_id = s.class_id) AS enrolled_count,
                    (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = s.id AND ar.status = 'present') AS present_count
             FROM attendance_sessions s
             JOIN classes c ON c.id = s.class_id
             ORDER BY s.created_at DESC`
          )
          .all();
        return NextResponse.json({ sessions: res.results || [] });
      } catch {
        // Fallback below
      }
    }

    const store = getMemoryStore();
    const classMap = new Map(store.classes.map((c) => [c.id, c]));

    const sessions = store.attendance_sessions
      .map((s) => {
        const cls = classMap.get(s.class_id);
        const enrolledCount = store.class_enrollments.filter(
          (e) => e.class_id === s.class_id
        ).length;
        const checkedInCount = store.attendance_records.filter(
          (r) => r.session_id === s.id && (r.status === 'present' || r.status === 'late')
        ).length;
        return {
          ...s,
          class_name: cls?.name || 'Unknown Class',
          subject_code: cls?.subject_code || '',
          form_level: cls?.form_level || '',
          enrolled_count: enrolledCount,
          present_count: checkedInCount,
        };
      })
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

    return NextResponse.json({ sessions });
  } catch (error) {
    console.error('GET /api/sessions error:', error);
    return NextResponse.json({ error: 'Failed to load sessions' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'teacher' && session.role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const body = (await request.json()) as {
      class_id?: string;
      session_type?: 'scheduled' | 'adhoc';
      adhoc_reason?: string;
      timetable_slot_id?: string;
      duration_minutes?: number;
    };

    if (!body.class_id) {
      return NextResponse.json({ error: 'Class selection is required.' }, { status: 400 });
    }

    const durationMins = Math.min(Math.max(Number(body.duration_minutes) || 5, 1), 60);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + durationMins * 60 * 1000).toISOString();

    const newSession: AttendanceSessionRow = {
      id: `sess-${Date.now()}`,
      class_id: body.class_id,
      timetable_slot_id: body.timetable_slot_id || null,
      session_type: body.session_type === 'adhoc' ? 'adhoc' : 'scheduled',
      adhoc_reason: body.adhoc_reason?.trim() || null,
      six_digit_code: newCode(),
      expires_at: expiresAt,
      status: 'open',
      created_at: now.toISOString(),
    };

    const db = await getD1Database();
    if (db) {
      try {
        const cls = (await db
          .prepare('SELECT * FROM classes WHERE id = ?')
          .bind(body.class_id)
          .first()) as ClassRow | null;
        if (!cls) {
          return NextResponse.json({ error: 'Class not found.' }, { status: 404 });
        }

        await db
          .prepare(
            `INSERT INTO attendance_sessions (id, class_id, timetable_slot_id, session_type, adhoc_reason, six_digit_code, expires_at, status, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?)`
          )
          .bind(
            newSession.id,
            newSession.class_id,
            newSession.timetable_slot_id,
            newSession.session_type,
            newSession.adhoc_reason,
            newSession.six_digit_code,
            newSession.expires_at,
            newSession.created_at
          )
          .run();

        return NextResponse.json(
          {
            success: true,
            session: { ...newSession, class_name: cls.name, form_level: cls.form_level },
          },
          { status: 201 }
        );
      } catch {
        // Fallback below
      }
    }

    const store = getMemoryStore();
    const cls = store.classes.find((c) => c.id === body.class_id);
    if (!cls) {
      return NextResponse.json({ error: 'Class not found.' }, { status: 404 });
    }
    if (session.role === 'teacher' && cls.teacher_id !== session.userId) {
      return NextResponse.json(
        { error: 'You can only create attendance rosters for your assigned/timetabled classes.' },
        { status: 403 }
      );
    }
    store.attendance_sessions.unshift(newSession);

    return NextResponse.json(
      {
        success: true,
        session: {
          ...newSession,
          class_name: cls.name,
          subject_code: cls.subject_code,
          form_level: cls.form_level,
          enrolled_count: store.class_enrollments.filter((e) => e.class_id === cls.id).length,
          present_count: 0,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/sessions error:', error);
    return NextResponse.json({ error: 'Failed to create session' }, { status: 500 });
  }
}
