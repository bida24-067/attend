"use client";

import * as React from 'react';
import Link from 'next/link';
import { Megaphone, ClipboardCheck, ArrowRight, Clock } from 'lucide-react';
import { PortalShell } from '@/components/portal-shell';
import { NoticeBoard, type NoticeItem } from '@/components/notice-board';
import { Card } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';

interface ActiveSessionHint {
  id: string;
  six_digit_code: string;
  expires_at: string;
  class_name: string;
}

export default function StudentNoticeBoardPage() {
  const { toast } = useToast();

  const [student, setStudent] = React.useState<{
    full_name: string;
    student_code: string | null;
    form_level: string | null;
  } | null>(null);
  const [activeHints, setActiveHints] = React.useState<ActiveSessionHint[]>([]);
  const [notices, setNotices] = React.useState<NoticeItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const loadData = async () => {
      try {
        const [stuRes, notRes] = await Promise.all([
          fetch('/api/student/checkin'),
          fetch('/api/notices'),
        ]);
        if (stuRes.ok) {
          const data = await stuRes.json();
          setStudent(data.student);
          setActiveHints(data.activeSessionsHint || []);
        }
        if (notRes.ok) {
          const notData = await notRes.json();
          setNotices(notData.notices || []);
        }
      } catch {
        toast({
          title: 'Error',
          description: 'Could not load student notices.',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [toast]);

  const navItems = [
    {
      label: 'Notice Board',
      href: '/student',
      icon: <Megaphone className="h-4 w-4" />,
    },
    {
      label: 'Attendance',
      href: '/student/attendance',
      icon: <ClipboardCheck className="h-4 w-4" />,
      badge: activeHints.length > 0 ? `${activeHints.length} Live` : undefined,
    },
    {
      label: 'My Grades',
      href: '/student/grades',
      icon: <ClipboardCheck className="h-4 w-4" />,
    },
    {
      label: 'Resource Bank',
      href: '/student/resources',
      icon: <ClipboardCheck className="h-4 w-4" />,
    },
  ];

  return (
    <PortalShell
      role="student"
      userName={student?.full_name || 'Student'}
      userMeta={student?.student_code || 'GIS-2026'}
      navItems={navItems}
    >
      <div className="space-y-6">
        {/* Header with primary Attendance navigation button */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-textPrimary">Student Notice Board</h1>
              {student?.form_level && (
                <span className="rounded bg-gisGoldLight px-2.5 py-0.5 text-xs font-bold text-gisNavy">
                  {student.form_level}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-textMuted">
              Official school announcements, form updates, and sports &amp; clubs notices.
            </p>
          </div>

          <Link
            href="/student/attendance"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-gisNavy px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gisNavyDark"
          >
            <ClipboardCheck className="h-4 w-4" />
            <span>Attendance</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Active Class Check-In Callout (links to /student/attendance) */}
        {activeHints.length > 0 && (
          <Card className="border-gisGold bg-gisGoldLight p-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-gisNavy text-gisGold">
                  <Clock className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-gisNavy">
                    Active Class Roll Call Open ({activeHints.length})
                  </p>
                  <p className="text-xs text-textMuted">
                    {activeHints.map((h) => h.class_name).join(', ')} — enter your 6-digit classroom code on the Attendance page.
                  </p>
                </div>
              </div>
              <Link
                href="/student/attendance"
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md bg-gisNavy px-3.5 text-xs font-semibold text-white transition-colors hover:bg-gisNavyDark"
              >
                Check In Now
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Card>
        )}

        {/* Primary Notice Board */}
        {loading ? (
          <Card className="py-10 text-center text-sm text-textMuted">
            Loading notices...
          </Card>
        ) : (
          <NoticeBoard
            notices={notices}
            defaultFilter={student?.form_level || 'Form 1'}
            allowedFilters={[
              'all_view',
              'pinned',
              student?.form_level || 'Form 1',
              'Form 1',
              'Form 2',
              'Form 3',
              'Form 4',
              'clubs',
            ].filter((v, i, arr) => arr.indexOf(v) === i)}
          />
        )}
      </div>
    </PortalShell>
  );
}
