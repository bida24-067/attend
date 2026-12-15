"use client";

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  Download,
  GraduationCap,
  LayoutDashboard,
  Plus,
  Printer,
} from 'lucide-react';
import { PortalShell } from '@/components/portal-shell';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';

interface GradeRow {
  id: string;
  class_id: string;
  class_name: string;
  subject_code: string;
  student_id: string;
  student_name: string;
  student_code: string;
  title: string;
  category: string;
  score: number;
  max_score: number;
  letter_grade: string;
  comment: string | null;
  published: boolean;
  recorded_at: string;
}

interface ClassItem {
  id: string;
  name: string;
  subject_code: string;
  form_level: string;
}

interface StudentItem {
  id: string;
  full_name: string;
  student_code: string | null;
  form_level: string | null;
}

export default function TeacherGradesPage() {
  const { toast } = useToast();
  const [grades, setGrades] = React.useState<GradeRow[]>([]);
  const [classes, setClasses] = React.useState<ClassItem[]>([]);
  const [enrollments, setEnrollments] = React.useState<
    Array<{ classId: string; students: StudentItem[] }>
  >([]);
  const [selectedClassId, setSelectedClassId] = React.useState<string>('');
  const [studentSearch, setStudentSearch] = React.useState('');
  const [loading, setLoading] = React.useState(true);

  // New grade form
  const [studentId, setStudentId] = React.useState('');
  const [title, setTitle] = React.useState('');
  const [category, setCategory] = React.useState('assignment');
  const [score, setScore] = React.useState('');
  const [maxScore, setMaxScore] = React.useState('100');
  const [comment, setComment] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  const loadGrades = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/grades');
      if (!res.ok) {
        toast({ title: 'Error', description: 'Failed to load gradesbook.', variant: 'destructive' });
        return;
      }
      const data = await res.json();
      setGrades(data.grades || []);
      const clsList = (data.classes || []) as ClassItem[];
      setClasses(clsList);
      setEnrollments(data.enrollments || []);
      if (clsList.length > 0 && !selectedClassId) {
        setSelectedClassId(clsList[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedClassId, toast]);

  React.useEffect(() => {
    loadGrades();
  }, [loadGrades]);

  const classStudents = React.useMemo(() => {
    const found = enrollments.find((e) => e.classId === selectedClassId);
    return found?.students || [];
  }, [enrollments, selectedClassId]);

  const filteredGrades = React.useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return grades.filter((g) => {
      if (selectedClassId && g.class_id !== selectedClassId) return false;
      if (!q) return true;
      return (
        g.student_name.toLowerCase().includes(q) ||
        g.student_code.toLowerCase().includes(q)
      );
    });
  }, [grades, selectedClassId, studentSearch]);

  const handleAddGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || !studentId) return;
    setSaving(true);
    try {
      const res = await fetch('/api/grades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classId: selectedClassId,
          studentId,
          title,
          category,
          score: Number(score),
          maxScore: Number(maxScore),
          comment,
          published: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: 'Save failed', description: data.error, variant: 'destructive' });
        return;
      }
      toast({ title: 'Grade recorded', description: `${title} saved.`, variant: 'success' });
      setTitle('');
      setScore('');
      setComment('');
      loadGrades();
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (grade: GradeRow) => {
    const res = await fetch('/api/grades', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gradeId: grade.id, published: !grade.published }),
    });
    if (res.ok) {
      toast({
        title: !grade.published ? 'Grade published' : 'Grade unpublished',
        variant: 'success',
      });
      loadGrades();
    }
  };

  const handleExportCsv = () => {
    const headers = ['Student Code', 'Student Name', 'Class', 'Assessment', 'Category', 'Score', 'Max', 'Grade', 'Published'];
    const rows = filteredGrades.map((g) => [
      g.student_code,
      g.student_name,
      g.class_name,
      g.title,
      g.category,
      g.score,
      g.max_score,
      g.letter_grade,
      g.published ? 'Yes' : 'No',
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gis-gradesbook-${selectedClassId || 'all'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBatchPublish = async () => {
    if (!selectedClassId) return;
    const res = await fetch('/api/grades', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ classId: selectedClassId, published: true }),
    });
    if (res.ok) {
      const data = await res.json();
      toast({
        title: 'Grades published',
        description: `${data.updatedCount || 0} draft grade(s) published to students & parents.`,
        variant: 'success',
      });
      loadGrades();
    }
  };

  const navItems = [
    { label: 'Teacher Dashboard', href: '/teacher', icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: 'Gradebook & Reports', href: '/teacher/grades', icon: <GraduationCap className="h-4 w-4" /> },
  ];

  return (
    <PortalShell role="teacher" userName="Teacher Portal" navItems={navItems}>
      <div className="space-y-6">
        <div className="no-print flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/teacher"
              aria-label="Back to Teacher Dashboard"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-borderSubtle bg-white text-textPrimary hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-textPrimary">Gradebook &amp; Reports</h1>
              <p className="text-sm text-textMuted">
                Record subject grades, publish results to students &amp; parents, and export progress reports.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Print Report
            </Button>
          </div>
        </div>

        {/* Class Selector */}
        <div className="no-print flex flex-wrap items-center gap-3">
          <BookOpen className="h-4 w-4 text-gisNavy" />
          <select
            value={selectedClassId}
            onChange={(e) => {
              setSelectedClassId(e.target.value);
              setStudentId('');
            }}
            className="h-10 rounded-md border border-borderSubtle bg-white px-3 text-sm font-medium text-textPrimary focus:border-gisNavy focus:outline-none"
            aria-label="Select Class"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.form_level})
              </option>
            ))}
          </select>
        </div>

        {/* Add Grade Form */}
        <Card className="no-print p-5">
          <div className="mb-3 flex items-center gap-2">
            <Plus className="h-4 w-4 text-gisNavy" />
            <h2 className="text-base font-semibold text-textPrimary">Record Grade Entry</h2>
          </div>
          <form onSubmit={handleAddGrade} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="h-10 rounded-md border border-borderSubtle bg-white px-3 text-sm text-textPrimary focus:border-gisNavy focus:outline-none"
              required
            >
              <option value="">Select Student...</option>
              {classStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} ({s.student_code})
                </option>
              ))}
            </select>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Assessment Title (e.g. Term 1 Exam)"
              required
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-10 rounded-md border border-borderSubtle bg-white px-3 text-sm text-textPrimary focus:border-gisNavy focus:outline-none"
            >
              <option value="assignment">Assignment</option>
              <option value="quiz">Quiz</option>
              <option value="exam">Exam</option>
              <option value="term_report">Term Report</option>
            </select>
            <div className="flex gap-2">
              <Input
                type="number"
                value={score}
                onChange={(e) => setScore(e.target.value)}
                placeholder="Score"
                min="0"
                step="0.5"
                required
              />
              <Input
                type="number"
                value={maxScore}
                onChange={(e) => setMaxScore(e.target.value)}
                placeholder="Max"
                min="1"
                step="0.5"
                required
              />
            </div>
            <Input
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Teacher comment (optional)"
              className="sm:col-span-3"
            />
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Grade'}
            </Button>
          </form>
        </Card>

        {/* Grades Table */}
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-borderSubtle bg-canvas px-5 py-3">
            <h2 className="text-sm font-semibold text-textPrimary">
              Recorded Grades ({filteredGrades.length})
            </h2>
            <div className="no-print flex items-center gap-2">
              <Input
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search student name or ID..."
                className="h-8 w-56 text-xs"
              />
              {filteredGrades.some((g) => !g.published) && (
                <Button size="sm" onClick={handleBatchPublish}>
                  Publish All Drafts
                </Button>
              )}
            </div>
          </div>
          {loading ? (
            <div className="p-6 text-sm text-textMuted">Loading grades...</div>
          ) : filteredGrades.length === 0 ? (
            <div className="p-6 text-sm text-textMuted">No grades recorded for this class yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-borderSubtle bg-slate-50 text-xs uppercase text-textMuted">
                  <tr>
                    <th className="px-4 py-2.5">Student</th>
                    <th className="px-4 py-2.5">Assessment</th>
                    <th className="px-4 py-2.5">Score</th>
                    <th className="px-4 py-2.5">Grade</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="no-print px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderSubtle">
                  {filteredGrades.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-medium text-textPrimary">
                        {g.student_name}
                        <div className="text-xs text-textMuted">{g.student_code}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-textPrimary">{g.title}</div>
                        <div className="text-xs capitalize text-textMuted">{g.category.replace('_', ' ')}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-textPrimary">
                        {g.score} / {g.max_score}
                      </td>
                      <td className="px-4 py-3 font-bold text-gisNavy">{g.letter_grade}</td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            'rounded px-2 py-0.5 text-xs font-semibold',
                            g.published
                              ? 'bg-statusPresentBg text-statusPresent'
                              : 'bg-slate-100 text-textMuted'
                          )}
                        >
                          {g.published ? 'Published' : 'Draft'}
                        </span>
                      </td>
                      <td className="no-print px-4 py-3 text-right">
                        <Button size="sm" variant="outline" onClick={() => togglePublish(g)}>
                          {g.published ? 'Unpublish' : 'Publish'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </PortalShell>
  );
}
