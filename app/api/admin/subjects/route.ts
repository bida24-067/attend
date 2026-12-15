import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  getSubjects,
  createSubject,
  type CreateSubjectInput,
} from '@/lib/admin-user-mgmt';

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const subjects = getSubjects();
  return NextResponse.json({ subjects });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  try {
    const body = (await request.json()) as CreateSubjectInput;

    const subject = createSubject(body, session.userId);
    return NextResponse.json({ subject }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to create subject.' },
      { status: 400 }
    );
  }
}
