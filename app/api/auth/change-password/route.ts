import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { changePassword } from '@/lib/admin-user-mgmt';
import { hashPassword } from '@/lib/crypto';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      temporaryPassword?: string;
      newPassword: string;
    };

    if (!body.newPassword) {
      return NextResponse.json(
        { error: 'New password is required.' },
        { status: 400 }
      );
    }

    const newPasswordHash = await hashPassword(body.newPassword);

    const success = changePassword(
      session.userId,
      body.temporaryPassword || '',
      newPasswordHash
    );

    if (!success) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to change password.' },
      { status: 400 }
    );
  }
}
