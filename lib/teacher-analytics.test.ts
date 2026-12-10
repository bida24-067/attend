import { describe, it, expect, beforeEach } from 'vitest';
import {
  computeTeacherAnalytics,
  type AnalyticsFilters,
  type AnalyticsResult,
} from './teacher-analytics';

beforeEach(() => {
  // No global store to reset for pure function tests
});

describe('computeTeacherAnalytics', () => {
  const baseSessions = [
    {
      id: 'sess-1',
      class_id: 'cls-math',
      timetable_slot_id: null,
      session_type: 'scheduled' as const,
      adhoc_reason: null,
      six_digit_code: '111111',
      expires_at: '2026-12-01T08:00:00Z',
      status: 'closed' as const,
      created_at: '2026-12-01T07:00:00Z',
    },
    {
      id: 'sess-2',
      class_id: 'cls-math',
      timetable_slot_id: null,
      session_type: 'scheduled' as const,
      adhoc_reason: null,
      six_digit_code: '222222',
      expires_at: '2026-12-02T08:00:00Z',
      status: 'closed' as const,
      created_at: '2026-12-02T07:00:00Z',
    },
    {
      id: 'sess-3',
      class_id: 'cls-physics',
      timetable_slot_id: null,
      session_type: 'adhoc' as const,
      adhoc_reason: 'Revision clinic',
      six_digit_code: '333333',
      expires_at: '2026-12-03T08:00:00Z',
      status: 'closed' as const,
      created_at: '2026-12-03T07:00:00Z',
    },
  ];

  const baseClasses = [
    { id: 'cls-math', name: 'Form 4 Math', subject_code: 'MATH-0580', form_level: 'Form 4', teacher_id: 'teacher-001' },
    { id: 'cls-physics', name: 'Form 4 Physics', subject_code: 'PHYS-0625', form_level: 'Form 4', teacher_id: 'teacher-001' },
  ];

  const baseRecords = [
    // sess-1: 3 present, 1 absent, 1 late (5 enrolled)
    { id: 'r1', session_id: 'sess-1', student_id: 'stu-1', status: 'present' as const, check_in_method: 'code', excuse_note: null, recorded_at: '2026-12-01T07:30:00Z' },
    { id: 'r2', session_id: 'sess-1', student_id: 'stu-2', status: 'present' as const, check_in_method: 'code', excuse_note: null, recorded_at: '2026-12-01T07:30:00Z' },
    { id: 'r3', session_id: 'sess-1', student_id: 'stu-3', status: 'present' as const, check_in_method: 'code', excuse_note: null, recorded_at: '2026-12-01T07:30:00Z' },
    { id: 'r4', session_id: 'sess-1', student_id: 'stu-4', status: 'absent' as const, check_in_method: 'manual', excuse_note: null, recorded_at: '2026-12-01T07:30:00Z' },
    { id: 'r5', session_id: 'sess-1', student_id: 'stu-5', status: 'late' as const, check_in_method: 'manual', excuse_note: null, recorded_at: '2026-12-01T07:30:00Z' },
    // sess-2: 2 present, 3 absent (5 enrolled)
    { id: 'r6', session_id: 'sess-2', student_id: 'stu-1', status: 'present' as const, check_in_method: 'code', excuse_note: null, recorded_at: '2026-12-02T07:30:00Z' },
    { id: 'r7', session_id: 'sess-2', student_id: 'stu-2', status: 'present' as const, check_in_method: 'code', excuse_note: null, recorded_at: '2026-12-02T07:30:00Z' },
    { id: 'r8', session_id: 'sess-2', student_id: 'stu-3', status: 'absent' as const, check_in_method: 'manual', excuse_note: null, recorded_at: '2026-12-02T07:30:00Z' },
    { id: 'r9', session_id: 'sess-2', student_id: 'stu-4', status: 'absent' as const, check_in_method: 'manual', excuse_note: null, recorded_at: '2026-12-02T07:30:00Z' },
    { id: 'r10', session_id: 'sess-2', student_id: 'stu-5', status: 'absent' as const, check_in_method: 'manual', excuse_note: null, recorded_at: '2026-12-02T07:30:00Z' },
    // sess-3: 4 present, 1 excused (5 enrolled)
    { id: 'r11', session_id: 'sess-3', student_id: 'stu-6', status: 'present' as const, check_in_method: 'code', excuse_note: null, recorded_at: '2026-12-03T07:30:00Z' },
    { id: 'r12', session_id: 'sess-3', student_id: 'stu-7', status: 'present' as const, check_in_method: 'code', excuse_note: null, recorded_at: '2026-12-03T07:30:00Z' },
    { id: 'r13', session_id: 'sess-3', student_id: 'stu-8', status: 'present' as const, check_in_method: 'code', excuse_note: null, recorded_at: '2026-12-03T07:30:00Z' },
    { id: 'r14', session_id: 'sess-3', student_id: 'stu-9', status: 'present' as const, check_in_method: 'code', excuse_note: null, recorded_at: '2026-12-03T07:30:00Z' },
    { id: 'r15', session_id: 'sess-3', student_id: 'stu-10', status: 'excused' as const, check_in_method: 'manual', excuse_note: 'Medical', recorded_at: '2026-12-03T07:30:00Z' },
  ];

  const baseEnrollments = [
    { class_id: 'cls-math', student_id: 'stu-1' },
    { class_id: 'cls-math', student_id: 'stu-2' },
    { class_id: 'cls-math', student_id: 'stu-3' },
    { class_id: 'cls-math', student_id: 'stu-4' },
    { class_id: 'cls-math', student_id: 'stu-5' },
    { class_id: 'cls-physics', student_id: 'stu-6' },
    { class_id: 'cls-physics', student_id: 'stu-7' },
    { class_id: 'cls-physics', student_id: 'stu-8' },
    { class_id: 'cls-physics', student_id: 'stu-9' },
    { class_id: 'cls-physics', student_id: 'stu-10' },
  ];

  function makeFilters(overrides: Partial<AnalyticsFilters> = {}): AnalyticsFilters {
    return {
      teacherId: 'teacher-001',
      subjectCode: undefined,
      formLevel: undefined,
      startDate: undefined,
      endDate: undefined,
      ...overrides,
    };
  }

  it('returns aggregate metrics across all teacher sessions', () => {
    const result = computeTeacherAnalytics(
      makeFilters(),
      baseSessions,
      baseClasses,
      baseRecords,
      baseEnrollments
    );

    expect(result.totalSessions).toBe(3);
    expect(result.totalEnrolled).toBe(10);
    expect(result.totalPresent).toBe(9); // 3 + 2 + 4
    expect(result.totalAbsent).toBe(4); // 1 + 3 + 0
    expect(result.totalLate).toBe(1); // 1 + 0 + 0
    expect(result.totalExcused).toBe(1); // 0 + 0 + 1
    expect(result.overallAttendanceRate).toBeCloseTo(90, 1); // 9/10
  });

  it('filters by subject code', () => {
    const result = computeTeacherAnalytics(
      makeFilters({ subjectCode: 'MATH-0580' }),
      baseSessions,
      baseClasses,
      baseRecords,
      baseEnrollments
    );

    expect(result.totalSessions).toBe(2);
    expect(result.totalEnrolled).toBe(5);
    expect(result.totalPresent).toBe(5); // 3 + 2
    expect(result.subjects).toHaveLength(1);
    expect(result.subjects[0].subject_code).toBe('MATH-0580');
  });

  it('filters by form level', () => {
    const result = computeTeacherAnalytics(
      makeFilters({ formLevel: 'Form 4' }),
      baseSessions,
      baseClasses,
      baseRecords,
      baseEnrollments
    );

    expect(result.totalSessions).toBe(3);
    expect(result.totalEnrolled).toBe(10);
  });

  it('filters by date range', () => {
    const result = computeTeacherAnalytics(
      makeFilters({ startDate: '2026-12-02', endDate: '2026-12-02' }),
      baseSessions,
      baseClasses,
      baseRecords,
      baseEnrollments
    );

    expect(result.totalSessions).toBe(1);
    expect(result.totalPresent).toBe(2);
  });

  it('returns per-subject breakdown', () => {
    const result = computeTeacherAnalytics(
      makeFilters(),
      baseSessions,
      baseClasses,
      baseRecords,
      baseEnrollments
    );

    expect(result.subjects).toHaveLength(2);
    const math = result.subjects.find((s) => s.subject_code === 'MATH-0580');
    const physics = result.subjects.find((s) => s.subject_code === 'PHYS-0625');
    expect(math?.totalSessions).toBe(2);
    expect(math?.attendanceRate).toBeCloseTo(100, 1); // 5/5 present+late counts as attended? No: 5 present out of 5 enrolled = 100%
    expect(physics?.totalSessions).toBe(1);
    expect(physics?.attendanceRate).toBeCloseTo(80, 1); // 4 present out of 5 enrolled
  });

  it('returns daily breakdown', () => {
    const result = computeTeacherAnalytics(
      makeFilters(),
      baseSessions,
      baseClasses,
      baseRecords,
      baseEnrollments
    );

    expect(result.daily).toHaveLength(3);
    expect(result.daily[0].date).toBe('2026-12-01');
    expect(result.daily[0].attendanceRate).toBeCloseTo(60, 1); // 3 present out of 5 enrolled
    expect(result.daily[1].date).toBe('2026-12-02');
    expect(result.daily[1].attendanceRate).toBeCloseTo(40, 1); // 2 present out of 5 enrolled
    expect(result.daily[2].date).toBe('2026-12-03');
    expect(result.daily[2].attendanceRate).toBeCloseTo(80, 1); // 4 present out of 5 enrolled
  });

  it('returns empty result when no sessions match', () => {
    const result = computeTeacherAnalytics(
      makeFilters({ subjectCode: 'NONEXISTENT' }),
      baseSessions,
      baseClasses,
      baseRecords,
      baseEnrollments
    );

    expect(result.totalSessions).toBe(0);
    expect(result.totalEnrolled).toBe(0);
    expect(result.overallAttendanceRate).toBe(0);
    expect(result.subjects).toEqual([]);
    expect(result.daily).toEqual([]);
  });

  it('counts excused students as enrolled but not present', () => {
    // Physics session: 4 present, 1 excused out of 5 enrolled
    // Attendance rate = 4 present / 5 enrolled = 80%
    const result = computeTeacherAnalytics(
      makeFilters({ subjectCode: 'PHYS-0625' }),
      baseSessions,
      baseClasses,
      baseRecords,
      baseEnrollments
    );

    expect(result.totalExcused).toBe(1);
    expect(result.attendanceRate).toBeCloseTo(80, 1); // 4 present / 5 enrolled = 80%
  });
});
