export interface AnalyticsFilters {
  teacherId: string;
  subjectCode?: string;
  formLevel?: string;
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
}

export interface SubjectBreakdown {
  subject_code: string;
  subject_name: string;
  form_level: string;
  totalSessions: number;
  totalEnrolled: number;
  totalPresent: number;
  totalAbsent: number;
  totalLate: number;
  totalExcused: number;
  attendanceRate: number;
}

export interface DailyBreakdown {
  date: string;
  totalSessions: number;
  totalEnrolled: number;
  totalPresent: number;
  totalAbsent: number;
  totalLate: number;
  totalExcused: number;
  attendanceRate: number;
}

export interface AnalyticsResult {
  totalSessions: number;
  totalEnrolled: number;
  totalPresent: number;
  totalAbsent: number;
  totalLate: number;
  totalExcused: number;
  overallAttendanceRate: number;
  attendanceRate: number;
  subjects: SubjectBreakdown[];
  daily: DailyBreakdown[];
}

interface SessionLike {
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

interface ClassLike {
  id: string;
  name: string;
  subject_code: string;
  form_level: string;
  teacher_id: string | null;
}

interface RecordLike {
  id: string;
  session_id: string;
  student_id: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  check_in_method: string | null;
  excuse_note: string | null;
  recorded_at: string;
}

interface EnrollmentLike {
  class_id: string;
  student_id: string;
}

function sessionDate(createdAt: string): string {
  return createdAt.slice(0, 10);
}

function isWithinDateRange(dateStr: string, startDate?: string, endDate?: string): boolean {
  if (startDate && dateStr < startDate) return false;
  if (endDate && dateStr > endDate) return false;
  return true;
}

export function computeTeacherAnalytics(
  filters: AnalyticsFilters,
  sessions: SessionLike[],
  classes: ClassLike[],
  records: RecordLike[],
  enrollments: EnrollmentLike[]
): AnalyticsResult {
  const classMap = new Map(classes.map((c) => [c.id, c]));
  const enrollmentMap = new Map<string, string[]>();
  for (const e of enrollments) {
    const students = enrollmentMap.get(e.class_id) || [];
    students.push(e.student_id);
    enrollmentMap.set(e.class_id, students);
  }

  // Filter sessions by teacher's classes, subject, form level, and date range
  const filteredSessions = sessions.filter((s) => {
    const cls = classMap.get(s.class_id);
    if (!cls) return false;
    if (cls.teacher_id !== filters.teacherId) return false;
    if (filters.subjectCode && cls.subject_code !== filters.subjectCode) return false;
    if (filters.formLevel && cls.form_level !== filters.formLevel) return false;
    const date = sessionDate(s.created_at);
    if (!isWithinDateRange(date, filters.startDate, filters.endDate)) return false;
    return true;
  });

  // Build record map by session
  const recordMap = new Map<string, RecordLike[]>();
  for (const r of records) {
    const recs = recordMap.get(r.session_id) || [];
    recs.push(r);
    recordMap.set(r.session_id, recs);
  }

  // Aggregate
  let totalSessions = 0;
  const allEnrolledStudentIds = new Set<string>();
  let totalPresent = 0;
  let totalAbsent = 0;
  let totalLate = 0;
  let totalExcused = 0;

  const subjectMap = new Map<string, {
    subject_code: string;
    subject_name: string;
    form_level: string;
    totalSessions: number;
    enrolledStudentIds: Set<string>;
    totalPresent: number;
    totalAbsent: number;
    totalLate: number;
    totalExcused: number;
  }>();

  const dailyMap = new Map<string, {
    date: string;
    totalSessions: number;
    enrolledStudentIds: Set<string>;
    totalPresent: number;
    totalAbsent: number;
    totalLate: number;
    totalExcused: number;
  }>();

  for (const sess of filteredSessions) {
    const cls = classMap.get(sess.class_id)!;
    const enrolledIds = enrollmentMap.get(sess.class_id) || [];
    const sessionRecords = recordMap.get(sess.id) || [];

    const recByStudent = new Map(sessionRecords.map((r) => [r.student_id, r]));

    let sessionPresent = 0;
    let sessionAbsent = 0;
    let sessionLate = 0;
    let sessionExcused = 0;

    for (const studentId of enrolledIds) {
      allEnrolledStudentIds.add(studentId);
      const rec = recByStudent.get(studentId);
      if (!rec) continue; // no record = not counted (student didn't attend session)
      switch (rec.status) {
        case 'present':
          sessionPresent++;
          break;
        case 'absent':
          sessionAbsent++;
          break;
        case 'late':
          sessionLate++;
          break;
        case 'excused':
          sessionExcused++;
          break;
      }
    }

    totalSessions++;
    totalPresent += sessionPresent;
    totalAbsent += sessionAbsent;
    totalLate += sessionLate;
    totalExcused += sessionExcused;

    // Subject breakdown
    const subjKey = cls.subject_code;
    const existing = subjectMap.get(subjKey) || {
      subject_code: cls.subject_code,
      subject_name: cls.name,
      form_level: cls.form_level,
      totalSessions: 0,
      enrolledStudentIds: new Set<string>(),
      totalPresent: 0,
      totalAbsent: 0,
      totalLate: 0,
      totalExcused: 0,
    };
    existing.totalSessions++;
    for (const studentId of enrolledIds) {
      existing.enrolledStudentIds.add(studentId);
    }
    existing.totalPresent += sessionPresent;
    existing.totalAbsent += sessionAbsent;
    existing.totalLate += sessionLate;
    existing.totalExcused += sessionExcused;
    subjectMap.set(subjKey, existing);

    // Daily breakdown
    const date = sessionDate(sess.created_at);
    const dayKey = date;
    const existingDay = dailyMap.get(dayKey) || {
      date,
      totalSessions: 0,
      enrolledStudentIds: new Set<string>(),
      totalPresent: 0,
      totalAbsent: 0,
      totalLate: 0,
      totalExcused: 0,
    };
    existingDay.totalSessions++;
    for (const studentId of enrolledIds) {
      existingDay.enrolledStudentIds.add(studentId);
    }
    existingDay.totalPresent += sessionPresent;
    existingDay.totalAbsent += sessionAbsent;
    existingDay.totalLate += sessionLate;
    existingDay.totalExcused += sessionExcused;
    dailyMap.set(dayKey, existingDay);
  }

  const totalEnrolled = allEnrolledStudentIds.size;

  const overallAttendanceRate =
    totalEnrolled > 0 ? Math.round((totalPresent / totalEnrolled) * 1000) / 10 : 0;

  const subjects: SubjectBreakdown[] = Array.from(subjectMap.values()).map((s) => {
    return {
      subject_code: s.subject_code,
      subject_name: s.subject_name,
      form_level: s.form_level,
      totalSessions: s.totalSessions,
      totalEnrolled: s.enrolledStudentIds.size,
      totalPresent: s.totalPresent,
      totalAbsent: s.totalAbsent,
      totalLate: s.totalLate,
      totalExcused: s.totalExcused,
      attendanceRate:
        s.enrolledStudentIds.size > 0
          ? Math.round((s.totalPresent / s.enrolledStudentIds.size) * 1000) / 10
          : 0,
    };
  });

  const daily: DailyBreakdown[] = Array.from(dailyMap.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d) => {
      return {
        date: d.date,
        totalSessions: d.totalSessions,
        totalEnrolled: d.enrolledStudentIds.size,
        totalPresent: d.totalPresent,
        totalAbsent: d.totalAbsent,
        totalLate: d.totalLate,
        totalExcused: d.totalExcused,
        attendanceRate:
          d.enrolledStudentIds.size > 0
            ? Math.round((d.totalPresent / d.enrolledStudentIds.size) * 1000) / 10
            : 0,
      };
    });

  return {
    totalSessions,
    totalEnrolled,
    totalPresent,
    totalAbsent,
    totalLate,
    totalExcused,
    overallAttendanceRate,
    attendanceRate: overallAttendanceRate,
    subjects,
    daily,
  };
}
