import { NextResponse } from 'next/server';
import { signSession, setSessionCookie, ROLE_ROUTES } from '@/lib/auth';
import { isPasswordExpired } from '@/lib/password-policy';
import { getD1Database, getMemoryStore, hashPin, type ProfileRow, type UserRole } from '@/lib/store';
import {
  recordFailedAttempt,
  clearFailedAttempts,
  isRateLimited,
  validatePassword,
} from '@/lib/security';

const DEMO_PROFILE_IDS: Record<UserRole, string> = {
  admin: 'admin-001',
  teacher: 'teacher-001',
  student: 'stu-101',
  parent: 'parent-001',
};

async function findProfileByRoleDemo(role: UserRole): Promise<ProfileRow | null> {
  const db = await getD1Database();
  if (db) {
    try {
      const row = (await db
        .prepare('SELECT * FROM profiles WHERE role = ? LIMIT 1')
        .bind(role)
        .first()) as ProfileRow | null;
      if (row) return row;
    } catch {
      // Fallback to memory store if D1 tables are not initialized
    }
  }
  const store = getMemoryStore();
  return (
    store.profiles.find((p) => p.id === DEMO_PROFILE_IDS[role]) ||
    store.profiles.find((p) => p.role === role) ||
    null
  );
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  return forwarded ? forwarded.split(',')[0].trim() : 'unknown';
}

export async function POST(request: Request) {
  const ip = getClientIp(request);

  // Rate limit: 10 attempts per minute per IP
  const rateLimit = isRateLimited(ip);
  if (rateLimit.limited) {
    return NextResponse.json(
      { error: 'Too many login attempts. Try again later.' },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as {
      mode?: 'demo' | 'credentials';
      role?: UserRole;
      email?: string;
      password?: string;
      studentCode?: string;
      pin?: string;
    };

    const role = body.role;
    const validRoles: UserRole[] = ['admin', 'teacher', 'student', 'parent'];
    if (!role || !validRoles.includes(role)) {
      return NextResponse.json({ error: 'Valid role is required' }, { status: 400 });
    }

    const identifier = body.studentCode || body.email || role;

    let profile: ProfileRow | null = null;

    if (body.mode === 'demo' || (!body.password && !body.pin && body.email?.endsWith('@gaboroneintl.bw') && !body.studentCode && role !== 'parent')) {
      profile = await findProfileByRoleDemo(role);
    } else if (role === 'student') {
      const code = body.studentCode?.trim().toUpperCase();
      const pin = body.pin?.trim();
      if (!code || !pin || !/^\d{4}$/.test(pin)) {
        return NextResponse.json(
          { error: 'Enter your Student Admission ID and 4-digit PIN.' },
          { status: 400 }
        );
      }

      const db = await getD1Database();
      if (db) {
        try {
          profile = (await db
            .prepare("SELECT * FROM profiles WHERE role = 'student' AND UPPER(student_code) = ? LIMIT 1")
            .bind(code)
            .first()) as ProfileRow | null;
        } catch {
          profile = null;
        }
      }
      if (!profile) {
        const store = getMemoryStore();
        profile =
          store.profiles.find(
            (p) => p.role === 'student' && p.student_code?.toUpperCase() === code
          ) || null;
      }

      if (!profile) {
        const lockout = recordFailedAttempt(ip, code);
        return NextResponse.json(
          { error: `Student ID "${code}" was not found.`, locked: lockout.locked, lockedUntil: lockout.lockedUntil, remainingAttempts: lockout.remainingAttempts },
          { status: 401 }
        );
      }

      if (profile.pin_hash) {
        const enteredHash = await hashPin(pin);
        if (enteredHash !== profile.pin_hash) {
          const lockout = recordFailedAttempt(ip, code);
          return NextResponse.json(
            { error: 'Incorrect 4-digit PIN.', locked: lockout.locked, lockedUntil: lockout.lockedUntil, remainingAttempts: lockout.remainingAttempts },
            { status: 401 }
          );
        }
      }
    } else if (role === 'parent') {
      const email = body.email?.trim().toLowerCase();
      if (!email || !email.includes('@')) {
        return NextResponse.json(
          { error: 'Please enter a valid parent email address.' },
          { status: 400 }
        );
      }

      const db = await getD1Database();
      if (db) {
        try {
          profile = (await db
            .prepare("SELECT * FROM profiles WHERE role = 'parent' AND LOWER(email) = ? LIMIT 1")
            .bind(email)
            .first()) as ProfileRow | null;
        } catch {
          profile = null;
        }
      }
      if (!profile) {
        const store = getMemoryStore();
        profile =
          store.profiles.find(
            (p) => p.role === 'parent' && p.email?.toLowerCase() === email
          ) || null;
      }
      if (!profile) {
        const lockout = recordFailedAttempt(ip, email);
        return NextResponse.json(
          { error: 'No parent account found for this email.', locked: lockout.locked, lockedUntil: lockout.lockedUntil, remainingAttempts: lockout.remainingAttempts },
          { status: 401 }
        );
      }
    } else {
      // Admin / Teacher email + password login
      const email = body.email?.trim().toLowerCase();
      const password = body.password?.trim();
      if (!email || !password) {
        return NextResponse.json(
          { error: 'Email and password are required.' },
          { status: 400 }
        );
      }

      const policy = validatePassword(password);
      if (!policy.valid) {
        return NextResponse.json({ error: policy.errors.join(' ') }, { status: 400 });
      }

      const db = await getD1Database();
      if (db) {
        try {
          profile = (await db
            .prepare('SELECT * FROM profiles WHERE role = ? AND LOWER(email) = ? LIMIT 1')
            .bind(role, email)
            .first()) as ProfileRow | null;
        } catch {
          profile = null;
        }
      }
      if (!profile) {
        const store = getMemoryStore();
        profile =
          store.profiles.find(
            (p) => p.role === role && p.email?.toLowerCase() === email
          ) || null;
      }

      if (!profile) {
        const lockout = recordFailedAttempt(ip, email);
        return NextResponse.json(
          { error: `Invalid ${role} credentials.`, locked: lockout.locked, lockedUntil: lockout.lockedUntil, remainingAttempts: lockout.remainingAttempts },
          { status: 401 }
        );
      }
    }

    if (!profile) {
      return NextResponse.json({ error: 'Unable to locate user profile.' }, { status: 404 });
    }

    clearFailedAttempts(ip, identifier);

    const mustChangePassword =
      Boolean(profile.must_change_password) ||
      (profile.role === 'student' && isPasswordExpired(profile.password_changed_at));

    const token = await signSession({
      userId: profile.id,
      role: profile.role,
      email: profile.email ?? undefined,
      fullName: profile.full_name,
      studentCode: profile.student_code ?? undefined,
      formLevel: profile.form_level ?? undefined,
      must_change_password: mustChangePassword,
    });

    await setSessionCookie(token);

    return NextResponse.json({
      success: true,
      role: profile.role,
      mustChangePassword,
      user: {
        id: profile.id,
        fullName: profile.full_name,
        email: profile.email,
        studentCode: profile.student_code,
        formLevel: profile.form_level,
      },
      redirect: ROLE_ROUTES[profile.role] || `/${profile.role}`,
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
