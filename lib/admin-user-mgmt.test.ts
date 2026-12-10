import { describe, it, expect, beforeEach, vi } from 'vitest';

// Set up global store BEFORE vi.mock
const mockProfiles: any[] = [
  {
    id: 'admin-001',
    role: 'admin',
    full_name: 'Mrs. T. Mogotsi',
    email: 'admin@gaboroneintl.bw',
    student_code: null,
    form_level: null,
    pin_hash: null,
    status: 'active',
    must_change_password: false,
    is_super_admin: true,
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'teacher-001',
    role: 'teacher',
    full_name: 'Mr. D. Johnson',
    email: 'johnson@gaboroneintl.bw',
    student_code: null,
    form_level: 'Form 4',
    pin_hash: null,
    status: 'active',
    must_change_password: false,
    is_super_admin: false,
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'stu-101',
    role: 'student',
    full_name: 'Thabo Modise',
    email: 'student01@gaboroneintl.bw',
    student_code: 'GIS-2026-0101',
    form_level: 'Form 1',
    pin_hash: 'hash123',
    status: 'active',
    must_change_password: false,
    is_super_admin: false,
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'parent-001',
    role: 'parent',
    full_name: 'Mrs. N. Modise',
    email: 'parent@gaboroneintl.bw',
    student_code: null,
    form_level: null,
    pin_hash: null,
    status: 'active',
    must_change_password: false,
    is_super_admin: false,
    created_at: '2026-01-01T00:00:00Z',
  },
];

const mockSubjects: any[] = [
  {
    id: 'subj-001',
    subject_code: 'MATH-0580',
    name: 'IGCSE Mathematics',
    description: 'Cambridge IGCSE Mathematics 0580',
    form_level: 'Form 4',
    target_audience: 'Form 4 students',
    created_at: '2026-01-01T00:00:00Z',
  },
];

const mockTeacherSubjects: any[] = [
  { teacher_id: 'teacher-001', subject_code: 'MATH-0580' },
];

// Initialize global store before vi.mock
const { setGlobalStore, getGlobalStore } = await import('./admin-user-mgmt');
setGlobalStore({
  profiles: [...mockProfiles],
  subjects: [...mockSubjects],
  teacher_subjects: [...mockTeacherSubjects],
});

vi.mock('./store', () => ({
  getMemoryStore: () => getGlobalStore(),
  getD1Database: () => null,
}));

// Now import the module
import {
  isSuperAdmin,
  getAllUsers,
  createUser,
  updateUser,
  deactivateUser,
  resetPassword,
  getSubjects,
  createSubject,
  updateSubject,
  assignSubjectToTeacher,
} from './admin-user-mgmt';

describe('isSuperAdmin', () => {
  it('returns true for emails in SUPER_ADMIN_EMAILS', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw,super@school.bw', { mock: true });
    expect(isSuperAdmin('admin@gaboroneintl.bw')).toBe(true);
    expect(isSuperAdmin('super@school.bw')).toBe(true);
  });

  it('returns false for emails not in SUPER_ADMIN_EMAILS', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    expect(isSuperAdmin('teacher@gaboroneintl.bw')).toBe(false);
  });

  it('returns false when SUPER_ADMIN_EMAILS is not set', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', undefined, { mock: true });
    expect(isSuperAdmin('admin@gaboroneintl.bw')).toBe(false);
  });

  it('is case-insensitive', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'ADMIN@GABORONEINTL.BW', { mock: true });
    expect(isSuperAdmin('admin@gaboroneintl.bw')).toBe(true);
  });
});

describe('getAllUsers', () => {
  it('returns all user profiles', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    const users = getAllUsers();
    expect(users).toHaveLength(4);
    expect(users[0].full_name).toBe('Mrs. T. Mogotsi');
  });

  it('includes status and must_change_password fields', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    const users = getAllUsers();
    const admin = users.find((u: any) => u.id === 'admin-001');
    expect(admin.status).toBe('active');
    expect(admin.must_change_password).toBe(false);
  });
});

describe('createUser', () => {
  const validInput: any = {
    role: 'teacher',
    full_name: 'Ms. New Teacher',
    email: 'newteacher@gaboroneintl.bw',
    form_level: 'Form 3',
  };

  it('creates a new user with active status', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    const user = createUser(validInput, 'admin-001');
    expect(user.id).toBeDefined();
    expect(user.full_name).toBe('Ms. New Teacher');
    expect(user.email).toBe('newteacher@gaboroneintl.bw');
    expect(user.role).toBe('teacher');
    expect(user.status).toBe('active');
    expect(user.must_change_password).toBe(true);
    expect(getAllUsers()).toHaveLength(5);
  });

  it('rejects duplicate email', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    expect(() =>
      createUser({ ...validInput, email: 'johnson@gaboroneintl.bw' }, 'admin-001')
    ).toThrow('Email already exists');
  });

  it('requires full_name', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    expect(() =>
      createUser({ ...validInput, full_name: '' }, 'admin-001')
    ).toThrow('full_name is required');
  });

  it('requires email', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    expect(() =>
      createUser({ ...validInput, email: '' }, 'admin-001')
    ).toThrow('email is required');
  });
});

describe('updateUser', () => {
  it('updates user fields', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    const user = updateUser('teacher-001', { full_name: 'Mr. Updated Johnson' }, 'admin-001');
    expect(user.full_name).toBe('Mr. Updated Johnson');
  });

  it('returns null for non-existent user', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    expect(updateUser('non-existent', { full_name: 'X' }, 'admin-001')).toBeNull();
  });

  it('does not allow changing role', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    const user = updateUser('teacher-001', { role: 'admin' }, 'admin-001');
    expect(user.role).toBe('teacher');
  });
});

describe('deactivateUser', () => {
  it('sets status to deactivated', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    const result = deactivateUser('teacher-001', 'admin-001');
    expect(result).toBe(true);
    const user = getAllUsers().find((u: any) => u.id === 'teacher-001');
    expect(user.status).toBe('deactivated');
  });

  it('returns false for non-existent user', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    expect(deactivateUser('non-existent', 'admin-001')).toBe(false);
  });

  it('cannot deactivate a super-admin', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    expect(deactivateUser('admin-001', 'admin-001')).toBe(false);
  });
});

describe('resetPassword', () => {
  it('generates a temporary password and sets must_change_password', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    const result = resetPassword('teacher-001', 'admin-001');
    expect(result.temporaryPassword).toBeDefined();
    expect(result.temporaryPassword.length).toBeGreaterThanOrEqual(8);
    const user = getAllUsers().find((u: any) => u.id === 'teacher-001');
    expect(user.must_change_password).toBe(true);
  });

  it('returns null for non-existent user', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    expect(resetPassword('non-existent', 'admin-001')).toBeNull();
  });
});

describe('getSubjects', () => {
  it('returns all subjects', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    const subjects = getSubjects();
    expect(subjects).toHaveLength(1);
    expect(subjects[0].subject_code).toBe('MATH-0580');
  });
});

describe('createSubject', () => {
  const validInput: any = {
    subject_code: 'PHYS-0625',
    name: 'IGCSE Physics',
    description: 'Cambridge IGCSE Physics 0625',
    form_level: 'Form 4',
    target_audience: 'Form 4 students',
  };

  it('creates a new subject', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    const subject = createSubject(validInput, 'admin-001');
    expect(subject.id).toBeDefined();
    expect(subject.subject_code).toBe('PHYS-0625');
    expect(getSubjects()).toHaveLength(2);
  });

  it('rejects duplicate subject_code', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    expect(() =>
      createSubject({ ...validInput, subject_code: 'MATH-0580' }, 'admin-001')
    ).toThrow('Subject code already exists');
  });

  it('requires all fields', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    expect(() =>
      createSubject({ ...validInput, subject_code: '' }, 'admin-001')
    ).toThrow('subject_code is required');
    expect(() =>
      createSubject({ ...validInput, name: '' }, 'admin-001')
    ).toThrow('name is required');
    expect(() =>
      createSubject({ ...validInput, description: '' }, 'admin-001')
    ).toThrow('description is required');
    expect(() =>
      createSubject({ ...validInput, form_level: '' }, 'admin-001')
    ).toThrow('form_level is required');
    expect(() =>
      createSubject({ ...validInput, target_audience: '' }, 'admin-001')
    ).toThrow('target_audience is required');
  });
});

describe('updateSubject', () => {
  it('updates subject fields', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    const subject = updateSubject('subj-001', { name: 'Updated Math' }, 'admin-001');
    expect(subject.name).toBe('Updated Math');
  });

  it('returns null for non-existent subject', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    expect(updateSubject('non-existent', { name: 'X' }, 'admin-001')).toBeNull();
  });
});

describe('assignSubjectToTeacher', () => {
  it('assigns a subject to a teacher', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    const result = assignSubjectToTeacher('teacher-001', 'PHYS-0625', 'admin-001');
    expect(result).toBe(true);
  });

  it('returns false for non-existent teacher', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    expect(assignSubjectToTeacher('non-existent', 'PHYS-0625', 'admin-001')).toBe(false);
  });

  it('returns false for non-existent subject', () => {
    vi.stubEnv('SUPER_ADMIN_EMAILS', 'admin@gaboroneintl.bw', { mock: true });
    expect(assignSubjectToTeacher('teacher-001', 'NONEXISTENT', 'admin-001')).toBe(false);
  });
});
