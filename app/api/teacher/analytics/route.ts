import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  getD1Database,
  getMemoryStore,
  type AttendanceSessionRow,
  type ClassRow,
  type AttendanceRecordRow,
  type ClassEnrollmentRow,
} from '@/lib/store';
import { computeTeacherAnalytics, type AnalyticsFilters } from '@/lib/teacher-analytics';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'teacher') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const db = await getD1Database();

    let sessions: AttendanceSessionRow[] = [];
    let classes: ClassRow[] = [];
    let records: AttendanceRecordRow[] = [];
    let enrollments: ClassEnrollmentRow[] = [];

    if (db) {
      try {
        const sessRes = await db.prepare('SELECT * FROM attendance_sessions').all();
        const clsRes = await db.prepare('SELECT * FROM classes').all();
        const recRes = await db.prepare('SELECT * FROM attendance_records').all();
        const enrRes = await db.prepare('SELECT * FROM class_enrollments').all();

        sessions = (sessRes.results || []) as AttendanceSessionRow[];
        classes = (clsRes.results || []) as ClassRow[];
        records = (recRes.results || []) as AttendanceRecordRow[];
        enrollments = (enrRes.results || []) as ClassEnrollmentRow[];
      } catch {
        // Fallback to memory store below
      }
    }

    if (sessions.length === 0) {
      const store = getMemoryStore();
      sessions = store.attendance_sessions;
      classes = store.classes;
      records = store.attendance_records;
      enrollments = store.class_enrollments;
    }

    const filters: AnalyticsFilters = {
      teacherId: session.userId,
    };

    const result = computeTeacherAnalytics(filters, sessions, classes, records, enrollments);

    return NextResponse.json({ analytics: result });
  } catch (error) {
    console.error('GET /api/teacher/analytics error:', error);
    return NextResponse.json({ error: 'Failed to load analytics' }, { status: 500 });
  }
}
