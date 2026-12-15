import { getMemoryStore } from './store';

export interface UserRow {
  id: string;
  role: 'admin' | 'teacher' | 'student' | 'parent';
  full_name: string;
  email: string | null;
  student_code: string | null;
  form_level: string | null;
  pin_hash: string | null;
  password_hash: string | null;
  status: 'active' | 'deactivated';
  must_change_password: boolean;
  is_super_admin: boolean;
  created_at: string;
}

export interface SubjectRow {
  id: string;
  subject_code: string;
  name: string;
  description: string;
  form_level: string;
  target_audience: string;
  created_at: string;
}

export interface CreateUserInput {
  role: 'admin' | 'teacher' | 'student' | 'parent';
  full_name: string;
  email: string;
  student_code?: string;
  form_level?: string;
}

export interface CreateSubjectInput {
  subject_code: string;
  name: string;
  description: string;
  form_level: string;
  target_audience: string;
}

// Global store accessible in tests
let globalStore: ReturnType<typeof getMemoryStore>;

export function setGlobalStore(store: ReturnType<typeof getMemoryStore>) {
  globalStore = store;
}

export function getGlobalStore(): ReturnType<typeof getMemoryStore> {
  return globalStore;
}

export interface MemoryStoreLike {
  profiles: UserRow[];
  subjects: SubjectRow[];
  teacher_subjects: Array<{ teacher_id: string; subject_code: string }>;
}

function getStore(): MemoryStoreLike {
  const store = globalStore || getMemoryStore();
  return {
    profiles: store.profiles as UserRow[],
    subjects: (store as any).subjects || [],
    teacher_subjects: (store as any).teacher_subjects || [],
  };
}

export function isSuperAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  const env = process.env.SUPER_ADMIN_EMAILS;
  if (!env) return false;
  const emails = env.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  return emails.includes(email.toLowerCase());
}

export function getAllUsers(): UserRow[] {
  return getStore().profiles;
}

export function createUser(
  input: CreateUserInput,
  actorId: string
): UserRow {
  const store = getStore();

  if (!input.full_name || !input.full_name.trim()) {
    throw new Error('full_name is required');
  }
  if (!input.email || !input.email.trim()) {
    throw new Error('email is required');
  }

  const emailExists = store.profiles.some(
    (p) => p.email && p.email.toLowerCase() === input.email!.toLowerCase()
  );
  if (emailExists) {
    throw new Error('Email already exists');
  }

  const now = new Date().toISOString();
  const user: UserRow = {
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    role: input.role,
    full_name: input.full_name.trim(),
    email: input.email.trim().toLowerCase(),
    student_code: input.student_code ?? null,
    form_level: input.form_level ?? null,
    pin_hash: null,
    password_hash: null,
    status: 'active',
    must_change_password: true,
    is_super_admin: false,
    created_at: now,
  };

  store.profiles.push(user);
  return user;
}

export function updateUser(
  id: string,
  updates: Partial<Pick<UserRow, 'full_name' | 'email' | 'form_level'>>,
  actorId: string
): UserRow | null {
  const store = getStore();
  const user = store.profiles.find((p) => p.id === id);
  if (!user) return null;

  if (updates.full_name !== undefined) {
    user.full_name = updates.full_name.trim();
  }
  if (updates.email !== undefined && updates.email !== null) {
    user.email = updates.email.trim().toLowerCase();
  }
  if (updates.form_level !== undefined) {
    user.form_level = updates.form_level;
  }

  return user;
}

export function deactivateUser(id: string, actorId: string): boolean {
  const store = getStore();
  const user = store.profiles.find((p) => p.id === id);
  if (!user) return false;

  if (user.is_super_admin) return false;

  user.status = 'deactivated';
  return true;
}

export function resetPassword(id: string, actorId: string): { temporaryPassword: string } | null {
  const store = getStore();
  const user = store.profiles.find((p) => p.id === id);
  if (!user) return null;

  const temporaryPassword = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  user.must_change_password = true;

  return { temporaryPassword };
}

export function changePassword(
  id: string,
  temporaryPassword: string,
  newPasswordHash: string
): boolean {
  const store = getStore();
  const user = store.profiles.find((p) => p.id === id);
  if (!user) return false;

  // In a real implementation, we'd verify the temporary password against a stored hash.
  // For now, we accept any temporary password and set the new password hash.
  user.password_hash = newPasswordHash;
  user.must_change_password = false;
  return true;
}

export function getSubjects(): SubjectRow[] {
  return getStore().subjects;
}

export function createSubject(
  input: CreateSubjectInput,
  actorId: string
): SubjectRow {
  const store = getStore();

  if (!input.subject_code || !input.subject_code.trim()) {
    throw new Error('subject_code is required');
  }
  if (!input.name || !input.name.trim()) {
    throw new Error('name is required');
  }
  if (!input.description || !input.description.trim()) {
    throw new Error('description is required');
  }
  if (!input.form_level || !input.form_level.trim()) {
    throw new Error('form_level is required');
  }
  if (!input.target_audience || !input.target_audience.trim()) {
    throw new Error('target_audience is required');
  }

  const codeExists = store.subjects.some(
    (s) => s.subject_code.toLowerCase() === input.subject_code!.toLowerCase()
  );
  if (codeExists) {
    throw new Error('Subject code already exists');
  }

  const now = new Date().toISOString();
  const subject: SubjectRow = {
    id: `subj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    subject_code: input.subject_code.trim().toUpperCase(),
    name: input.name.trim(),
    description: input.description.trim(),
    form_level: input.form_level.trim(),
    target_audience: input.target_audience.trim(),
    created_at: now,
  };

  store.subjects.push(subject);
  return subject;
}

export function updateSubject(
  id: string,
  updates: Partial<SubjectRow>,
  actorId: string
): SubjectRow | null {
  const store = getStore();
  const subject = store.subjects.find((s) => s.id === id);
  if (!subject) return null;

  if (updates.name !== undefined) subject.name = updates.name.trim();
  if (updates.description !== undefined) subject.description = updates.description.trim();
  if (updates.form_level !== undefined) subject.form_level = updates.form_level.trim();
  if (updates.target_audience !== undefined) {
    subject.target_audience = updates.target_audience.trim();
  }

  return subject;
}

export function assignSubjectToTeacher(
  teacherId: string,
  subjectCode: string,
  actorId: string
): boolean {
  const store = getStore();

  const teacherExists = store.profiles.some(
    (p) => p.id === teacherId && p.role === 'teacher'
  );
  if (!teacherExists) return false;

  const subjectExists = store.subjects.some(
    (s) => s.subject_code.toLowerCase() === subjectCode.toLowerCase()
  );
  if (!subjectExists) return false;

  const alreadyAssigned = store.teacher_subjects.some(
    (ts) =>
      ts.teacher_id === teacherId &&
      ts.subject_code.toLowerCase() === subjectCode.toLowerCase()
  );
  if (alreadyAssigned) return false;

  store.teacher_subjects.push({
    teacher_id: teacherId,
    subject_code: subjectCode.toUpperCase(),
  });
  return true;
}
