// Database schema definitions for GIS Attendance System
// These definitions mirror the D1 schema in db/migrations/0001_init.sql
// Used for TypeScript type safety in the Next.js app

import { sqliteTableCreator, text, integer } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

/**
 * Use this to create a table with each column's name defined.
 * @see https://orm.drizzle.dev/docs/schema-construction
 */
export const createTable = sqliteTableCreator((name) => name);

export const profiles = createTable('profiles', {
  id: text('id')
    .primaryKey()
    .default(sql`(lower(hex(randomblob(16))))`),
  role: text('role').notNull(),
  full_name: text('full_name').notNull(),
  email: text('email').unique(),
  student_code: text('student_code').unique(),
  form_level: text('form_level'),
  pin_hash: text('pin_hash'),
  created_at: text('created_at').default(sql`datetime('now')`),
});

export const parent_student_links = createTable('parent_student_links', {
  parent_id: text('parent_id').notNull(),
  student_id: text('student_id').notNull(),
});

export const classes = createTable('classes', {
  id: text('id')
    .primaryKey()
    .default(sql`(lower(hex(randomblob(16))))`),
  name: text('name').notNull(),
  subject_code: text('subject_code').notNull(),
  form_level: text('form_level').notNull(),
  teacher_id: text('teacher_id'),
});

export const class_enrollments = createTable('class_enrollments', {
  class_id: text('class_id').notNull(),
  student_id: text('student_id').notNull(),
});

export const timetable_slots = createTable('timetable_slots', {
  id: text('id')
    .primaryKey()
    .default(sql`(lower(hex(randomblob(16))))`),
  class_id: text('class_id').notNull(),
  day_of_week: integer('day_of_week').notNull(),
  period_number: integer('period_number').notNull(),
  start_time: text('start_time').notNull(),
  end_time: text('end_time').notNull(),
});

export const attendance_sessions = createTable('attendance_sessions', {
  id: text('id')
    .primaryKey()
    .default(sql`(lower(hex(randomblob(16))))`),
  class_id: text('class_id').notNull(),
  timetable_slot_id: text('timetable_slot_id'),
  session_type: text('session_type')
    .notNull()
    .default('scheduled'),
  adhoc_reason: text('adhoc_reason'),
  six_digit_code: text('six_digit_code').notNull(),
  expires_at: text('expires_at').notNull(),
  status: text('status')
    .notNull()
    .default('open'),
  created_at: text('created_at').default(sql`datetime('now')`),
});

export const attendance_records = createTable('attendance_records', {
  id: text('id')
    .primaryKey()
    .default(sql`(lower(hex(randomblob(16))))`),
  session_id: text('session_id').notNull(),
  student_id: text('student_id').notNull(),
  status: text('status')
    .notNull()
    .default('absent'),
  check_in_method: text('check_in_method'),
  excuse_note: text('excuse_note'),
  recorded_at: text('recorded_at').default(sql`datetime('now')`),
});

export const notices = createTable('notices', {
  id: text('id')
    .primaryKey()
    .default(sql`(lower(hex(randomblob(16))))`),
  author_id: text('author_id'),
  title: text('title').notNull(),
  body: text('body').notNull(),
  audience_tag: text('audience_tag').notNull(),
  is_pinned: integer('is_pinned').notNull().default(0),
  created_at: text('created_at').default(sql`datetime('now')`),
});

export const indexes = [
  { name: 'idx_sessions_code_status', table: 'attendance_sessions', fields: ['six_digit_code', 'status'] },
  { name: 'idx_records_student', table: 'attendance_records', fields: ['student_id'] },
  { name: 'idx_notices_audience', table: 'notices', fields: ['audience_tag', 'is_pinned'] },
];