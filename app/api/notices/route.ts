import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getD1Database, getMemoryStore, type NoticeRow } from '@/lib/store';

export async function GET() {
  try {
    const db = await getD1Database();
    if (db) {
      try {
        const res = await db
          .prepare('SELECT * FROM notices ORDER BY is_pinned DESC, created_at DESC')
          .all();
        const rows = (res.results || []) as NoticeRow[];
        return NextResponse.json({ notices: rows });
      } catch {
        // Fallback below
      }
    }

    const store = getMemoryStore();
    const notices = [...store.notices].sort(
      (a, b) => Number(b.is_pinned) - Number(a.is_pinned)
    );
    return NextResponse.json({ notices });
  } catch (error) {
    console.error('GET /api/notices error:', error);
    return NextResponse.json({ error: 'Failed to load notices' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'admin' && session.role !== 'teacher')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const body = (await request.json()) as {
      title?: string;
      body?: string;
      audience_tag?: string;
      is_pinned?: boolean;
    };

    if (!body.title?.trim() || !body.body?.trim() || !body.audience_tag?.trim()) {
      return NextResponse.json(
        { error: 'Title, message body, and audience tag are required.' },
        { status: 400 }
      );
    }

    const allowedTags = ['all', 'parents', 'Form 1', 'Form 2', 'Form 3', 'Form 4', 'clubs'];
    if (!allowedTags.includes(body.audience_tag)) {
      return NextResponse.json({ error: 'Invalid audience tag.' }, { status: 400 });
    }

    const notice: NoticeRow = {
      id: `not-${Date.now()}`,
      author_id: session.userId,
      title: body.title.trim(),
      body: body.body.trim(),
      audience_tag: body.audience_tag,
      is_pinned: body.is_pinned ? 1 : 0,
      created_at: new Date().toISOString(),
    };

    const db = await getD1Database();
    if (db) {
      try {
        await db
          .prepare(
            `INSERT INTO notices (id, author_id, title, body, audience_tag, is_pinned, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            notice.id,
            notice.author_id,
            notice.title,
            notice.body,
            notice.audience_tag,
            notice.is_pinned,
            notice.created_at
          )
          .run();
        return NextResponse.json({ success: true, notice }, { status: 201 });
      } catch {
        // Fallback below
      }
    }

    const store = getMemoryStore();
    store.notices.unshift(notice);
    return NextResponse.json({ success: true, notice }, { status: 201 });
  } catch (error) {
    console.error('POST /api/notices error:', error);
    return NextResponse.json({ error: 'Failed to post notice' }, { status: 500 });
  }
}
