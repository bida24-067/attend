import { NextResponse } from 'next/server';
import { getGaboroneNow, isTimeWithinSlot } from '@/lib/gaborone-time';
import { getD1Database, getMemoryStore, type ClassRow, type TimetableSlotRow } from '@/lib/store';

export async function GET() {
  try {
    const nowInfo = getGaboroneNow();
    const db = await getD1Database();

    let classes: ClassRow[] = [];
    let slots: TimetableSlotRow[] = [];
    let enrollmentsCountMap = new Map<string, number>();

    if (db) {
      try {
        const clsRes = await db.prepare('SELECT * FROM classes ORDER BY form_level, name').all();
        const slotRes = await db
          .prepare('SELECT * FROM timetable_slots ORDER BY day_of_week, period_number')
          .all();
        const enrRes = await db
          .prepare('SELECT class_id, COUNT(*) as cnt FROM class_enrollments GROUP BY class_id')
          .all();

        classes = (clsRes.results || []) as ClassRow[];
        slots = (slotRes.results || []) as TimetableSlotRow[];
        for (const r of (enrRes.results || []) as Array<{ class_id: string; cnt: number }>) {
          enrollmentsCountMap.set(r.class_id, Number(r.cnt));
        }
      } catch {
        classes = [];
      }
    }

    if (classes.length === 0) {
      const store = getMemoryStore();
      classes = store.classes;
      slots = store.timetable_slots;
      for (const e of store.class_enrollments) {
        enrollmentsCountMap.set(e.class_id, (enrollmentsCountMap.get(e.class_id) || 0) + 1);
      }
    }

    const classMap = new Map(classes.map((c) => [c.id, c]));
    const enrichedSlots = slots.map((s) => {
      const cls = classMap.get(s.class_id);
      const isCurrent =
        s.day_of_week === nowInfo.dayOfWeek &&
        isTimeWithinSlot(nowInfo.timeHHMM, s.start_time, s.end_time);
      return {
        ...s,
        class_name: cls?.name || 'Class',
        subject_code: cls?.subject_code || '',
        form_level: cls?.form_level || '',
        is_current: isCurrent,
      };
    });

    const currentSlot =
      enrichedSlots.find((s) => s.is_current) ||
      enrichedSlots.find((s) => s.day_of_week === nowInfo.dayOfWeek) ||
      enrichedSlots[0] ||
      null;

    return NextResponse.json({
      gaboroneNow: nowInfo,
      classes: classes.map((c) => ({
        ...c,
        enrolled_count: enrollmentsCountMap.get(c.id) || 0,
      })),
      timetable: enrichedSlots,
      currentScheduledSlot: currentSlot,
    });
  } catch (error) {
    console.error('GET /api/classes error:', error);
    return NextResponse.json({ error: 'Failed to load classes' }, { status: 500 });
  }
}
