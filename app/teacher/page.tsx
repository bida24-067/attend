"use client";

import * as React from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  Plus,
  MonitorPlay,
  ClipboardCheck,
  CalendarDays,
  Megaphone,
  Clock,
  Lock,
  X,
  BarChart3,
  Eye,
  EyeOff,
} from 'lucide-react';
import { PortalShell } from '@/components/portal-shell';
import { StatusBadge } from '@/components/status-badge';
import { NoticeBoard, type NoticeItem } from '@/components/notice-board';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';

interface ClassInfo {
  id: string;
  name: string;
  subject_code: string;
  form_level: string;
  enrolled_count: number;
}

interface TimetableSlot {
  id: string;
  class_id: string;
  class_name: string;
  subject_code: string;
  form_level: string;
  day_of_week: number;
  period_number: number;
  start_time: string;
  end_time: string;
  is_current: boolean;
}

interface SessionSummary {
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
  enrolled_count: number;
  present_count: number;
}

const DAYS = [
  { id: 1, label: 'Monday' },
  { id: 2, label: 'Tuesday' },
  { id: 3, label: 'Wednesday' },
  { id: 4, label: 'Thursday' },
  { id: 5, label: 'Friday' },
];

export default function TeacherDashboardPage() {
  const { toast } = useToast();

  const [userName, setUserName] = React.useState('Mr. D. Johnson');
  const [classes, setClasses] = React.useState<ClassInfo[]>([]);
  const [timetable, setTimetable] = React.useState<TimetableSlot[]>([]);
  const [currentSlot, setCurrentSlot] = React.useState<TimetableSlot | null>(null);
  const [gaboroneDay, setGaboroneDay] = React.useState(1);

  const [sessions, setSessions] = React.useState<SessionSummary[]>([]);
  const [revealedCodes, setRevealedCodes] = React.useState<Record<string, boolean>>({});
  const [notices, setNotices] = React.useState<NoticeItem[]>([]);
  const [selectedFormFilter, setSelectedFormFilter] = React.useState<string>('ALL');
  const [selectedDay, setSelectedDay] = React.useState<number>(1);
  const [loading, setLoading] = React.useState(true);

  // Create session modal
  const [showCreateModal, setShowCreateModal] = React.useState(false);
  const [newClassId, setNewClassId] = React.useState('');
  const [newSessionType, setNewSessionType] = React.useState<'scheduled' | 'adhoc'>('adhoc');
  const [adhocReason, setAdhocReason] = React.useState('');
  const [durationMinutes, setDurationMinutes] = React.useState(5);
  const [creating, setCreating] = React.useState(false);

  // Post notice modal
  const [showNoticeModal, setShowNoticeModal] = React.useState(false);
  const [noticeTitle, setNoticeTitle] = React.useState('');
  const [noticeBody, setNoticeBody] = React.useState('');
  const [noticeTag, setNoticeTag] = React.useState('all');
  const [postingNotice, setPostingNotice] = React.useState(false);

  const classInitRef = React.useRef(false);

  const loadAll = React.useCallback(async () => {
    try {
      const [meRes, clsRes, sessRes, notRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch('/api/classes'),
        fetch('/api/sessions'),
        fetch('/api/notices'),
      ]);

      if (meRes.ok) {
        const me = await meRes.json();
        if (me.user?.fullName) setUserName(me.user.fullName);
      }

      if (clsRes.ok) {
        const clsData = await clsRes.json();
        setClasses(clsData.classes || []);
        setTimetable(clsData.timetable || []);
        setCurrentSlot(clsData.currentScheduledSlot || null);
        const day = clsData.gaboroneNow?.dayOfWeek;
        if (day && day >= 1 && day <= 5) {
          setGaboroneDay(day);
          setSelectedDay(day);
        }
        if ((clsData.classes || []).length > 0 && !classInitRef.current) {
          classInitRef.current = true;
          setNewClassId(clsData.classes[0].id);
        }
      }

      if (sessRes.ok) {
        const sessData = await sessRes.json();
        setSessions(sessData.sessions || []);
      }

      if (notRes.ok) {
        const notData = await notRes.json();
        setNotices(notData.notices || []);
      }
    } catch {
      toast({
        title: 'Load error',
        description: 'Could not refresh teacher dashboard data.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  React.useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleLaunchSession = async (
    classId: string,
    sessionType: 'scheduled' | 'adhoc',
    reason?: string,
    slotId?: string
  ) => {
    setCreating(true);
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          class_id: classId,
          session_type: sessionType,
          adhoc_reason: reason,
          timetable_slot_id: slotId,
          duration_minutes: durationMinutes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: 'Failed to start session',
          description: data.error || 'Please try again.',
          variant: 'destructive',
        });
        return;
      }
      toast({
        title: 'Attendance session started',
        description: `6-digit code ${data.session.six_digit_code} is now live.`,
        variant: 'success',
      });
      window.location.href = `/teacher/session/${data.session.id}?projector=1`;
    } finally {
      setCreating(false);
    }
  };

  const handleCloseSession = async (sessionId: string) => {
    const res = await fetch(`/api/sessions/${sessionId}/close`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) {
      toast({
        title: 'Could not close session',
        description: data.error || 'Try again.',
        variant: 'destructive',
      });
      return;
    }
    toast({
      title: 'Session closed',
      description: `${data.absentCount} unchecked student(s) marked absent.`,
      variant: 'success',
    });
    loadAll();
  };

  const handlePostNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    setPostingNotice(true);
    try {
      const res = await fetch('/api/notices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: noticeTitle,
          body: noticeBody,
          audience_tag: noticeTag,
          is_pinned: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: 'Notice not posted',
          description: data.error || 'Check inputs.',
          variant: 'destructive',
        });
        return;
      }
      setShowNoticeModal(false);
      setNoticeTitle('');
      setNoticeBody('');
      toast({ title: 'Notice published', variant: 'success' });
      loadAll();
    } finally {
      setPostingNotice(false);
    }
  };

  const filteredSessions = sessions
    .filter((s) =>
      selectedFormFilter === 'ALL' ? true : s.form_level === selectedFormFilter
    )
    .sort((a, b) => Number(b.status === 'open') - Number(a.status === 'open'));
  const openSessionsCount = sessions.filter((s) => s.status === 'open').length;

  const navItems = [
    {
      label: 'Overview',
      href: '/teacher',
      icon: <LayoutDashboard className="h-4 w-4" />,
      badge: openSessionsCount > 0 ? String(openSessionsCount) : undefined,
    },
    {
      label: 'Analytics',
      href: '/teacher/analytics',
      icon: <BarChart3 className="h-4 w-4" />,
    },
    {
      label: 'Gradebook & Reports',
      href: '/teacher/grades',
      icon: <ClipboardCheck className="h-4 w-4" />,
    },
    {
      label: 'Resource Bank',
      href: '/teacher/resources',
      icon: <ClipboardCheck className="h-4 w-4" />,
    },
    {
      label: 'Sessions',
      href: '#sessions',
      icon: <ClipboardCheck className="h-4 w-4" />,
    },
    {
      label: 'Timetable',
      href: '#timetable',
      icon: <CalendarDays className="h-4 w-4" />,
    },
    {
      label: 'Notice Board',
      href: '#notices',
      icon: <Megaphone className="h-4 w-4" />,
    },
  ];

  return (
    <PortalShell
      role="teacher"
      userName={userName}
      userMeta="Forms 1–4"
      navItems={navItems}
    >
      <div className="space-y-8">
        {/* Header & Primary Action */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-textPrimary">Teacher Dashboard</h1>
            <p className="mt-1 text-sm text-textMuted">
              Launch classroom attendance codes, manage Quick-Tap rosters, and publish form notices.
            </p>
          </div>
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="h-4 w-4" />
            Create Attendance Session
          </Button>
        </div>

        {/* Current Scheduled Class Highlight (Gaborone Time) */}
        {currentSlot && (
          <Card className="border-gisGold bg-gisGoldLight p-5">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded bg-gisNavy px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-gisGold">
                    <Clock className="h-3 w-3" />
                    {currentSlot.is_current ? 'Current Scheduled Class' : 'Next Scheduled Class'}
                  </span>
                  <span className="rounded border border-gisGold bg-white px-2 py-0.5 font-mono text-xs font-semibold text-gisNavy">
                    Period {currentSlot.period_number} • {currentSlot.start_time}–{currentSlot.end_time} CAT
                  </span>
                </div>
                <h2 className="mt-2 text-lg font-bold text-gisNavy">
                  {currentSlot.class_name}
                </h2>
                <p className="text-xs text-textMuted">
                  Subject Code: <span className="font-mono font-semibold">{currentSlot.subject_code}</span> •{' '}
                  {currentSlot.form_level}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={creating}
                  onClick={() =>
                    handleLaunchSession(currentSlot.class_id, 'scheduled', undefined, currentSlot.id)
                  }
                >
                  <MonitorPlay className="h-4 w-4" />
                  Launch Projector Code
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* Form Filter Bar */}
        <div id="sessions" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-textPrimary">Attendance Sessions</h2>
            <div className="flex flex-wrap gap-1.5">
              {['ALL', 'Form 1', 'Form 2', 'Form 3', 'Form 4'].map((form) => (
                <button
                  key={form}
                  type="button"
                  onClick={() => setSelectedFormFilter(form)}
                  className={cn(
                    'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
                    selectedFormFilter === form
                      ? 'border-gisNavy bg-gisNavy text-white'
                      : 'border-borderSubtle bg-white text-textMuted hover:bg-slate-50'
                  )}
                >
                  {form === 'ALL' ? 'All Forms' : form}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <Card className="py-10 text-center text-sm text-textMuted">
              Loading sessions...
            </Card>
          ) : filteredSessions.length === 0 ? (
            <Card className="py-10 text-center">
              <p className="text-sm text-textMuted">
                No attendance sessions found for this filter.
              </p>
              <Button className="mt-4" size="sm" onClick={() => setShowCreateModal(true)}>
                <Plus className="h-4 w-4" />
                Create Session
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredSessions.map((sess) => {
                const msLeft = Math.max(0, new Date(sess.expires_at).getTime() - Date.now());
                const minsLeft = Math.ceil(msLeft / 60000);
                const isOpen = sess.status === 'open';

                if (!isOpen) {
                  return (
                    <Link
                      key={sess.id}
                      href={`/teacher/session/${sess.id}`}
                      className="flex items-center justify-between gap-3 rounded-lg border border-borderSubtle bg-white px-4 py-2.5 text-xs shadow-xs transition hover:border-gisNavy/40 hover:bg-slate-50"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <StatusBadge status={sess.status} />
                        <span className="truncate font-semibold text-textPrimary">
                          {sess.class_name}
                        </span>
                        <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-textMuted">
                          {sess.form_level}
                        </span>
                      </div>
                      <span className="shrink-0 font-medium text-textMuted">
                        {sess.present_count}/{sess.enrolled_count}
                      </span>
                    </Link>
                  );
                }

                return (
                  <Card key={sess.id} className="flex flex-col justify-between p-5">
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge status={sess.status} />
                            <StatusBadge status={sess.session_type} />
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-textMuted">
                              {sess.form_level}
                            </span>
                          </div>
                          <h3 className="mt-2 text-base font-semibold text-textPrimary">
                            {sess.class_name}
                          </h3>
                          {sess.adhoc_reason && (
                            <p className="mt-0.5 text-xs text-textMuted">
                              Reason: {sess.adhoc_reason}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedCodes((prev) => ({
                              ...prev,
                              [sess.id]: !prev[sess.id],
                            }))
                          }
                          aria-label={revealedCodes[sess.id] ? 'Hide code' : 'Show code'}
                          className="cursor-pointer rounded-md border-2 border-gisGold bg-gisGoldLight px-3 py-1.5 text-center transition hover:bg-gisGold/25"
                        >
                          <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-textMuted">
                            <span>Code</span>
                            {revealedCodes[sess.id] ? (
                              <EyeOff className="h-3 w-3" />
                            ) : (
                              <Eye className="h-3 w-3" />
                            )}
                          </div>
                          <div
                            className={cn(
                              'font-mono text-lg font-bold tracking-widest text-gisNavy transition',
                              !revealedCodes[sess.id] && 'blur-lg select-none'
                            )}
                          >
                            {sess.six_digit_code}
                          </div>
                        </button>
                      </div>

                      <div className="mt-4 flex items-center justify-between rounded-md bg-canvas px-3 py-2 text-xs">
                        <span className="text-textMuted">
                          Checked in:{' '}
                          <strong className="text-textPrimary">
                            {sess.present_count} / {sess.enrolled_count}
                          </strong>
                        </span>
                        <span className="font-medium text-textMuted">
                          {isOpen
                            ? minsLeft > 0
                              ? `${minsLeft}m remaining`
                              : 'Code expired'
                            : 'Closed'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-borderSubtle pt-3">
                      <Link
                        href={`/teacher/session/${sess.id}?projector=1`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-gisNavy px-3 text-xs font-medium text-white hover:bg-gisNavyDark"
                      >
                        <MonitorPlay className="h-3.5 w-3.5" />
                        Projector
                      </Link>
                      <Link
                        href={`/teacher/session/${sess.id}`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-borderSubtle bg-white px-3 text-xs font-medium text-textPrimary hover:bg-slate-50"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        Quick-Tap Roster
                      </Link>
                      {isOpen && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleCloseSession(sess.id)}
                          className="ml-auto text-statusAbsent hover:bg-statusAbsentBg"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          Close
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Timetable Section */}
        <section id="timetable" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-gisNavy" />
              <h2 className="text-lg font-semibold text-textPrimary">Weekly Timetable (Forms 1–4)</h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DAYS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDay(d.id)}
                  className={cn(
                    'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
                    selectedDay === d.id
                      ? 'border-gisNavy bg-gisNavy text-white'
                      : 'border-borderSubtle bg-white text-textMuted hover:bg-slate-50'
                  )}
                >
                  {d.label}
                  {d.id === gaboroneDay ? ' (Today)' : ''}
                </button>
              ))}
            </div>
          </div>

          <Card className="p-0 overflow-hidden">
            <div className="divide-y divide-borderSubtle">
              {timetable.filter((slot) => slot.day_of_week === selectedDay).length === 0 ? (
                <p className="p-6 text-center text-sm text-textMuted">
                  No scheduled periods listed for this day.
                </p>
              ) : (
                timetable
                  .filter((slot) => slot.day_of_week === selectedDay)
                  .map((slot) => (
                    <div
                      key={slot.id}
                      className={cn(
                        'flex flex-wrap items-center justify-between gap-3 px-5 py-3.5',
                        slot.is_current && 'bg-gisGoldLight'
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-gisNavy font-mono text-xs font-bold text-white">
                          P{slot.period_number}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-textPrimary">{slot.class_name}</p>
                          <p className="font-mono text-xs text-textMuted">
                            {slot.start_time} – {slot.end_time} CAT • {slot.subject_code}
                          </p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={creating}
                        onClick={() =>
                          handleLaunchSession(slot.class_id, 'scheduled', undefined, slot.id)
                        }
                      >
                        Start Roll Call
                      </Button>
                    </div>
                  ))
              )}
            </div>
          </Card>
        </section>

        {/* Notice Board */}
        <div id="notices">
          <NoticeBoard
            notices={notices}
            headerAction={
              <Button size="sm" variant="secondary" onClick={() => setShowNoticeModal(true)}>
                <Plus className="h-3.5 w-3.5" />
                Post Notice
              </Button>
            }
          />
        </div>
      </div>

      {/* Create Session Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-borderSubtle bg-white p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-textPrimary">Create Attendance Session</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded p-1 text-textMuted hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-textPrimary">
                  Select Class (Forms 1–4)
                </label>
                <select
                  value={newClassId}
                  onChange={(e) => setNewClassId(e.target.value)}
                  className="h-10 w-full rounded-md border border-borderSubtle bg-white px-3 text-sm text-textPrimary focus:border-gisNavy focus:outline-none"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name} ({cls.enrolled_count} students)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-textPrimary">
                  Session Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['scheduled', 'adhoc'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setNewSessionType(t)}
                      className={cn(
                        'rounded-md border py-2 text-xs font-semibold capitalize',
                        newSessionType === t
                          ? 'border-gisNavy bg-gisNavy text-white'
                          : 'border-borderSubtle bg-white text-textMuted'
                      )}
                    >
                      {t === 'adhoc' ? 'Ad-Hoc / Cover' : 'Scheduled'}
                    </button>
                  ))}
                </div>
              </div>

              {newSessionType === 'adhoc' && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-textPrimary">
                    Ad-Hoc Reason
                  </label>
                  <Input
                    value={adhocReason}
                    onChange={(e) => setAdhocReason(e.target.value)}
                    placeholder="e.g., IGCSE Revision Clinic or Teacher Cover"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-textPrimary">
                  Code Validity Window
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[5, 10, 15].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setDurationMinutes(mins)}
                      className={cn(
                        'rounded-md border py-2 font-mono text-xs font-semibold',
                        durationMinutes === mins
                          ? 'border-gisGold bg-gisGoldLight text-gisNavy'
                          : 'border-borderSubtle bg-white text-textMuted'
                      )}
                    >
                      {mins} mins
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button
                  disabled={creating || !newClassId}
                  onClick={() => handleLaunchSession(newClassId, newSessionType, adhocReason)}
                >
                  {creating ? 'Starting...' : 'Generate 6-Digit Code'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Post Notice Modal */}
      {showNoticeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handlePostNotice}
            className="w-full max-w-md rounded-xl border border-borderSubtle bg-white p-6 shadow-lg"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-textPrimary">Publish School Notice</h3>
              <button
                type="button"
                onClick={() => setShowNoticeModal(false)}
                className="rounded p-1 text-textMuted hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-textPrimary">Title</label>
                <Input
                  value={noticeTitle}
                  onChange={(e) => setNoticeTitle(e.target.value)}
                  placeholder="Notice headline"
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-textPrimary">
                  Audience
                </label>
                <select
                  value={noticeTag}
                  onChange={(e) => setNoticeTag(e.target.value)}
                  className="h-10 w-full rounded-md border border-borderSubtle bg-white px-3 text-sm text-textPrimary focus:border-gisNavy focus:outline-none"
                >
                  <option value="all">All School</option>
                  <option value="your_classes">Your Classes</option>
                  <option value="Form 1">Form 1</option>
                  <option value="Form 2">Form 2</option>
                  <option value="Form 3">Form 3</option>
                  <option value="Form 4">Form 4</option>
                  <option value="parents">Parents</option>
                  <option value="clubs">Sports &amp; Clubs</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-textPrimary">
                  Message
                </label>
                <textarea
                  rows={4}
                  value={noticeBody}
                  onChange={(e) => setNoticeBody(e.target.value)}
                  placeholder="Write clear instructions for students or parents..."
                  className="w-full rounded-md border border-borderSubtle bg-white p-3 text-sm text-textPrimary focus:border-gisNavy focus:outline-none focus:ring-2 focus:ring-gisNavy/15"
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowNoticeModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={postingNotice}>
                  {postingNotice ? 'Publishing...' : 'Publish Notice'}
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </PortalShell>
  );
}
