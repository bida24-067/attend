import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getD1Database, getMemoryStore, type ErrorLogRow } from '@/lib/store';

export const runtime = 'edge';

export async function GET() {
  try {
    const auth = await getSession();
    if (!auth || auth.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = await getD1Database();
    if (db) {
      try {
        const res = await db
          .prepare('SELECT * FROM error_logs ORDER BY created_at DESC LIMIT 100')
          .all();
        return NextResponse.json({ errors: (res.results || []) as ErrorLogRow[] });
      } catch {
        // Fallback to memory store if table doesn't exist yet
      }
    }

    const store = getMemoryStore();
    return NextResponse.json({
      errors: [...store.error_logs].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)),
    });
  } catch (error) {
    console.error('GET /api/errors error:', error);
    return NextResponse.json({ error: 'Failed to load error logs' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      path?: string;
      message?: string;
      stack?: string;
      source?: string;
    };

    const entry: ErrorLogRow = {
      id: `err_${crypto.randomUUID().slice(0, 8)}`,
      path: (body.path || '/').slice(0, 255),
      message: (body.message || 'Unknown error').slice(0, 1000),
      stack: body.stack ? body.stack.slice(0, 2000) : null,
      source: body.source || 'client',
      created_at: new Date().toISOString(),
    };

    const db = await getD1Database();
    if (db) {
      try {
        await db
          .prepare(
            `INSERT INTO error_logs (id, path, message, stack, source, created_at)
             VALUES (?, ?, ?, ?, ?, ?)`
          )
          .bind(entry.id, entry.path, entry.message, entry.stack, entry.source, entry.created_at)
          .run();
        return NextResponse.json({ success: true, id: entry.id });
      } catch {
        // Fallback to memory store if table doesn't exist yet
      }
    }

    const store = getMemoryStore();
    store.error_logs.push(entry);
    return NextResponse.json({ success: true, id: entry.id });
  } catch (error) {
    console.error('POST /api/errors error:', error);
    return NextResponse.json({ error: 'Failed to log error' }, { status: 500 });
  }
}
