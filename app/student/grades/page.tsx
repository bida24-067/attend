"use client";

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, GraduationCap, Megaphone, ClipboardCheck, Printer } from 'lucide-react';
import { PortalShell } from '@/components/portal-shell';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface StudentGradeRow {
  id: string;
  class_name: string;
  subject_code: string;
  title: string;
  category: string;
  score: number;
  max_score: number;
  letter_grade: string;
  comment: string | null;
  recorded_at: string;
}

export default function StudentGradesPage() {
  const [grades, setGrades] = React.useState<StudentGradeRow[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch('/api/grades')
      .then((res) => (res.ok ? res.json() : { grades: [] }))
      .then((data) => setGrades(data.grades || []))
      .finally(() => setLoading(false));
  }, []);

  const navItems = [
    { label: 'Notice Board', href: '/student', icon: <Megaphone className="h-4 w-4" /> },
    { label: 'My Attendance', href: '/student/attendance', icon: <ClipboardCheck className="h-4 w-4" /> },
    { label: 'My Grades', href: '/student/grades', icon: <GraduationCap className="h-4 w-4" /> },
  ];

  return (
    <PortalShell role="student" userName="Student Portal" navItems={navItems}>
      <div className="space-y-6">
        <div className="no-print flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/student"
              aria-label="Back to Notice Board"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-borderSubtle bg-white text-textPrimary hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-textPrimary">My Grades &amp; Progress Report</h1>
              <p className="text-sm text-textMuted">
                Published assessment results and teacher feedback.
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print Report
          </Button>
        </div>

        <Card className="overflow-hidden">
          {loading ? (
            <div className="p-6 text-sm text-textMuted">Loading grades...</div>
          ) : grades.length === 0 ? (
            <div className="p-6 text-sm text-textMuted">
              No published grades yet. Check back after your teachers publish results.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-borderSubtle bg-slate-50 text-xs uppercase text-textMuted">
                  <tr>
                    <th className="px-4 py-2.5">Subject</th>
                    <th className="px-4 py-2.5">Assessment</th>
                    <th className="px-4 py-2.5">Score</th>
                    <th className="px-4 py-2.5">Grade</th>
                    <th className="px-4 py-2.5">Comment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderSubtle">
                  {grades.map((g) => (
                    <tr key={g.id}>
                      <td className="px-4 py-3 font-medium text-textPrimary">{g.class_name}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-textPrimary">{g.title}</div>
                        <div className="text-xs capitalize text-textMuted">{g.category.replace('_', ' ')}</div>
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {g.score} / {g.max_score}
                      </td>
                      <td className="px-4 py-3 font-bold text-gisNavy">{g.letter_grade}</td>
                      <td className="px-4 py-3 text-xs text-textMuted">{g.comment || '—'}</td>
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
