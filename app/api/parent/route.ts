import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getD1Database, getMemoryStore, type ProfileRow } from '@/lib/store';

export async function GET() {
  try {
    const auth = await getSession();
    if (!auth || auth.role !== 'parent') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = await getD1Database();
    if (db) {
      try {
        const childrenRes = await db
          .prepare(
            `SELECT p.id, p.full_name, p.student_code, p.form_level
             FROM parent_student_links psl
             JOIN profiles p ON p.id = psl.student_id
             WHERE psl.parent_id = ?`
          )
          .bind(auth.userId)
          .all();

        const children = (childrenRes.results || []) as ProfileRow[];
        if (children.length > 0) {
          const payload = [];
          for (const child of children) {
            const recsRes = await db
              .prepare(
                `SELECT ar.*, c.name AS class_name, c.subject_code, s.session_type
                 FROM attendance_records ar
                 JOIN attendance_sessions s ON s.id = ar.session_id
                 JOIN classes c ON c.id = s.class_id
                 WHERE ar.student_id = ?
                 ORDER BY ar.recorded_at DESC`
              )
              .bind(child.id)
              .all();
            const records = (recsRes.results || []) as Array<{ status: string }>;
            const total = records.length;
            const presentOrExcused = records.filter(
              (r) => r.status === 'present' || r.status === 'late' || r.status === 'excused'
            ).length;
            payload.push({
              ...child,
              attendanceRate: total > 0 ? Math.round((presentOrExcused / total) * 100) : 100,
              records,
            });
          }
          return NextResponse.json({ children: payload });
        }
      } catch {
        // Fallback below
      }
    }

    const store = getMemoryStore();
    const linkedIds = store.parent_student_links
      .filter((l) => l.parent_id === auth.userId)
      .map((l) => l.student_id);

    const children = store.profiles.filter((p) => linkedIds.includes(p.id));
    const sessionMap = new Map(store.attendance_sessions.map((s) => [s.id, s]));
    const classMap = new Map(store.classes.map((c) => [c.id, c]));

    const result = children.map((child) => {
      const records = store.attendance_records
        .filter((r) => r.student_id === child.id)
        .map((r) => {
          const sess = sessionMap.get(r.session_id);
          const cls = sess ? classMap.get(sess.class_id) : undefined;
          return {
            ...r,
            class_name: cls?.name || 'Class',
            subject_code: cls?.subject_code || '',
            session_type: sess?.session_type || 'scheduled',
          };
        })
        .sort((a, b) => (a.recorded_at < b.recorded_at ? 1 : -1));

      const total = records.length;
      const attended = records.filter(
        (r) => r.status === 'present' || r.status === 'late' || r.status === 'excused'
      ).length;

      return {
        id: child.id,
        full_name: child.full_name,
        student_code: child.student_code,
        form_level: child.form_level,
        attendanceRate: total > 0 ? Math.round((attended / total) * 100) : 100,
        records,
      };
    });

    return NextResponse.json({ children: result });
  } catch (error) {
    console.error('GET /api/parent error:', error);
    return NextResponse.json({ error: 'Failed to load parent data' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getSession();
    if (!auth || auth.role !== 'parent') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as {
      recordId?: string;
      excuseNote?: string;
      attachment?: { name?: string; type?: string; dataUrl?: string };
    };
    const rawNote = body.excuseNote?.trim();

    if (!body.recordId || !rawNote) {
      return NextResponse.json(
        { error: 'Attendance record and excuse note text are required.' },
        { status: 400 }
      );
    }

    const attachmentName = body.attachment?.name?.trim();
    const note = attachmentName ? `${rawNote}\n\n[Attachment: ${attachmentName}]` : rawNote;

    const db = await getD1Database();
    if (db) {
      try {
        await db
          .prepare('UPDATE attendance_records SET excuse_note = ? WHERE id = ?')
          .bind(note, body.recordId)
          .run();
        return NextResponse.json({ success: true });
      } catch {
        // Fallback below
      }
    }

    const store = getMemoryStore();
    const record = store.attendance_records.find((r) => r.id === body.recordId);
    if (!record) {
      return NextResponse.json({ error: 'Attendance record not found.' }, { status: 404 });
    }
    record.excuse_note = note;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('POST /api/parent error:', error);
    return NextResponse.json({ error: 'Failed to submit excuse note' }, { status: 500 });
  }
}
