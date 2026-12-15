import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { resetPassword } from '@/lib/admin-user-mgmt';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const result = resetPassword(id, session.userId);
    if (!result) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      temporaryPassword: result.temporaryPassword,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to reset password.' },
      { status: 400 }
    );
  }
}
