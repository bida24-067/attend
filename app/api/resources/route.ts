import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getMemoryStore, type ResourceItemRow } from '@/lib/store';

export const runtime = 'edge';

export async function GET(request: Request) {
  try {
    const auth = await getSession();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const classId = searchParams.get('classId');

    const store = getMemoryStore();
    const classMap = new Map(store.classes.map((c) => [c.id, c]));
    const profileMap = new Map(store.profiles.map((p) => [p.id, p]));

    let items = store.resources;
    let availableClasses = store.classes;

    if (auth.role === 'teacher') {
      availableClasses = store.classes.filter((c) => c.teacher_id === auth.userId);
      const myClassIds = new Set(availableClasses.map((c) => c.id));
      items = items.filter((r) => myClassIds.has(r.class_id));
    } else if (auth.role === 'student') {
      const enrolledIds = new Set(
        store.class_enrollments
          .filter((e) => e.student_id === auth.userId)
          .map((e) => e.class_id)
      );
      availableClasses = store.classes.filter((c) => enrolledIds.has(c.id));
      items = items.filter((r) => enrolledIds.has(r.class_id));
    } else if (auth.role === 'parent') {
      const childIds = new Set(
        store.parent_student_links
          .filter((l) => l.parent_id === auth.userId)
          .map((l) => l.student_id)
      );
      const enrolledIds = new Set(
        store.class_enrollments
          .filter((e) => childIds.has(e.student_id))
          .map((e) => e.class_id)
      );
      availableClasses = store.classes.filter((c) => enrolledIds.has(c.id));
      items = items.filter((r) => enrolledIds.has(r.class_id));
    }

    if (classId) {
      items = items.filter((r) => r.class_id === classId);
    }

    const enriched = items
      .map((r) => {
        const cls = classMap.get(r.class_id);
        const teacher = profileMap.get(r.teacher_id);
        return {
          ...r,
          class_name: cls?.name || 'Class',
          subject_code: cls?.subject_code || '',
          teacher_name: teacher?.full_name || 'Teacher',
        };
      })
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

    return NextResponse.json({
      resources: enriched,
      classes: availableClasses,
    });
  } catch (error) {
    console.error('GET /api/resources error:', error);
    return NextResponse.json({ error: 'Failed to load resources' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getSession();
    if (!auth || (auth.role !== 'teacher' && auth.role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as {
      classId?: string;
      title?: string;
      topic?: string;
      description?: string;
      fileName?: string;
      fileType?: string;
      fileUrl?: string;
    };

    if (!body.classId || !body.title?.trim() || !body.fileUrl?.trim()) {
      return NextResponse.json(
        { error: 'Class, title, and file or link are required.' },
        { status: 400 }
      );
    }

    const store = getMemoryStore();
    const item: ResourceItemRow = {
      id: `res_${crypto.randomUUID().slice(0, 8)}`,
      class_id: body.classId,
      teacher_id: auth.userId,
      title: body.title.trim(),
      description: body.description?.trim() || null,
      topic: body.topic?.trim() || 'General',
      file_name: body.fileName?.trim() || body.title.trim(),
      file_type: body.fileType || 'link',
      file_url: body.fileUrl.trim(),
      created_at: new Date().toISOString(),
    };

    store.resources.push(item);
    return NextResponse.json({ success: true, resource: item });
  } catch (error) {
    console.error('POST /api/resources error:', error);
    return NextResponse.json({ error: 'Failed to save resource' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await getSession();
    if (!auth || (auth.role !== 'teacher' && auth.role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Resource ID is required.' }, { status: 400 });
    }

    const store = getMemoryStore();
    const idx = store.resources.findIndex((r) => r.id === id);
    if (idx === -1) {
      return NextResponse.json({ error: 'Resource not found.' }, { status: 404 });
    }

    store.resources.splice(idx, 1);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/resources error:', error);
    return NextResponse.json({ error: 'Failed to delete resource' }, { status: 500 });
  }
}
