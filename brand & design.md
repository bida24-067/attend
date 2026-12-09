# GIS Portal — Brand Identity & UI Design System

## 1. Institution Profile (Seed Context)
- **School Name:** Gaborone International School (GIS)
- **Motto / Positioning:** From Legacy to Leadership — Leading Private Education in Botswana
- **Campus Address:** Plot No. 37224, Block 8, Off Western By-Pass, Gaborone, Botswana
- **Academic Structure (High School):** Form 1 (Foundation) through Form 4 (Cambridge IGCSE Examinations). *Do not include Form 5 or Form 6.*
- **Core Values:** Generosity, Integrity, Self-Discipline

## 2. Color Palette (Tailwind / CSS Variables)
- **Primary Navy (`--gis-navy`):** `#0F2557` (Sidebar, primary headers, active navigation states, primary buttons)
- **Deep Navy Hover (`--gis-navy-dark`):** `#091738`
- **Brand Gold / Amber (`--gis-gold`):** `#FABC03` (Accent highlights, live attendance code display border, pinned notice badges, active indicator pills)
- **Soft Gold Tint (`--gis-gold-light`):** `#FEF6D8` (Highlight backgrounds for urgent alerts and active scheduled class cards)
- **Background Surface (`--bg-canvas`):** `#FBFBFB` (Main page background)
- **Card Surface (`--bg-card`):** `#FFFFFF` with `1px solid #E2E8F0` border
- **Text Primary:** `#0F172A`
- **Text Muted:** `#475569`
- **Semantic Status Colors:**
  - `Present`: `#16A34A` (Soft bg `#DCFCE7`)
  - `Late`: `#D97706` (Soft bg `#FEF3C7`)
  - `Absent`: `#DC2626` (Soft bg `#FEE2E2`)
  - `Excused`: `#2563EB` (Soft bg `#DBEAFE`)

## 3. Logo & Emblem Component (`<GisCrest />`)
- Render a clean custom SVG shield emblem incorporating GIS's 5 official 2026 brand motifs:
  1. **Shield Outline** (`#0F2557` fill with `#FABC03` double border)
  2. **Torch & Flame** at top center (`#FABC03`)
  3. **Open Book** in upper-left quadrant (`#FFFFFF`)
  4. **Classical Pillar** in upper-right quadrant (`#FFFFFF`)
  5. **Laurel Wreath & Wave Lines** across the lower base (`#FABC03`)
- Pair the emblem with stacked typography: **GABORONE INTERNATIONAL SCHOOL** (Bold, uppercase, tracking-wide) and subtitle **High School Attendance & Notice Portal**.

## 4. Typography & Layout Rules
- **Font Family:** `Plus Jakarta Sans` or `Inter` for UI; `JetBrains Mono` for the 6-digit attendance codes and student IDs (e.g., `GIS-2026-0412`).
- **Aesthetic:** Clean, high-trust institutional interface. High contrast, zero clutter, mobile-first responsiveness (students check in on phones; teachers project the 6-digit code on classroom smartboards).