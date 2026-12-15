import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  updateSubject,
  assignSubjectToTeacher,
  type SubjectRow,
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
    const body = (await request.json()) as Partial<SubjectRow>;

    const subject = updateSubject(id, body, session.userId);
    if (!subject) {
      return NextResponse.json({ error: 'Subject not found.' }, { status: 404 });
    }

    return NextResponse.json({ subject });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to update subject.' },
      { status: 400 }
    );
  }
}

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
    const body = (await request.json()) as {
      teacher_id: string;
      subject_code: string;
    };

    const success = assignSubjectToTeacher(
      body.teacher_id,
      body.subject_code,
      session.userId
    );
    if (!success) {
      return NextResponse.json(
        { error: 'Failed to assign subject to teacher.' },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to assign subject.' },
      { status: 400 }
    );
  }
}
