"use client";

import * as React from 'react';
import { Users, ClipboardList, Megaphone, FileText, X, Paperclip } from 'lucide-react';
import { PortalShell } from '@/components/portal-shell';
import { StatusBadge } from '@/components/status-badge';
import { NoticeBoard, type NoticeItem } from '@/components/notice-board';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';

interface ChildAttendanceRecord {
  id: string;
  class_name: string;
  subject_code: string;
  status: 'present' | 'late' | 'absent' | 'excused';
  excuse_note: string | null;
  recorded_at: string;
}

interface ChildSummary {
  id: string;
  full_name: string;
  student_code: string | null;
  form_level: string | null;
  attendanceRate: number;
  records: ChildAttendanceRecord[];
}

export default function ParentPortalPage() {
  const { toast } = useToast();

  const [parentName, setParentName] = React.useState('Mrs. N. Modise');
  const [children, setChildren] = React.useState<ChildSummary[]>([]);
  const [selectedChildId, setSelectedChildId] = React.useState<string>('');
  const [notices, setNotices] = React.useState<NoticeItem[]>([]);

  // Excuse note modal
  const [excuseTarget, setExcuseTarget] = React.useState<ChildAttendanceRecord | null>(null);
  const [excuseText, setExcuseText] = React.useState('');
  const [excuseFile, setExcuseFile] = React.useState<File | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const childInitRef = React.useRef(false);

  const loadData = React.useCallback(async () => {
    try {
      const [meRes, parRes, notRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch('/api/parent'),
        fetch('/api/notices'),
      ]);

      if (meRes.ok) {
        const me = await meRes.json();
        if (me.user?.fullName) setParentName(me.user.fullName);
      }
      if (parRes.ok) {
        const parData = await parRes.json();
        const list = (parData.children || []) as ChildSummary[];
        setChildren(list);
        if (list.length > 0 && !childInitRef.current) {
          childInitRef.current = true;
          setSelectedChildId(list[0].id);
        }
      }
      if (notRes.ok) {
        const notData = await notRes.json();
        setNotices(notData.notices || []);
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to load parent portal.', variant: 'destructive' });
    }
  }, [toast]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const activeChild = children.find((c) => c.id === selectedChildId) || children[0] || null;

  const handleSubmitExcuse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!excuseTarget) return;
    setSubmitting(true);
    try {
      let attachment: { name: string; type: string; dataUrl: string } | undefined;
      if (excuseFile) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed to read attachment'));
          reader.readAsDataURL(excuseFile);
        });
        attachment = { name: excuseFile.name, type: excuseFile.type, dataUrl };
      }

      const res = await fetch('/api/parent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recordId: excuseTarget.id, excuseNote: excuseText, attachment }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: 'Submission failed', description: data.error, variant: 'destructive' });
        return;
      }
      toast({
        title: 'Excuse note submitted',
        description: 'The GIS Admin Office will review your note.',
        variant: 'success',
      });
      setExcuseTarget(null);
      setExcuseText('');
      setExcuseFile(null);
      loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const counts = React.useMemo(() => {
    const recs = activeChild?.records || [];
    return {
      present: recs.filter((r) => r.status === 'present').length,
      late: recs.filter((r) => r.status === 'late').length,
      absent: recs.filter((r) => r.status === 'absent').length,
      excused: recs.filter((r) => r.status === 'excused').length,
    };
  }, [activeChild]);

  const navItems = [
    { label: 'Child Attendance', href: '/parent', icon: <Users className="h-4 w-4" /> },
    { label: 'Session History', href: '#records', icon: <ClipboardList className="h-4 w-4" /> },
    { label: 'Parent Notices', href: '#notices', icon: <Megaphone className="h-4 w-4" /> },
  ];

  return (
    <PortalShell role="parent" userName={parentName} userMeta="Guardian" navItems={navItems}>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">Parent Portal</h1>
          <p className="mt-1 text-sm text-textMuted">
            Monitor your child&apos;s daily class attendance, submit excuse notes, and read GIS school notices.
          </p>
        </div>

        {/* Child Selector */}
        {children.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {children.map((child) => (
              <button
                key={child.id}
                type="button"
                onClick={() => setSelectedChildId(child.id)}
                className={cn(
                  'rounded-lg border px-4 py-2.5 text-left transition-colors',
                  activeChild?.id === child.id
                    ? 'border-gisNavy bg-gisNavy text-white'
                    : 'border-borderSubtle bg-white text-textPrimary hover:bg-slate-50'
                )}
              >
                <div className="text-sm font-semibold">{child.full_name}</div>
                <div
                  className={cn(
                    'mt-0.5 font-mono text-[11px]',
                    activeChild?.id === child.id ? 'text-gisGold' : 'text-textMuted'
                  )}
                >
                  {child.student_code} • {child.form_level}
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Attendance Summary KPIs */}
        {activeChild && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            <Card className="border-gisGold bg-gisGoldLight p-4 sm:col-span-1">
              <div className="text-xs font-semibold uppercase text-textMuted">Overall Rate</div>
              <div className="mt-1 font-mono text-2xl font-bold text-gisNavy">
                {activeChild.attendanceRate}%
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs font-semibold uppercase text-textMuted">Present</div>
              <div className="mt-1 font-mono text-2xl font-bold text-statusPresent">
                {counts.present}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs font-semibold uppercase text-textMuted">Late</div>
              <div className="mt-1 font-mono text-2xl font-bold text-statusLate">
                {counts.late}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs font-semibold uppercase text-textMuted">Absent</div>
              <div className="mt-1 font-mono text-2xl font-bold text-statusAbsent">
                {counts.absent}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs font-semibold uppercase text-textMuted">Excused</div>
              <div className="mt-1 font-mono text-2xl font-bold text-statusExcused">
                {counts.excused}
              </div>
            </Card>
          </div>
        )}

        {/* Attendance Breakdown & Excuse Notes */}
        <section id="records" className="space-y-4">
          <h2 className="text-lg font-semibold text-textPrimary">
            Attendance Records {activeChild ? `— ${activeChild.full_name}` : ''}
          </h2>
          <Card className="p-0 overflow-hidden">
            {!activeChild || activeChild.records.length === 0 ? (
              <p className="p-8 text-center text-sm text-textMuted">
                No attendance records available for this student yet.
              </p>
            ) : (
              <div className="divide-y divide-borderSubtle">
                {activeChild.records.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-textPrimary">{rec.class_name}</p>
                        <StatusBadge status={rec.status} />
                      </div>
                      <p className="mt-0.5 font-mono text-xs text-textMuted">
                        {rec.subject_code} • {rec.recorded_at?.slice(0, 10)}
                      </p>
                      {rec.excuse_note && (
                        <p className="mt-1.5 rounded bg-canvas px-2.5 py-1 text-xs text-textPrimary">
                          <strong>Parent Note:</strong> {rec.excuse_note}
                        </p>
                      )}
                    </div>

                    {(rec.status === 'absent' || rec.status === 'late') && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setExcuseTarget(rec);
                          setExcuseText(rec.excuse_note || '');
                        }}
                      >
                        <FileText className="h-3.5 w-3.5" />
                        {rec.excuse_note ? 'Edit Excuse Note' : 'Submit Excuse Note'}
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </section>

        {/* Notice Board */}
        <div id="notices">
          <NoticeBoard
            notices={notices}
            defaultFilter="parents"
            allowedFilters={['all_view', 'pinned', 'parents', activeChild?.form_level || 'Form 1', 'clubs']}
          />
        </div>
      </div>

      {/* Excuse Note Modal */}
      {excuseTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleSubmitExcuse}
            className="w-full max-w-md rounded-xl border border-borderSubtle bg-white p-6 shadow-lg"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-textPrimary">Submit Excuse Note</h3>
              <button
                type="button"
                onClick={() => setExcuseTarget(null)}
                className="rounded p-1 text-textMuted hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-3 text-xs text-textMuted">
              Class: <strong className="text-textPrimary">{excuseTarget.class_name}</strong> (
              {excuseTarget.recorded_at?.slice(0, 10)})
            </p>
            <textarea
              rows={4}
              value={excuseText}
              onChange={(e) => setExcuseText(e.target.value)}
              placeholder="Explain the absence or late arrival (e.g. medical appointment, family travel)..."
              className="w-full rounded-md border border-borderSubtle bg-white p-3 text-sm text-textPrimary focus:border-gisNavy focus:outline-none focus:ring-2 focus:ring-gisNavy/15"
              required
            />
            <div className="mt-3">
              <label className="flex cursor-pointer items-center justify-between rounded-md border border-dashed border-borderSubtle bg-canvas px-3 py-2 text-xs text-textMuted hover:border-gisNavy/40 hover:text-textPrimary">
                <span className="flex items-center gap-2 truncate">
                  <Paperclip className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {excuseFile ? excuseFile.name : 'Attach doctor’s note or document (PDF, image, Word)'}
                  </span>
                </span>
                <input
                  type="file"
                  accept=".pdf,image/*,.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="hidden"
                  onChange={(e) => setExcuseFile(e.target.files?.[0] || null)}
                />
              </label>
              {excuseFile && (
                <button
                  type="button"
                  onClick={() => setExcuseFile(null)}
                  className="mt-1 text-xs text-textMuted underline hover:text-textPrimary"
                >
                  Remove attachment
                </button>
              )}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setExcuseTarget(null);
                  setExcuseFile(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Send to GIS Admin'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </PortalShell>
  );
}
