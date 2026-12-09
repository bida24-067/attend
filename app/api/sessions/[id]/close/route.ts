import { NextResponse, type NextRequest } from 'next/server';
import { getSession } from '@/lib/auth';
import { getD1Database, getMemoryStore } from '@/lib/store';

async function sendParentAbsenceEmails(
  absentees: Array<{ studentName: string; studentCode: string | null; className: string; parentEmails: string[] }>
): Promise<number> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || absentees.length === 0) return 0;

  let sentCount = 0;
  try {
    const { Resend } = await import('resend');
    const resend = new Resend(apiKey);
    for (const item of absentees) {
      for (const to of item.parentEmails) {
        await resend.emails.send({
          from: 'GIS Attendance <attendance@gaboroneintl.bw>',
          to,
          subject: `GIS Absence Notice: ${item.studentName} (${item.className})`,
          html: `<p>Dear Parent/Guardian,</p>
                 <p><strong>${item.studentName}</strong> (${item.studentCode || 'Student'}) was marked <strong>Absent</strong> for <strong>${item.className}</strong>.</p>
                 <p>Please sign in to the GIS Parent Portal to submit an excuse note if this absence was planned.</p>
                 <p>— Gaborone International School</p>`,
        });
        sentCount += 1;
      }
    }
  } catch (err) {
    console.warn('Resend alert dispatch skipped or failed:', err);
  }
  return sentCount;
}

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getSession();
    if (!auth || (auth.role !== 'teacher' && auth.role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { id: sessionId } = await params;
    const db = await getD1Database();

    if (db) {
      try {
        await db
          .prepare("UPDATE attendance_sessions SET status = 'closed' WHERE id = ?")
          .bind(sessionId)
          .run();

        const unchecked = await db
          .prepare(
            `SELECT ce.student_id, p.full_name, p.student_code, c.name AS class_name
             FROM class_enrollments ce
             JOIN attendance_sessions s ON s.class_id = ce.class_id
             JOIN classes c ON c.id = s.class_id
             JOIN profiles p ON p.id = ce.student_id
             LEFT JOIN attendance_records ar ON ar.session_id = ? AND ar.student_id = ce.student_id
             WHERE s.id = ? AND ar.id IS NULL`
          )
          .bind(sessionId, sessionId)
          .all();

        const students = (unchecked.results || []) as Array<{
          student_id: string;
          full_name: string;
          student_code: string | null;
          class_name: string;
        }>;

        if (students.length > 0) {
          const statements = students.map(({ student_id }) =>
            db
              .prepare(
                `INSERT INTO attendance_records (id, session_id, student_id, status, check_in_method, recorded_at)
                 VALUES (lower(hex(randomblob(16))), ?, ?, 'absent', 'manual', datetime('now'))`
              )
              .bind(sessionId, student_id)
          );
          await db.batch(statements);
        }

        const parentAlertsPayload = [];
        for (const st of students) {
          const parentsRes = await db
            .prepare(
              `SELECT p.email FROM parent_student_links psl
               JOIN profiles p ON p.id = psl.parent_id
               WHERE psl.student_id = ? AND p.email IS NOT NULL`
            )
            .bind(st.student_id)
            .all();
          const parentEmails = ((parentsRes.results || []) as Array<{ email: string }>).map(
            (r) => r.email
          );
          if (parentEmails.length > 0) {
            parentAlertsPayload.push({
              studentName: st.full_name,
              studentCode: st.student_code,
              className: st.class_name,
              parentEmails,
            });
          }
        }

        const alertsSent = await sendParentAbsenceEmails(parentAlertsPayload);

        return NextResponse.json({
          success: true,
          absentCount: students.length,
          alertsQueued: parentAlertsPayload.length,
          alertsSent,
          message: 'Session closed and unchecked students marked absent',
        });
      } catch {
        // Fallback below
      }
    }

    const store = getMemoryStore();
    const sess = store.attendance_sessions.find((s) => s.id === sessionId);
    if (!sess) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }
    sess.status = 'closed';

    const cls = store.classes.find((c) => c.id === sess.class_id);
    const enrolledIds = store.class_enrollments
      .filter((e) => e.class_id === sess.class_id)
      .map((e) => e.student_id);

    const existingIds = new Set(
      store.attendance_records
        .filter((r) => r.session_id === sessionId)
        .map((r) => r.student_id)
    );

    const uncheckedIds = enrolledIds.filter((id) => !existingIds.has(id));
    const nowIso = new Date().toISOString();
    const absenteesPayload = [];

    for (const studentId of uncheckedIds) {
      store.attendance_records.push({
        id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        session_id: sessionId,
        student_id: studentId,
        status: 'absent',
        check_in_method: 'manual',
        excuse_note: null,
        recorded_at: nowIso,
      });

      const student = store.profiles.find((p) => p.id === studentId);
      const parentIds = store.parent_student_links
        .filter((l) => l.student_id === studentId)
        .map((l) => l.parent_id);
      const parentEmails = store.profiles
        .filter((p) => parentIds.includes(p.id) && p.email)
        .map((p) => p.email as string);

      if (student && parentEmails.length > 0) {
        absenteesPayload.push({
          studentName: student.full_name,
          studentCode: student.student_code,
          className: cls?.name || 'Class',
          parentEmails,
        });
      }
    }

    const alertsSent = await sendParentAbsenceEmails(absenteesPayload);

    return NextResponse.json({
      success: true,
      absentCount: uncheckedIds.length,
      alertsQueued: absenteesPayload.length,
      alertsSent,
      message: 'Session closed and absent records inserted',
    });
  } catch (error) {
    console.error('Error closing session:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
