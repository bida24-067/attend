import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getD1Database, getMemoryStore, hashPin, type ProfileRow, type UserRole } from '@/lib/store';
import { validatePassword } from '@/lib/security';
import { generateFourDigitPin } from '@/lib/crypto';

const VALID_ROLES: UserRole[] = ['admin', 'teacher', 'student', 'parent'];
const STUDENT_CODE_REGEX = /^GIS-\d{4}-\d{4}$/;
const PIN_REGEX = /^\d{4}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      role?: UserRole;
      full_name?: string;
      email?: string;
      password?: string;
      student_code?: string;
      pin?: string;
      form_level?: string;
      pin_hash?: string | null;
    };

    if (!body.role || !VALID_ROLES.includes(body.role)) {
      return NextResponse.json({ error: 'Valid role is required.' }, { status: 400 });
    }

    if (!body.full_name || body.full_name.trim().length < 2) {
      return NextResponse.json({ error: 'Full name must be at least 2 characters.' }, { status: 400 });
    }

    // Student: require student_code + 4-digit PIN
    if (body.role === 'student') {
      if (!body.student_code || !STUDENT_CODE_REGEX.test(body.student_code.trim())) {
        return NextResponse.json({ error: 'Valid student code (GIS-YYYY-NNNN) is required.' }, { status: 400 });
      }
      const pin = body.pin || generateFourDigitPin();
      if (!PIN_REGEX.test(pin)) {
        return NextResponse.json({ error: 'PIN must be 4 digits.' }, { status: 400 });
      }
      body.pin_hash = await hashPin(pin);
    }

    // Teacher/Admin: require email + password
    if (body.role === 'teacher' || body.role === 'admin') {
      if (!body.email || !EMAIL_REGEX.test(body.email.trim())) {
        return NextResponse.json({ error: 'Valid email is required.' }, { status: 400 });
      }
      if (!body.password) {
        return NextResponse.json({ error: 'Password is required.' }, { status: 400 });
      }
      const policy = validatePassword(body.password);
      if (!policy.valid) {
        return NextResponse.json({ error: policy.errors.join(' ') }, { status: 400 });
      }
      body.pin_hash = null;
    }

    // Parent: require email (magic link later)
    if (body.role === 'parent') {
      if (!body.email || !EMAIL_REGEX.test(body.email.trim())) {
        return NextResponse.json({ error: 'Valid email is required.' }, { status: 400 });
      }
      body.pin_hash = null;
    }

    const db = await getD1Database();
    if (db) {
      try {
        await db.prepare(
          `INSERT INTO profiles (id, role, full_name, email, student_code, form_level, pin_hash, created_at)
           VALUES (lower(hex(randomblob(16))), ?, ?, ?, ?, ?, ?, datetime('now'))`
        ).bind(
          body.role,
          body.full_name.trim(),
          body.email?.trim().toLowerCase() || null,
          body.student_code?.trim().toUpperCase() || null,
          body.form_level || null,
          body.pin_hash || null
        );
      } catch (e: any) {
        if (e.message?.includes('UNIQUE')) {
          return NextResponse.json({ error: 'Email or student code already exists.' }, { status: 409 });
        }
        throw e;
      }
    } else {
      const store = getMemoryStore();
      store.profiles.push({
        id: crypto.randomUUID(),
        role: body.role,
        full_name: body.full_name.trim(),
        email: body.email?.trim().toLowerCase() || null,
        student_code: body.student_code?.trim().toUpperCase() || null,
        form_level: body.form_level || null,
        pin_hash: body.pin_hash || null,
        created_at: new Date().toISOString(),
      } as ProfileRow);
    }

    return NextResponse.json({ success: true, message: `${body.role} account created.` });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
