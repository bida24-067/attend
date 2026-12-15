import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  updateUser,
  deactivateUser,
  type UserRow,
} from '@/lib/admin-user-mgmt';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = (await request.json()) as Partial<
      Pick<UserRow, 'full_name' | 'email' | 'form_level'>
    >;

    const user = updateUser(id, body, session.userId);
    if (!user) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    return NextResponse.json({ user });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to update user.' },
      { status: 400 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const { id } = await params;

  const success = deactivateUser(id, session.userId);
  if (!success) {
    return NextResponse.json(
      { error: 'User not found or cannot be deactivated.' },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true });
}
