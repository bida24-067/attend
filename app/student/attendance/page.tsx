"use client";

import * as React from 'react';
import Link from 'next/link';
import {
  Megaphone,
  ClipboardCheck,
  ArrowLeft,
  CheckCircle2,
  Clock,
  BookOpen,
  CalendarDays,
} from 'lucide-react';
import { PortalShell } from '@/components/portal-shell';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';

interface SubjectStat {
  class_id: string;
  class_name: string;
  subject_code: string;
  total_sessions: number;
  attended_sessions: number;
  percentage: number;
}

interface RecentRecord {
  id: string;
  class_name: string;
  subject_code: string;
  status: string;
  check_in_method: string | null;
  recorded_at: string;
}

interface ActiveSessionHint {
  id: string;
  six_digit_code: string;
  expires_at: string;
  class_name: string;
}

export default function StudentAttendancePage() {
  const { toast } = useToast();

  const [student, setStudent] = React.useState<{
    full_name: string;
    student_code: string | null;
    form_level: string | null;
  } | null>(null);
  const [subjectStats, setSubjectStats] = React.useState<SubjectStat[]>([]);
  const [recentRecords, setRecentRecords] = React.useState<RecentRecord[]>([]);
  const [activeHints, setActiveHints] = React.useState<ActiveSessionHint[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [digits, setDigits] = React.useState<string[]>(['', '', '', '', '', '']);
  const inputRefs = React.useRef<Array<HTMLInputElement | null>>([]);
  const [submitting, setSubmitting] = React.useState(false);
  const [checkInSuccess, setCheckInSuccess] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    try {
      const stuRes = await fetch('/api/student/checkin');
      if (stuRes.ok) {
        const data = await stuRes.json();
        setStudent(data.student);
        setSubjectStats(data.subjectStats || []);
        setRecentRecords(data.recentRecords || []);
        setActiveHints(data.activeSessionsHint || []);
      }
    } catch {
      toast({
        title: 'Error',
        description: 'Could not load attendance data.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDigitChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    if (clean.length > 1) {
      const chars = clean.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      chars.forEach((c, i) => {
        next[i] = c;
      });
      setDigits(next);
      const focusIdx = Math.min(chars.length, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = digits.join('');
    if (code.length !== 6) {
      toast({
        title: 'Incomplete code',
        description: 'Enter all 6 digits shown on your classroom board.',
        variant: 'destructive',
      });
      return;
    }

    setSubmitting(true);
    setCheckInSuccess(null);
    try {
      const res = await fetch('/api/student/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: 'Check-in rejected',
          description: data.error || 'Verify code and try again.',
          variant: 'destructive',
        });
        return;
      }
      setCheckInSuccess(data.className || 'Class');
      setDigits(['', '', '', '', '', '']);
      toast({
        title: 'Checked in!',
        description: `Recorded present for ${data.className}.`,
        variant: 'success',
      });
      loadData();
    } finally {
      setSubmitting(false);
    }
  };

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
  ];

  return (
    <PortalShell
      role="student"
      userName={student?.full_name || 'Student'}
      userMeta={student?.student_code || 'GIS-2026'}
      navItems={navItems}
    >
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/student"
              aria-label="Back to Notice Board"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-borderSubtle bg-white text-textPrimary hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-textPrimary">My Attendance</h1>
                {student?.form_level && (
                  <span className="rounded bg-gisGoldLight px-2.5 py-0.5 text-xs font-bold text-gisNavy">
                    {student.form_level}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-sm text-textMuted">
                Enter an active 6-digit class code or review your attendance history.
              </p>
            </div>
          </div>
        </div>

        {/* 6-Digit Check-In Card */}
        <Card className="border-gisNavy/20 bg-white p-6 sm:p-8">
          <div className="mx-auto max-w-md text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gisGold bg-gisGoldLight px-3 py-1 text-xs font-semibold text-gisNavy">
              <Clock className="h-3.5 w-3.5" />
              Active Class Check-In
            </span>
            <h2 className="mt-3 text-lg font-bold text-textPrimary">
              Enter 6-Digit Classroom Code
            </h2>

            <form onSubmit={handleCheckIn} className="mt-5 space-y-5">
              <div className="grid grid-cols-6 gap-2 sm:gap-3">
                {digits.map((d, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={d}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    aria-label={`Digit ${idx + 1}`}
                    className="h-14 w-full rounded-lg border-2 border-borderSubtle bg-canvas text-center font-mono text-2xl font-bold text-gisNavy focus:border-gisNavy focus:bg-white focus:outline-none sm:h-16 sm:text-3xl"
                  />
                ))}
              </div>

              <Button type="submit" size="lg" disabled={submitting} className="w-full">
                {submitting ? 'Verifying Code...' : 'Submit Check-In'}
              </Button>
            </form>

            {checkInSuccess && (
              <div className="mt-4 flex items-center justify-center gap-2 rounded-md border border-green-200 bg-statusPresentBg px-4 py-2.5 text-xs font-semibold text-statusPresent">
                <CheckCircle2 className="h-4 w-4" />
                Attendance recorded for {checkInSuccess}!
              </div>
            )}

            {activeHints.length > 0 ? (
              <div className="mt-5 rounded-md border border-borderSubtle bg-canvas p-3 text-left text-xs">
                <p className="font-semibold text-textPrimary">
                  Active class session(s) open for you:
                </p>
                <div className="mt-1.5 space-y-1.5">
                  {activeHints.map((h) => (
                    <div key={h.id} className="flex items-center justify-between gap-2">
                      <span className="text-textMuted">{h.class_name}</span>
                      <button
                        type="button"
                        onClick={() => setDigits(h.six_digit_code.split(''))}
                        className="rounded border border-gisGold bg-gisGoldLight px-2 py-0.5 font-mono font-bold text-gisNavy hover:bg-gisGold"
                      >
                        Use {h.six_digit_code}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              !loading && (
                <p className="mt-4 text-xs text-textMuted">
                  No active session is currently open for your enrolled classes.
                </p>
              )
            )}
          </div>
        </Card>

        {/* Subject Attendance Rates */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-gisNavy" />
            <h2 className="text-lg font-semibold text-textPrimary">
              Subject Attendance Overview
            </h2>
          </div>
          {loading ? (
            <Card className="py-8 text-center text-sm text-textMuted">
              Loading subject stats...
            </Card>
          ) : subjectStats.length === 0 ? (
            <Card className="py-8 text-center text-sm text-textMuted">
              No enrolled subjects found.
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {subjectStats.map((stat) => (
                <Card key={stat.class_id} className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-semibold text-textMuted">
                        {stat.subject_code}
                      </span>
                      <h3 className="mt-0.5 text-sm font-semibold text-textPrimary">
                        {stat.class_name}
                      </h3>
                    </div>
                    <span
                      className={cn(
                        'font-mono text-lg font-bold',
                        stat.percentage >= 85
                          ? 'text-statusPresent'
                          : stat.percentage >= 70
                            ? 'text-statusLate'
                            : 'text-statusAbsent'
                      )}
                    >
                      {stat.percentage}%
                    </span>
                  </div>

                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        stat.percentage >= 85
                          ? 'bg-statusPresent'
                          : stat.percentage >= 70
                            ? 'bg-statusLate'
                            : 'bg-statusAbsent'
                      )}
                      style={{ width: `${stat.percentage}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-textMuted">
                    {stat.attended_sessions} of {stat.total_sessions} recorded session(s)
                  </p>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Past Attendance History */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-gisNavy" />
            <h2 className="text-lg font-semibold text-textPrimary">Past Attendance History</h2>
          </div>
          <Card className="p-0 overflow-hidden">
            {loading ? (
              <p className="p-6 text-center text-sm text-textMuted">Loading history...</p>
            ) : recentRecords.length === 0 ? (
              <p className="p-6 text-center text-sm text-textMuted">
                No past attendance records yet.
              </p>
            ) : (
              <div className="divide-y divide-borderSubtle">
                {recentRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-textPrimary">{rec.class_name}</p>
                      <p className="font-mono text-xs text-textMuted">
                        {rec.subject_code} • {rec.recorded_at?.slice(0, 10)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {rec.check_in_method && (
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-textMuted">
                          {rec.check_in_method === 'code' ? '6-Digit Code' : 'Manual'}
                        </span>
                      )}
                      <StatusBadge status={rec.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </section>
      </div>
    </PortalShell>
  );
}
