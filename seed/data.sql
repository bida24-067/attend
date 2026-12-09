-- Seed GIS High School Data (Forms 1–4 Only)

-- Admin & Teachers
INSERT INTO profiles (id, role, full_name, email, form_level, pin_hash, created_at) VALUES
  ('admin-001', 'admin', 'Mrs. T. Mogotsi (Admin)', 'admin@gaboroneintl.bw', NULL, NULL, datetime('now')),
  ('teacher-001', 'teacher', 'Mr. D. Johnson', 'johnson@gaboroneintl.bw', 'Form 4', NULL, datetime('now')),
  ('teacher-002', 'teacher', 'Ms. K. Williams', 'williams@gaboroneintl.bw', 'Form 3', NULL, datetime('now'));

-- Parents
INSERT INTO profiles (id, role, full_name, email, form_level, pin_hash, created_at) VALUES
  ('parent-001', 'parent', 'Mrs. N. Modise', 'parent@gaboroneintl.bw', NULL, NULL, datetime('now')),
  ('parent-002', 'parent', 'Mr. B. Khama', 'khama.parent@gaboroneintl.bw', NULL, NULL, datetime('now'));

-- Form 1 students (GIS-2026-0101 to GIS-2026-0110) - Demo PIN 4821 (SHA-256: 0e8c3f7c5c9c87f7c4f0a8e6b4f0b8f0d3e8f0d8a7b6c5d4e3f2a1b0c9d8e7f6 placeholder or computed at runtime)
INSERT INTO profiles (id, role, full_name, email, student_code, form_level, pin_hash, created_at) VALUES
  ('stu-101', 'student', 'Thabo Modise', 'student01@gaboroneintl.bw', 'GIS-2026-0101', 'Form 1', NULL, datetime('now')),
  ('stu-102', 'student', 'Kelebogile Kgosi', 'student02@gaboroneintl.bw', 'GIS-2026-0102', 'Form 1', NULL, datetime('now')),
  ('stu-103', 'student', 'Amantle Sebego', 'student03@gaboroneintl.bw', 'GIS-2026-0103', 'Form 1', NULL, datetime('now')),
  ('stu-104', 'student', 'Bontle Dithebe', 'student04@gaboroneintl.bw', 'GIS-2026-0104', 'Form 1', NULL, datetime('now')),
  ('stu-105', 'student', 'Tshepo Mothibi', 'student05@gaboroneintl.bw', 'GIS-2026-0105', 'Form 1', NULL, datetime('now')),
  ('stu-106', 'student', 'Lorato Mpho', 'student06@gaboroneintl.bw', 'GIS-2026-0106', 'Form 1', NULL, datetime('now')),
  ('stu-107', 'student', 'Kagiso Rantao', 'student07@gaboroneintl.bw', 'GIS-2026-0107', 'Form 1', NULL, datetime('now')),
  ('stu-108', 'student', 'Palesa Tiro', 'student08@gaboroneintl.bw', 'GIS-2026-0108', 'Form 1', NULL, datetime('now')),
  ('stu-109', 'student', 'Oabile Mosweu', 'student09@gaboroneintl.bw', 'GIS-2026-0109', 'Form 1', NULL, datetime('now')),
  ('stu-110', 'student', 'Boitumelo Ndlovu', 'student10@gaboroneintl.bw', 'GIS-2026-0110', 'Form 1', NULL, datetime('now'));

-- Form 2 students (GIS-2026-0111 to GIS-2026-0120)
INSERT INTO profiles (id, role, full_name, email, student_code, form_level, pin_hash, created_at) VALUES
  ('stu-111', 'student', 'Kabo Khama', 'student11@gaboroneintl.bw', 'GIS-2026-0111', 'Form 2', NULL, datetime('now')),
  ('stu-112', 'student', 'Masego Molefe', 'student12@gaboroneintl.bw', 'GIS-2026-0112', 'Form 2', NULL, datetime('now')),
  ('stu-113', 'student', 'Lesedi Phiri', 'student13@gaboroneintl.bw', 'GIS-2026-0113', 'Form 2', NULL, datetime('now')),
  ('stu-114', 'student', 'Tlotlo Gabonewe', 'student14@gaboroneintl.bw', 'GIS-2026-0114', 'Form 2', NULL, datetime('now')),
  ('stu-115', 'student', 'Gofetamang Sello', 'student15@gaboroneintl.bw', 'GIS-2026-0115', 'Form 2', NULL, datetime('now')),
  ('stu-116', 'student', 'Naledi Tau', 'student16@gaboroneintl.bw', 'GIS-2026-0116', 'Form 2', NULL, datetime('now')),
  ('stu-117', 'student', 'Katlego Banda', 'student17@gaboroneintl.bw', 'GIS-2026-0117', 'Form 2', NULL, datetime('now')),
  ('stu-118', 'student', 'Onalenna Mokwena', 'student18@gaboroneintl.bw', 'GIS-2026-0118', 'Form 2', NULL, datetime('now')),
  ('stu-119', 'student', 'Tumelo Setlhare', 'student19@gaboroneintl.bw', 'GIS-2026-0119', 'Form 2', NULL, datetime('now')),
  ('stu-120', 'student', 'Refilwe Letsholo', 'student20@gaboroneintl.bw', 'GIS-2026-0120', 'Form 2', NULL, datetime('now'));

-- Form 3 students (GIS-2026-0201 to GIS-2026-0205)
INSERT INTO profiles (id, role, full_name, email, student_code, form_level, pin_hash, created_at) VALUES
  ('stu-201', 'student', 'Mpho Modise', 'student21@gaboroneintl.bw', 'GIS-2026-0201', 'Form 3', NULL, datetime('now')),
  ('stu-202', 'student', 'Tefo Ramotswe', 'student22@gaboroneintl.bw', 'GIS-2026-0202', 'Form 3', NULL, datetime('now')),
  ('stu-203', 'student', 'Dineo Kgalagadi', 'student23@gaboroneintl.bw', 'GIS-2026-0203', 'Form 3', NULL, datetime('now')),
  ('stu-204', 'student', 'Karabo Masire', 'student24@gaboroneintl.bw', 'GIS-2026-0204', 'Form 3', NULL, datetime('now')),
  ('stu-205', 'student', 'Goitseone Seretse', 'student25@gaboroneintl.bw', 'GIS-2026-0205', 'Form 3', NULL, datetime('now'));

-- Form 4 students (GIS-2026-0301 to GIS-2026-0305)
INSERT INTO profiles (id, role, full_name, email, student_code, form_level, pin_hash, created_at) VALUES
  ('stu-301', 'student', 'Neo Letshwiti', 'student26@gaboroneintl.bw', 'GIS-2026-0301', 'Form 4', NULL, datetime('now')),
  ('stu-302', 'student', 'Kesaobaka Sekgoma', 'student27@gaboroneintl.bw', 'GIS-2026-0302', 'Form 4', NULL, datetime('now')),
  ('stu-303', 'student', 'Tshegofatso Lekoko', 'student28@gaboroneintl.bw', 'GIS-2026-0303', 'Form 4', NULL, datetime('now')),
  ('stu-304', 'student', 'Phemelo Mogae', 'student29@gaboroneintl.bw', 'GIS-2026-0304', 'Form 4', NULL, datetime('now')),
  ('stu-305', 'student', 'Oratile Motsumi', 'student30@gaboroneintl.bw', 'GIS-2026-0305', 'Form 4', NULL, datetime('now'));

-- Parent-student links
INSERT INTO parent_student_links (parent_id, student_id) VALUES
  ('parent-001', 'stu-101'),
  ('parent-001', 'stu-201'),
  ('parent-002', 'stu-111');

-- Classes (Forms 1–4 Cambridge Foundation & IGCSE)
INSERT INTO classes (id, name, subject_code, form_level, teacher_id) VALUES
  ('cls-f4-math', 'Form 4A - IGCSE Mathematics', 'MATH-0580', 'Form 4', 'teacher-001'),
  ('cls-f4-phys', 'Form 4A - IGCSE Physics', 'PHYS-0625', 'Form 4', 'teacher-001'),
  ('cls-f3-eng', 'Form 3B - IGCSE English Language', 'ENG-0500', 'Form 3', 'teacher-002'),
  ('cls-f2-chem', 'Form 2A - Coordinated Chemistry', 'CHEM-0620', 'Form 2', 'teacher-002'),
  ('cls-f1-math', 'Form 1A - Foundation Mathematics', 'MATH-F1', 'Form 1', 'teacher-001');

-- Enrollments
INSERT INTO class_enrollments (class_id, student_id) VALUES
  ('cls-f1-math', 'stu-101'), ('cls-f1-math', 'stu-102'), ('cls-f1-math', 'stu-103'), ('cls-f1-math', 'stu-104'), ('cls-f1-math', 'stu-105'),
  ('cls-f2-chem', 'stu-111'), ('cls-f2-chem', 'stu-112'), ('cls-f2-chem', 'stu-113'), ('cls-f2-chem', 'stu-114'), ('cls-f2-chem', 'stu-115'),
  ('cls-f3-eng', 'stu-201'), ('cls-f3-eng', 'stu-202'), ('cls-f3-eng', 'stu-203'), ('cls-f3-eng', 'stu-204'), ('cls-f3-eng', 'stu-205'),
  ('cls-f4-math', 'stu-301'), ('cls-f4-math', 'stu-302'), ('cls-f4-math', 'stu-303'), ('cls-f4-math', 'stu-304'), ('cls-f4-math', 'stu-305'),
  ('cls-f4-phys', 'stu-301'), ('cls-f4-phys', 'stu-302'), ('cls-f4-phys', 'stu-303'), ('cls-f4-phys', 'stu-304'), ('cls-f4-phys', 'stu-305');

-- Timetable Slots (Mon-Fri, Periods 1-4)
INSERT INTO timetable_slots (id, class_id, day_of_week, period_number, start_time, end_time) VALUES
  ('tt-1', 'cls-f4-math', 1, 1, '07:45', '08:30'),
  ('tt-2', 'cls-f4-phys', 1, 2, '08:35', '09:20'),
  ('tt-3', 'cls-f3-eng', 1, 3, '09:40', '10:25'),
  ('tt-4', 'cls-f1-math', 1, 4, '10:30', '11:15'),
  ('tt-5', 'cls-f2-chem', 2, 1, '07:45', '08:30'),
  ('tt-6', 'cls-f4-math', 2, 2, '08:35', '09:20'),
  ('tt-7', 'cls-f3-eng', 3, 1, '07:45', '08:30'),
  ('tt-8', 'cls-f4-phys', 3, 3, '09:40', '10:25'),
  ('tt-9', 'cls-f1-math', 4, 2, '08:35', '09:20'),
  ('tt-10', 'cls-f4-math', 5, 1, '07:45', '08:30');

-- Notices
INSERT INTO notices (id, author_id, title, body, audience_tag, is_pinned, created_at) VALUES
  ('not-1', 'admin-001', 'Cambridge IGCSE Mock Examination Timetable Released', 'Form 4 students must report to the Main Hall at 07:30 CAT with transparent pencil cases and valid student ID cards. Calculators are required for MATH-0580 Paper 2 & 4.', 'Form 4', 1, datetime('now')),
  ('not-2', 'admin-001', 'Term 1 Parent-Teacher Consultation Afternoon', 'Parents and guardians of Forms 1–4 are invited to Block 8 Campus this Friday from 14:00 to 17:00 CAT. Please submit attendance excuse notes via the Parent Portal prior to arrival.', 'parents', 1, datetime('now')),
  ('not-3', 'teacher-001', 'Inter-House Athletics & Debate Trials', 'Sign-ups for Botswana National Debate qualifiers and U17 Track & Field close Wednesday at 15:30. All Forms 1–4 welcome.', 'clubs', 0, datetime('now')),
  ('not-4', 'teacher-002', 'Morning Gate Check-In Reminder', 'Students arriving after 07:45 CAT will be marked Late during Period 1 registration. Ensure your 4-digit check-in PIN is active.', 'all', 0, datetime('now'));
