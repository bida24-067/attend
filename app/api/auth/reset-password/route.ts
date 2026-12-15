import { NextResponse } from 'next/server';
import { getSession, setSessionCookie, signSession } from '@/lib/auth';
import { validatePasswordPolicy } from '@/lib/password-policy';
import { getD1Database, getMemoryStore, hashPin } from '@/lib/store';

export const runtime = 'edge';

export async function POST(request: Request) {
  try {
    const auth = await getSession();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as { newPin?: string };
    const newPassword = body.newPin?.trim() || '';

    const policy = validatePasswordPolicy(newPassword);
    if (!policy.valid) {
      return NextResponse.json(
        { error: `Password policy not met: ${policy.errors.join(', ')}` },
        { status: 400 }
      );
    }

    const pinHash = await hashPin(newPassword);
    const changedAt = new Date().toISOString();

    const db = await getD1Database();
    if (db) {
      try {
        await db
          .prepare('UPDATE profiles SET pin_hash = ?, must_change_password = 0 WHERE id = ?')
          .bind(pinHash, auth.userId)
          .run();
        return NextResponse.json({ success: true, role: auth.role });
      } catch (err) {
        console.error('D1 reset-password error:', err);
      }
    }

    const store = getMemoryStore();
    const profile = store.profiles.find((p) => p.id === auth.userId);
    if (!profile) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }
    profile.pin_hash = pinHash;
    profile.must_change_password = false;
    profile.password_changed_at = changedAt;

    const refreshedToken = await signSession({
      userId: auth.userId,
      role: auth.role,
      email: auth.email,
      fullName: auth.fullName,
      studentCode: auth.studentCode,
      formLevel: auth.formLevel,
      must_change_password: false,
    });
    await setSessionCookie(refreshedToken);

    return NextResponse.json({ success: true, role: auth.role });
  } catch (error) {
    console.error('POST /api/auth/reset-password error:', error);
    return NextResponse.json({ error: 'Failed to reset password' }, { status: 500 });
  }
}
