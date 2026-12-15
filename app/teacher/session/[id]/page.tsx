"use client";

import * as React from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  MonitorPlay,
  Maximize2,
  Minimize2,
  CheckCheck,
  Save,
  Lock,
  PlusCircle,
  LayoutDashboard,
  Eye,
  EyeOff,
} from 'lucide-react';
import { PortalShell } from '@/components/portal-shell';
import { GisCrest } from '@/components/gis-crest';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';

type RosterStatus = 'present' | 'late' | 'absent' | 'excused';

interface RosterEntry {
  id: string;
  full_name: string;
  student_code: string | null;
  form_level: string | null;
  status: RosterStatus | null;
  check_in_method: 'code' | 'manual' | null;
}

interface SessionDetail {
  id: string;
  class_id: string;
  class_name: string;
  subject_code: string;
  form_level: string;
  session_type: 'scheduled' | 'adhoc';
  adhoc_reason: string | null;
  six_digit_code: string;
  expires_at: string;
  status: 'open' | 'closed';
}

function SessionWorkspaceInner() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const sessionId = params.id;
  const [projectorOpen, setProjectorOpen] = React.useState(
    searchParams.get('projector') === '1'
  );
  const [session, setSession] = React.useState<SessionDetail | null>(null);
  const [codeRevealed, setCodeRevealed] = React.useState(false);
  const [roster, setRoster] = React.useState<RosterEntry[]>([]);
  const [draftStatuses, setDraftStatuses] = React.useState<Record<string, RosterStatus>>({});
  const [secondsLeft, setSecondsLeft] = React.useState<number>(0);
  const [saving, setSaving] = React.useState(false);
  const [closing, setClosing] = React.useState(false);

  const loadSession = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/sessions/${sessionId}`);
      if (!res.ok) return;
      const data = await res.json();
      setSession(data.session);
      setRoster(data.roster || []);
      setDraftStatuses((prev) => {
        const next = { ...prev };
        for (const r of (data.roster || []) as RosterEntry[]) {
          if (!next[r.id] && r.status) {
            next[r.id] = r.status;
          }
        }
        return next;
      });
    } catch {
      // ignore poll failure
    }
  }, [sessionId]);

  React.useEffect(() => {
    loadSession();
    const poll = setInterval(loadSession, 4000);
    return () => clearInterval(poll);
  }, [loadSession]);

  React.useEffect(() => {
    if (!session?.expires_at) return;
    const updateTimer = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(session.expires_at).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [session?.expires_at]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const preMarkAllPresent = () => {
    const updated: Record<string, RosterStatus> = { ...draftStatuses };
    for (const student of roster) {
      if (!updated[student.id]) {
        updated[student.id] = 'present';
      }
    }
    setDraftStatuses(updated);
    toast({
      title: 'Unchecked students pre-marked Present',
      description: 'Tap any student to toggle Late or Absent, then Save Roster.',
    });
  };

  const setStudentStatus = (studentId: string, status: RosterStatus) => {
    setDraftStatuses((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleSaveRoster = async () => {
    setSaving(true);
    try {
      const records = roster
        .filter((s) => draftStatuses[s.id])
        .map((s) => ({ student_id: s.id, status: draftStatuses[s.id] }));

      const res = await fetch(`/api/sessions/${sessionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records }),
      });
      if (!res.ok) {
        toast({ title: 'Failed to save roster', variant: 'destructive' });
        return;
      }
      toast({ title: 'Roster saved', description: `${records.length} student statuses updated.`, variant: 'success' });
      loadSession();
    } finally {
      setSaving(false);
    }
  };

  const handleExtendFiveMinutes = async () => {
    const res = await fetch(`/api/sessions/${sessionId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ extendMinutes: 5 }),
    });
    if (res.ok) {
      toast({ title: 'Extended +5 minutes', variant: 'success' });
      loadSession();
    }
  };

  const handleCloseSession = async () => {
    setClosing(true);
    try {
      // Save any pending manual edits first
      const records = roster
        .filter((s) => draftStatuses[s.id])
        .map((s) => ({ student_id: s.id, status: draftStatuses[s.id] }));
      if (records.length > 0) {
        await fetch(`/api/sessions/${sessionId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ records }),
        });
      }

      const res = await fetch(`/api/sessions/${sessionId}/close`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: 'Could not close session', description: data.error, variant: 'destructive' });
        return;
      }
      toast({
        title: 'Session closed',
        description: `${data.absentCount} unchecked student(s) marked absent.`,
        variant: 'success',
      });
      setProjectorOpen(false);
      loadSession();
    } finally {
      setClosing(false);
    }
  };

  const checkedInCount = roster.filter((s) => {
    const st = draftStatuses[s.id] || s.status;
    return st === 'present' || st === 'late';
  }).length;

  const navItems = [
    { label: 'Teacher Dashboard', href: '/teacher', icon: <LayoutDashboard className="h-4 w-4" /> },
  ];

  return (
    <PortalShell role="teacher" userName="Mr. D. Johnson" userMeta="Live Session" navItems={navItems}>
      {/* Full-Screen High-Contrast Projector Mode (Solid Navy, Gradient-Free) */}
      {projectorOpen && session && (
        <div className="fixed inset-0 z-50 flex flex-col justify-between bg-gisNavy p-6 text-white sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <GisCrest size="md" tone="light" subtitle="Classroom Smartboard Projector" />
            <div className="flex items-center gap-3">
              <Button variant="secondary" size="sm" onClick={handleExtendFiveMinutes}>
                <PlusCircle className="h-4 w-4" />
                +5 Mins
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setProjectorOpen(false)}
                className="border-slate-500 bg-gisNavyDark text-white hover:bg-slate-800"
              >
                <Minimize2 className="h-4 w-4" />
                Exit Projector
              </Button>
            </div>
          </div>

          <div className="mx-auto flex w-full max-w-3xl flex-col items-center text-center">
            <span className="rounded-full border border-gisGold bg-gisNavyDark px-4 py-1 text-xs font-bold uppercase tracking-widest text-gisGold">
              {session.class_name}
            </span>
            <p className="mt-4 text-base text-slate-300">
              Open the GIS Student Portal and enter this 6-digit check-in code:
            </p>

            <div className="mt-6 rounded-2xl border-4 border-gisGold bg-white px-8 py-8 shadow-lg sm:px-14 sm:py-10">
              <div className="font-mono text-6xl font-bold tracking-[0.25em] text-gisNavy sm:text-8xl">
                {session.six_digit_code}
              </div>
            </div>

            <div className="mt-8 grid w-full max-w-lg grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-700 bg-gisNavyDark p-4">
                <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Time Remaining
                </div>
                <div className="mt-1 font-mono text-3xl font-bold text-gisGold">
                  {session.status === 'closed' ? 'CLOSED' : formatTimer(secondsLeft)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-700 bg-gisNavyDark p-4">
                <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Live Check-Ins
                </div>
                <div className="mt-1 font-mono text-3xl font-bold text-white">
                  {checkedInCount} / {roster.length}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gisNavyDark pt-4 text-xs text-slate-400">
            <span>Gaborone International School • High School Attendance</span>
            {session.status === 'open' && (
              <Button variant="destructive" size="sm" disabled={closing} onClick={handleCloseSession}>
                <Lock className="h-3.5 w-3.5" />
                Close Session Now
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/teacher"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-borderSubtle bg-white text-textPrimary hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-textPrimary">
                  {session?.class_name || 'Session Roster'}
                </h1>
                {session && <StatusBadge status={session.status} />}
                {session && <StatusBadge status={session.session_type} />}
              </div>
              <p className="mt-0.5 text-xs text-textMuted">
                Quick-Tap Roster &amp; Smartboard Projector Mode
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setProjectorOpen(true)}>
              <Maximize2 className="h-4 w-4" />
              Open Projector Mode
            </Button>
            {session?.status === 'open' && (
              <Button variant="destructive" disabled={closing} onClick={handleCloseSession}>
                <Lock className="h-4 w-4" />
                {closing ? 'Closing...' : 'Close & Mark Absentees'}
              </Button>
            )}
          </div>
        </div>

        {/* Session Status Bar */}
        {session && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card
              role="button"
              tabIndex={0}
              onClick={() => setCodeRevealed((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setCodeRevealed((prev) => !prev);
                }
              }}
              aria-label={codeRevealed ? 'Hide 6-digit check-in code' : 'Show 6-digit check-in code'}
              className="cursor-pointer border-gisGold bg-gisGoldLight p-4 transition hover:bg-gisGold/25"
            >
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-textMuted">
                <span>6-Digit Check-In Code</span>
                {codeRevealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </div>
              <div
                className={cn(
                  'mt-1 font-mono text-3xl font-bold tracking-widest text-gisNavy transition',
                  !codeRevealed && 'blur-lg select-none'
                )}
              >
                {session.six_digit_code}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-textMuted">
                Countdown Timer
              </div>
              <div className="mt-1 font-mono text-3xl font-bold text-textPrimary">
                {session.status === 'closed' ? 'Closed' : formatTimer(secondsLeft)}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-textMuted">
                Checked-In Students
              </div>
              <div className="mt-1 font-mono text-3xl font-bold text-statusPresent">
                {checkedInCount} / {roster.length}
              </div>
            </Card>
          </div>
        )}

        {/* Quick-Tap Roster */}
        <Card className="p-0 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-borderSubtle bg-white px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-textPrimary">Quick-Tap Roster</h2>
              <p className="text-xs text-textMuted">
                Pre-mark everyone Present, then tap any absent or late student in one click.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={preMarkAllPresent}>
                <CheckCheck className="h-4 w-4 text-statusPresent" />
                Pre-Mark Unchecked Present
              </Button>
              <Button size="sm" disabled={saving} onClick={handleSaveRoster}>
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Roster'}
              </Button>
            </div>
          </div>

          <div className="divide-y divide-borderSubtle">
            {roster.length === 0 ? (
              <div className="p-8 text-center text-sm text-textMuted">
                No students enrolled in this class yet.
              </div>
            ) : (
              roster.map((student) => {
                const currentStatus = draftStatuses[student.id] || student.status;
                return (
                  <div
                    key={student.id}
                    className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-semibold text-textPrimary">{student.full_name}</p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-textMuted">
                        <span className="font-mono">{student.student_code}</span>
                        <span>•</span>
                        <span>{student.form_level}</span>
                        {student.check_in_method === 'code' && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-gisNavy">
                            Self Check-In
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'present', label: 'Present', active: 'bg-statusPresent text-white border-statusPresent' },
                          { id: 'late', label: 'Late', active: 'bg-statusLate text-white border-statusLate' },
                          { id: 'absent', label: 'Absent', active: 'bg-statusAbsent text-white border-statusAbsent' },
                          { id: 'excused', label: 'Excused', active: 'bg-statusExcused text-white border-statusExcused' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setStudentStatus(student.id, opt.id)}
                          className={cn(
                            'rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors',
                            currentStatus === opt.id
                              ? opt.active
                              : 'border-borderSubtle bg-white text-textMuted hover:bg-slate-50'
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function TeacherSessionPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-textMuted">
          Loading session workspace...
        </div>
      }
    >
      <SessionWorkspaceInner />
    </React.Suspense>
  );
}
