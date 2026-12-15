import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getD1Database, getMemoryStore, hashPin, type ClassRow, type ProfileRow } from '@/lib/store';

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
        const usersRes = await db
          .prepare(
            `SELECT id, role, full_name, email, must_change_password, created_at
             FROM profiles
             WHERE role IN ('teacher', 'admin')
             ORDER BY role ASC, full_name ASC`
          )
          .all();
        const classesRes = await db
          .prepare('SELECT id, name, subject_code, form_level, teacher_id FROM classes ORDER BY form_level, name')
          .all();

        return NextResponse.json({
          users: (usersRes.results || []) as Partial<ProfileRow>[],
          classes: (classesRes.results || []) as ClassRow[],
        });
      } catch (err) {
        console.error('D1 GET /api/admin/users error:', err);
      }
    }

    const store = getMemoryStore();
    const users = store.profiles
      .filter((p) => p.role === 'teacher' || p.role === 'admin')
      .map((p) => ({
        id: p.id,
        role: p.role,
        full_name: p.full_name,
        email: p.email,
        must_change_password: p.must_change_password,
        created_at: p.created_at,
      }));

    return NextResponse.json({
      users,
      classes: store.classes,
    });
  } catch (error) {
    console.error('GET /api/admin/users error:', error);
    return NextResponse.json({ error: 'Failed to load staff accounts' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getSession();
    if (!auth || auth.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as {
      role?: string;
      fullName?: string;
      email?: string;
      pin?: string;
    };

    const role = body.role === 'admin' ? 'admin' : body.role === 'teacher' ? 'teacher' : null;
    const fullName = body.fullName?.trim();
    const email = body.email?.trim().toLowerCase();
    const pin = body.pin?.trim();

    if (!role || !fullName || !email || !pin) {
      return NextResponse.json(
        { error: 'Role, full name, email, and temporary PIN/password are required.' },
        { status: 400 }
      );
    }

    const pinHash = await hashPin(pin);
    const id = `prof_${crypto.randomUUID().slice(0, 8)}`;
    const createdAt = new Date().toISOString();

    const db = await getD1Database();
    if (db) {
      try {
        const existing = await db
          .prepare('SELECT id FROM profiles WHERE LOWER(email) = ? LIMIT 1')
          .bind(email)
          .first();

        if (existing) {
          return NextResponse.json(
            { error: 'A user with this email already exists.' },
            { status: 409 }
          );
        }

        await db
          .prepare(
            `INSERT INTO profiles (id, role, full_name, email, pin_hash, must_change_password, created_at)
             VALUES (?, ?, ?, ?, ?, 1, ?)`
          )
          .bind(id, role, fullName, email, pinHash, createdAt)
          .run();

        return NextResponse.json({
          success: true,
          user: {
            id,
            role,
            full_name: fullName,
            email,
            must_change_password: true,
            created_at: createdAt,
          },
        });
      } catch (err) {
        console.error('D1 insert user error:', err);
      }
    }

    const store = getMemoryStore();
    if (store.profiles.some((p) => p.email?.toLowerCase() === email)) {
      return NextResponse.json(
        { error: 'A user with this email already exists.' },
        { status: 409 }
      );
    }

    store.profiles.push({
      id,
      role,
      full_name: fullName,
      email,
      student_code: null,
      form_level: null,
      pin_hash: pinHash,
      password_hash: null,
      must_change_password: true,
      created_at: createdAt,
    });

    return NextResponse.json({
      success: true,
      user: {
        id,
        role,
        full_name: fullName,
        email,
        must_change_password: true,
        created_at: createdAt,
      },
    });
  } catch (error) {
    console.error('POST /api/admin/users error:', error);
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await getSession();
    if (!auth || auth.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as {
      userId?: string;
      role?: 'teacher' | 'admin';
      classIds?: string[];
    };

    if (!body.userId) {
      return NextResponse.json({ error: 'User ID is required.' }, { status: 400 });
    }

    const db = await getD1Database();
    if (db) {
      try {
        if (body.role) {
          await db
            .prepare('UPDATE profiles SET role = ? WHERE id = ?')
            .bind(body.role, body.userId)
            .run();
        }
        if (Array.isArray(body.classIds)) {
          await db
            .prepare('UPDATE classes SET teacher_id = NULL WHERE teacher_id = ?')
            .bind(body.userId)
            .run();
          for (const cid of body.classIds) {
            await db
              .prepare('UPDATE classes SET teacher_id = ? WHERE id = ?')
              .bind(body.userId, cid)
              .run();
          }
        }
        return NextResponse.json({ success: true });
      } catch (err) {
        console.error('D1 PATCH /api/admin/users error:', err);
      }
    }

    const store = getMemoryStore();
    const user = store.profiles.find((p) => p.id === body.userId);
    if (!user) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }
    if (body.role) {
      user.role = body.role;
    }
    if (Array.isArray(body.classIds)) {
      for (const cls of store.classes) {
        if (cls.teacher_id === body.userId) {
          cls.teacher_id = null;
        }
        if (body.classIds.includes(cls.id)) {
          cls.teacher_id = body.userId;
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('PATCH /api/admin/users error:', error);
    return NextResponse.json({ error: 'Failed to update staff account' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await getSession();
    if (!auth || auth.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('id');
    if (!userId) {
      return NextResponse.json({ error: 'User ID is required.' }, { status: 400 });
    }
    if (userId === auth.userId) {
      return NextResponse.json({ error: 'You cannot delete your own account.' }, { status: 400 });
    }

    const db = await getD1Database();
    if (db) {
      try {
        await db.prepare('UPDATE classes SET teacher_id = NULL WHERE teacher_id = ?').bind(userId).run();
        await db.prepare("DELETE FROM profiles WHERE id = ? AND role IN ('teacher', 'admin')").bind(userId).run();
        return NextResponse.json({ success: true });
      } catch (err) {
        console.error('D1 DELETE /api/admin/users error:', err);
      }
    }

    const store = getMemoryStore();
    const idx = store.profiles.findIndex(
      (p) => p.id === userId && (p.role === 'teacher' || p.role === 'admin')
    );
    if (idx === -1) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }
    store.profiles.splice(idx, 1);
    for (const cls of store.classes) {
      if (cls.teacher_id === userId) {
        cls.teacher_id = null;
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/admin/users error:', error);
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 });
  }
}
