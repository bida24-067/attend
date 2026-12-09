import { NextResponse, type NextRequest } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  getD1Database,
  getMemoryStore,
  type AttendanceRecordRow,
  type AttendanceSessionRow,
  type AttendanceStatus,
  type ClassRow,
  type ProfileRow,
} from '@/lib/store';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: sessionId } = await params;
    const db = await getD1Database();

    if (db) {
      try {
        const sess = (await db
          .prepare('SELECT * FROM attendance_sessions WHERE id = ?')
          .bind(sessionId)
          .first()) as AttendanceSessionRow | null;
        if (sess) {
          const cls = (await db
            .prepare('SELECT * FROM classes WHERE id = ?')
            .bind(sess.class_id)
            .first()) as ClassRow | null;
          const studentsRes = await db
            .prepare(
              `SELECT p.id, p.full_name, p.student_code, p.form_level, ar.status, ar.check_in_method, ar.excuse_note, ar.recorded_at
               FROM class_enrollments ce
               JOIN profiles p ON p.id = ce.student_id
               LEFT JOIN attendance_records ar ON ar.session_id = ? AND ar.student_id = p.id
               WHERE ce.class_id = ?
               ORDER BY p.full_name`
            )
            .bind(sessionId, sess.class_id)
            .all();

          return NextResponse.json({
            session: {
              ...sess,
              class_name: cls?.name || 'Class',
              subject_code: cls?.subject_code || '',
              form_level: cls?.form_level || '',
            },
            roster: studentsRes.results || [],
          });
        }
      } catch {
        // Fallback below
      }
    }

    const store = getMemoryStore();
    const sess = store.attendance_sessions.find((s) => s.id === sessionId);
    if (!sess) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    const cls = store.classes.find((c) => c.id === sess.class_id);
    const enrolledIds = store.class_enrollments
      .filter((e) => e.class_id === sess.class_id)
      .map((e) => e.student_id);

    const recordMap = new Map(
      store.attendance_records
        .filter((r) => r.session_id === sessionId)
        .map((r) => [r.student_id, r])
    );

    const roster = store.profiles
      .filter((p) => enrolledIds.includes(p.id))
      .sort((a, b) => a.full_name.localeCompare(b.full_name))
      .map((student: ProfileRow) => {
        const rec = recordMap.get(student.id);
        return {
          id: student.id,
          full_name: student.full_name,
          student_code: student.student_code,
          form_level: student.form_level,
          status: rec?.status || null,
          check_in_method: rec?.check_in_method || null,
          excuse_note: rec?.excuse_note || null,
          recorded_at: rec?.recorded_at || null,
        };
      });

    return NextResponse.json({
      session: {
        ...sess,
        class_name: cls?.name || 'Class',
        subject_code: cls?.subject_code || '',
        form_level: cls?.form_level || '',
      },
      roster,
    });
  } catch (error) {
    console.error('GET /api/sessions/[id] error:', error);
    return NextResponse.json({ error: 'Failed to load session' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getSession();
    if (!auth || (auth.role !== 'teacher' && auth.role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { id: sessionId } = await params;
    const body = (await request.json()) as {
      records?: Array<{ student_id: string; status: AttendanceStatus }>;
      extendMinutes?: number;
    };

    const db = await getD1Database();
    if (db) {
      try {
        if (body.extendMinutes) {
          const newExpiry = new Date(
            Date.now() + Math.min(Math.max(body.extendMinutes, 1), 30) * 60 * 1000
          ).toISOString();
          await db
            .prepare("UPDATE attendance_sessions SET expires_at = ?, status = 'open' WHERE id = ?")
            .bind(newExpiry, sessionId)
            .run();
        }

        if (body.records && body.records.length > 0) {
          const statements = body.records.map((r) =>
            db
              .prepare(
                `INSERT INTO attendance_records (id, session_id, student_id, status, check_in_method, recorded_at)
                 VALUES (lower(hex(randomblob(16))), ?, ?, ?, 'manual', datetime('now'))
                 ON CONFLICT(session_id, student_id)
                 DO UPDATE SET status = excluded.status, check_in_method = 'manual', recorded_at = datetime('now')`
              )
              .bind(sessionId, r.student_id, r.status)
          );
          await db.batch(statements);
        }

        return NextResponse.json({ success: true });
      } catch {
        // Fallback below
      }
    }

    const store = getMemoryStore();
    const sess = store.attendance_sessions.find((s) => s.id === sessionId);
    if (!sess) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    if (body.extendMinutes) {
      sess.expires_at = new Date(
        Date.now() + Math.min(Math.max(body.extendMinutes, 1), 30) * 60 * 1000
      ).toISOString();
      sess.status = 'open';
    }

    if (body.records && body.records.length > 0) {
      const nowIso = new Date().toISOString();
      for (const item of body.records) {
        const existing = store.attendance_records.find(
          (r) => r.session_id === sessionId && r.student_id === item.student_id
        );
        if (existing) {
          existing.status = item.status;
          existing.check_in_method = 'manual';
          existing.recorded_at = nowIso;
        } else {
          const created: AttendanceRecordRow = {
            id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            session_id: sessionId,
            student_id: item.student_id,
            status: item.status,
            check_in_method: 'manual',
            excuse_note: null,
            recorded_at: nowIso,
          };
          store.attendance_records.push(created);
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('PATCH /api/sessions/[id] error:', error);
    return NextResponse.json({ error: 'Failed to update session' }, { status: 500 });
  }
}
