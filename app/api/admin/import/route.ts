import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { generateFourDigitPin } from '@/lib/crypto';
import { getD1Database, getMemoryStore, hashPin, type ProfileRow } from '@/lib/store';

interface CsvImportRow {
  student_code: string;
  full_name: string;
  form_level: string;
  parent_name?: string;
  parent_email?: string;
  class_codes?: string;
}

const VALID_FORMS = ['Form 1', 'Form 2', 'Form 3', 'Form 4'];

export async function GET() {
  try {
    const auth = await getSession();
    if (!auth || auth.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const store = getMemoryStore();
    const db = await getD1Database();

    if (db) {
      try {
        const profilesRes = await db
          .prepare('SELECT id, role, full_name, email, student_code, form_level, created_at FROM profiles')
          .all();
        const classesRes = await db.prepare('SELECT * FROM classes').all();
        const recordsRes = await db
          .prepare(
            `SELECT ar.*, p.full_name AS student_name, p.student_code, p.form_level, c.name AS class_name
             FROM attendance_records ar
             JOIN profiles p ON p.id = ar.student_id
             JOIN attendance_sessions s ON s.id = ar.session_id
             JOIN classes c ON c.id = s.class_id
             ORDER BY ar.recorded_at DESC`
          )
          .all();

        const profiles = (profilesRes.results || []) as ProfileRow[];
        const students = profiles.filter((p) => p.role === 'student');
        const records = (recordsRes.results || []) as Array<{
          id: string;
          status: string;
          excuse_note: string | null;
          student_name: string;
          student_code: string;
          form_level: string;
          class_name: string;
          recorded_at: string;
        }>;

        const formBreakdown = VALID_FORMS.map((form) => {
          const formStudents = students.filter((s) => s.form_level === form).length;
          const formRecs = records.filter((r) => r.form_level === form);
          const attended = formRecs.filter(
            (r) => r.status === 'present' || r.status === 'late' || r.status === 'excused'
          ).length;
          return {
            formLevel: form,
            studentCount: formStudents,
            attendanceRate: formRecs.length > 0 ? Math.round((attended / formRecs.length) * 100) : 100,
          };
        });

        return NextResponse.json({
          stats: {
            totalStudents: students.length,
            totalTeachers: profiles.filter((p) => p.role === 'teacher').length,
            totalClasses: (classesRes.results || []).length,
            pendingExcuses: records.filter((r) => r.excuse_note && r.status !== 'excused').length,
          },
          formBreakdown,
          students,
          excuseRequests: records.filter((r) => Boolean(r.excuse_note)),
        });
      } catch {
        // Fallback below
      }
    }

    const students = store.profiles.filter((p) => p.role === 'student');
    const sessionMap = new Map(store.attendance_sessions.map((s) => [s.id, s]));
    const classMap = new Map(store.classes.map((c) => [c.id, c]));
    const profileMap = new Map(store.profiles.map((p) => [p.id, p]));

    const enrichedRecords = store.attendance_records.map((r) => {
      const student = profileMap.get(r.student_id);
      const sess = sessionMap.get(r.session_id);
      const cls = sess ? classMap.get(sess.class_id) : undefined;
      return {
        ...r,
        student_name: student?.full_name || 'Student',
        student_code: student?.student_code || '',
        form_level: student?.form_level || '',
        class_name: cls?.name || 'Class',
      };
    });

    const formBreakdown = VALID_FORMS.map((form) => {
      const count = students.filter((s) => s.form_level === form).length;
      const formRecs = enrichedRecords.filter((r) => r.form_level === form);
      const attended = formRecs.filter(
        (r) => r.status === 'present' || r.status === 'late' || r.status === 'excused'
      ).length;
      return {
        formLevel: form,
        studentCount: count,
        attendanceRate: formRecs.length > 0 ? Math.round((attended / formRecs.length) * 100) : 100,
      };
    });

    return NextResponse.json({
      stats: {
        totalStudents: students.length,
        totalTeachers: store.profiles.filter((p) => p.role === 'teacher').length,
        totalClasses: store.classes.length,
        pendingExcuses: enrichedRecords.filter((r) => r.excuse_note && r.status !== 'excused').length,
      },
      formBreakdown,
      students: students.map(({ pin_hash: _omit, ...rest }) => rest),
      excuseRequests: enrichedRecords.filter((r) => Boolean(r.excuse_note)),
    });
  } catch (error) {
    console.error('GET /api/admin/import error:', error);
    return NextResponse.json({ error: 'Failed to load admin overview' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getSession();
    if (!auth || auth.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const body = (await request.json()) as { rows?: CsvImportRow[] };
    const rows = body.rows || [];
    if (rows.length === 0) {
      return NextResponse.json({ error: 'No CSV rows provided.' }, { status: 400 });
    }

    const invalidRow = rows.find(
      (r) => !r.student_code?.trim() || !r.full_name?.trim() || !VALID_FORMS.includes(r.form_level?.trim())
    );
    if (invalidRow) {
      return NextResponse.json(
        {
          error: `Invalid row for "${invalidRow.student_code || 'unknown'}". Form level must be Form 1, Form 2, Form 3, or Form 4.`,
        },
        { status: 400 }
      );
    }

    const generatedPins: Array<{
      student_code: string;
      full_name: string;
      form_level: string;
      pin: string;
      parent_email?: string;
    }> = [];

    const store = getMemoryStore();
    const db = await getD1Database();
    const nowIso = new Date().toISOString();

    // Chunk into batches of 20 rows (strictly below D1's 100 bound-parameter limit per batch)
    for (let i = 0; i < rows.length; i += 20) {
      const chunk = rows.slice(i, i + 20);
      const batchStatements = [];

      for (const row of chunk) {
        const pin = generateFourDigitPin();
        const pinHash = await hashPin(pin);
        const studentCode = row.student_code.trim().toUpperCase();
        const fullName = row.full_name.trim();
        const formLevel = row.form_level.trim();
        const studentId = `stu-${studentCode.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;

        generatedPins.push({
          student_code: studentCode,
          full_name: fullName,
          form_level: formLevel,
          pin,
          parent_email: row.parent_email?.trim(),
        });

        if (db) {
          batchStatements.push(
            db
              .prepare(
                `INSERT INTO profiles (id, role, full_name, email, student_code, form_level, pin_hash, created_at)
                 VALUES (?, 'student', ?, ?, ?, ?, ?, ?)
                 ON CONFLICT(student_code) DO UPDATE SET full_name = excluded.full_name, form_level = excluded.form_level, pin_hash = excluded.pin_hash`
              )
              .bind(
                studentId,
                fullName,
                `${studentCode.toLowerCase()}@gaboroneintl.bw`,
                studentCode,
                formLevel,
                pinHash,
                nowIso
              )
          );

          if (row.parent_email?.trim() && row.parent_name?.trim()) {
            const parentEmail = row.parent_email.trim().toLowerCase();
            const parentId = `parent-${parentEmail.replace(/[^a-z0-9]/g, '-')}`;
            batchStatements.push(
              db
                .prepare(
                  `INSERT OR IGNORE INTO profiles (id, role, full_name, email, created_at)
                   VALUES (?, 'parent', ?, ?, ?)`
                )
                .bind(parentId, row.parent_name.trim(), parentEmail, nowIso)
            );
            batchStatements.push(
              db
                .prepare(
                  `INSERT OR IGNORE INTO parent_student_links (parent_id, student_id)
                   SELECT p.id, s.id FROM profiles p, profiles s
                   WHERE LOWER(p.email) = ? AND UPPER(s.student_code) = ?`
                )
                .bind(parentEmail, studentCode)
            );
          }

          if (row.class_codes?.trim()) {
            const codes = row.class_codes.split(/[;|]/).map((c) => c.trim().toUpperCase());
            for (const cCode of codes) {
              batchStatements.push(
                db
                  .prepare(
                    `INSERT OR IGNORE INTO class_enrollments (class_id, student_id)
                     SELECT c.id, s.id FROM classes c, profiles s
                     WHERE UPPER(c.subject_code) = ? AND UPPER(s.student_code) = ?`
                  )
                  .bind(cCode, studentCode)
              );
            }
          }
        } else {
          const existing = store.profiles.find((p) => p.student_code === studentCode);
          if (existing) {
            existing.full_name = fullName;
            existing.form_level = formLevel;
            existing.pin_hash = pinHash;
          } else {
            store.profiles.push({
              id: studentId,
              role: 'student',
              full_name: fullName,
              email: `${studentCode.toLowerCase()}@gaboroneintl.bw`,
              student_code: studentCode,
              form_level: formLevel,
              pin_hash: pinHash,
              password_hash: null,
              must_change_password: false,
              created_at: nowIso,
            });
          }

          if (row.parent_email?.trim() && row.parent_name?.trim()) {
            const parentEmail = row.parent_email.trim().toLowerCase();
            let parent = store.profiles.find((p) => p.email?.toLowerCase() === parentEmail);
            if (!parent) {
              parent = {
                id: `parent-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                role: 'parent',
                full_name: row.parent_name.trim(),
                email: parentEmail,
                student_code: null,
                form_level: null,
                pin_hash: null,
                password_hash: null,
                must_change_password: false,
                created_at: nowIso,
              };
              store.profiles.push(parent!);
            }
            if (
              !store.parent_student_links.some(
                (l) => l.parent_id === parent!.id && l.student_id === studentId
              )
            ) {
              store.parent_student_links.push({ parent_id: parent.id, student_id: studentId });
            }
          }

          if (row.class_codes?.trim()) {
            const codes = row.class_codes.split(/[;|]/).map((c) => c.trim().toUpperCase());
            for (const cCode of codes) {
              const cls = store.classes.find((c) => c.subject_code.toUpperCase() === cCode);
              if (
                cls &&
                !store.class_enrollments.some(
                  (e) => e.class_id === cls.id && e.student_id === studentId
                )
              ) {
                store.class_enrollments.push({ class_id: cls.id, student_id: studentId });
              }
            }
          }
        }
      }

      if (db && batchStatements.length > 0) {
        try {
          await db.batch(batchStatements);
        } catch {
          // Non-fatal fallback
        }
      }
    }

    return NextResponse.json({
      success: true,
      importedCount: generatedPins.length,
      pinSheet: generatedPins,
    });
  } catch (error) {
    console.error('POST /api/admin/import error:', error);
    return NextResponse.json({ error: 'CSV import failed' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await getSession();
    if (!auth || auth.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const body = (await request.json()) as {
      recordId?: string;
      status?: 'excused' | 'absent';
    };

    if (!body.recordId || (body.status !== 'excused' && body.status !== 'absent')) {
      return NextResponse.json({ error: 'Invalid record update' }, { status: 400 });
    }

    const db = await getD1Database();
    if (db) {
      try {
        await db
          .prepare('UPDATE attendance_records SET status = ? WHERE id = ?')
          .bind(body.status, body.recordId)
          .run();
        return NextResponse.json({ success: true });
      } catch {
        // Fallback below
      }
    }

    const store = getMemoryStore();
    const record = store.attendance_records.find((r) => r.id === body.recordId);
    if (!record) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }
    record.status = body.status;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('PATCH /api/admin/import error:', error);
    return NextResponse.json({ error: 'Failed to update excuse status' }, { status: 500 });
  }
}
