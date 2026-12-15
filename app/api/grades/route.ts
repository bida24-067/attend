import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getMemoryStore, type GradeEntryRow } from '@/lib/store';

export const runtime = 'edge';

function computeLetterGrade(score: number, maxScore: number): string {
  if (maxScore <= 0) return 'N/A';
  const pct = (score / maxScore) * 100;
  if (pct >= 90) return 'A*';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B';
  if (pct >= 60) return 'C';
  if (pct >= 50) return 'D';
  return 'F';
}

export async function GET(request: Request) {
  try {
    const auth = await getSession();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const classId = searchParams.get('classId');
    const studentId = searchParams.get('studentId');
    const studentQuery = searchParams.get('studentQuery')?.trim().toLowerCase();

    const store = getMemoryStore();

    if (studentQuery !== undefined && (auth.role === 'teacher' || auth.role === 'admin')) {
      let pool = store.profiles.filter((p) => p.role === 'student');
      if (classId) {
        const enrolledIds = new Set(
          store.class_enrollments.filter((e) => e.class_id === classId).map((e) => e.student_id)
        );
        pool = pool.filter((p) => enrolledIds.has(p.id));
      }
      const matchedStudents = pool
        .filter(
          (p) =>
            p.full_name.toLowerCase().includes(studentQuery) ||
            (p.student_code || '').toLowerCase().includes(studentQuery)
        )
        .slice(0, 25)
        .map((p) => ({
          id: p.id,
          full_name: p.full_name,
          student_code: p.student_code,
          form_level: p.form_level,
        }));
      return NextResponse.json({ matchedStudents });
    }
    const classMap = new Map(store.classes.map((c) => [c.id, c]));
    const profileMap = new Map(store.profiles.map((p) => [p.id, p]));

    let entries = store.grade_entries;

    if (auth.role === 'teacher') {
      const myClassIds = new Set(
        store.classes.filter((c) => c.teacher_id === auth.userId).map((c) => c.id)
      );
      entries = entries.filter((g) => myClassIds.has(g.class_id));
      if (classId) {
        entries = entries.filter((g) => g.class_id === classId);
      }
    } else if (auth.role === 'student') {
      entries = entries.filter((g) => g.student_id === auth.userId && g.published);
    } else if (auth.role === 'parent') {
      const linkedIds = new Set(
        store.parent_student_links
          .filter((l) => l.parent_id === auth.userId)
          .map((l) => l.student_id)
      );
      entries = entries.filter((g) => linkedIds.has(g.student_id) && g.published);
      if (studentId) {
        entries = entries.filter((g) => g.student_id === studentId);
      }
    } else if (auth.role === 'admin') {
      if (classId) entries = entries.filter((g) => g.class_id === classId);
      if (studentId) entries = entries.filter((g) => g.student_id === studentId);
    }

    const enriched = entries
      .map((g) => {
        const cls = classMap.get(g.class_id);
        const student = profileMap.get(g.student_id);
        return {
          ...g,
          class_name: cls?.name || 'Class',
          subject_code: cls?.subject_code || '',
          form_level: cls?.form_level || '',
          student_name: student?.full_name || 'Student',
          student_code: student?.student_code || '',
        };
      })
      .sort((a, b) => (a.recorded_at < b.recorded_at ? 1 : -1));

    // Also return teacher's classes & enrollments if teacher/admin
    const myClasses =
      auth.role === 'teacher'
        ? store.classes.filter((c) => c.teacher_id === auth.userId)
        : auth.role === 'admin'
          ? store.classes
          : [];

    const enrollments = myClasses.map((cls) => {
      const studentIds = store.class_enrollments
        .filter((e) => e.class_id === cls.id)
        .map((e) => e.student_id);
      let students = store.profiles
        .filter((p) => studentIds.includes(p.id))
        .map((p) => ({
          id: p.id,
          full_name: p.full_name,
          student_code: p.student_code,
          form_level: p.form_level,
        }));
      if (students.length === 0) {
        students = store.profiles
          .filter((p) => p.role === 'student' && (!cls.form_level || p.form_level === cls.form_level))
          .map((p) => ({
            id: p.id,
            full_name: p.full_name,
            student_code: p.student_code,
            form_level: p.form_level,
          }));
      }
      return { classId: cls.id, students };
    });

    return NextResponse.json({
      grades: enriched,
      classes: myClasses,
      enrollments,
    });
  } catch (error) {
    console.error('GET /api/grades error:', error);
    return NextResponse.json({ error: 'Failed to load grades' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getSession();
    if (!auth || (auth.role !== 'teacher' && auth.role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as {
      classId?: string;
      studentId?: string;
      title?: string;
      category?: string;
      score?: number;
      maxScore?: number;
      comment?: string;
      published?: boolean;
    };

    if (
      !body.classId ||
      !body.studentId ||
      !body.title?.trim() ||
      typeof body.score !== 'number' ||
      typeof body.maxScore !== 'number' ||
      body.maxScore <= 0
    ) {
      return NextResponse.json(
        { error: 'Class, student, title, score, and positive maxScore are required.' },
        { status: 400 }
      );
    }

    const store = getMemoryStore();
    const entry: GradeEntryRow = {
      id: `grd_${crypto.randomUUID().slice(0, 8)}`,
      class_id: body.classId,
      student_id: body.studentId,
      teacher_id: auth.userId,
      title: body.title.trim(),
      category: body.category || 'assignment',
      score: body.score,
      max_score: body.maxScore,
      letter_grade: computeLetterGrade(body.score, body.maxScore),
      comment: body.comment?.trim() || null,
      published: Boolean(body.published),
      recorded_at: new Date().toISOString(),
    };

    store.grade_entries.push(entry);

    return NextResponse.json({ success: true, grade: entry });
  } catch (error) {
    console.error('POST /api/grades error:', error);
    return NextResponse.json({ error: 'Failed to save grade' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await getSession();
    if (!auth || (auth.role !== 'teacher' && auth.role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as {
      gradeId?: string;
      classId?: string;
      published?: boolean;
    };

    if (typeof body.published !== 'boolean' || (!body.gradeId && !body.classId)) {
      return NextResponse.json(
        { error: 'published boolean and either gradeId or classId are required.' },
        { status: 400 }
      );
    }

    const store = getMemoryStore();
    if (body.classId) {
      let updatedCount = 0;
      for (const g of store.grade_entries) {
        if (g.class_id === body.classId && g.published !== body.published) {
          g.published = body.published;
          updatedCount += 1;
        }
      }
      return NextResponse.json({ success: true, updatedCount });
    }

    const entry = store.grade_entries.find((g) => g.id === body.gradeId);
    if (!entry) {
      return NextResponse.json({ error: 'Grade entry not found.' }, { status: 404 });
    }

    entry.published = body.published;
    return NextResponse.json({ success: true, grade: entry });
  } catch (error) {
    console.error('PATCH /api/grades error:', error);
    return NextResponse.json({ error: 'Failed to update grade' }, { status: 500 });
  }
}
