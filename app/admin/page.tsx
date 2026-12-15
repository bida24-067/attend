"use client";

import * as React from 'react';
import Papa from 'papaparse';
import {
  ShieldCheck,
  Upload,
  Printer,
  CheckCircle,
  XCircle,
  Megaphone,
  Plus,
  X,
  Users,
} from 'lucide-react';
import { PortalShell } from '@/components/portal-shell';
import { StatusBadge } from '@/components/status-badge';
import { NoticeBoard, type NoticeItem } from '@/components/notice-board';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';

interface FormStat {
  formLevel: string;
  studentCount: number;
  attendanceRate: number;
}

interface ExcuseRequest {
  id: string;
  status: string;
  excuse_note: string | null;
  student_name: string;
  student_code: string;
  form_level: string;
  class_name: string;
  recorded_at: string;
}

interface PinSheetRow {
  student_code: string;
  full_name: string;
  form_level: string;
  pin: string;
  parent_email?: string;
}

const SAMPLE_CSV = `student_code,full_name,form_level,parent_name,parent_email,class_codes
GIS-2026-0401,Kagiso Mothusi,Form 1,Mrs. Mothusi,mothusi@example.bw,MATH-F1
GIS-2026-0402,Boipelo Gaotingwe,Form 2,Mr. Gaotingwe,gaotingwe@example.bw,CHEM-0620
GIS-2026-0403,Otsile Sebina,Form 4,Dr. Sebina,sebina@example.bw,MATH-0580;PHYS-0625`;

export default function AdminPortalPage() {
  const { toast } = useToast();

  const [stats, setStats] = React.useState({
    totalStudents: 0,
    totalTeachers: 0,
    totalClasses: 0,
    pendingExcuses: 0,
  });
  const [formBreakdown, setFormBreakdown] = React.useState<FormStat[]>([]);
  const [excuseRequests, setExcuseRequests] = React.useState<ExcuseRequest[]>([]);
  const [notices, setNotices] = React.useState<NoticeItem[]>([]);

  // CSV importer state
  const [parsedRows, setParsedRows] = React.useState<Array<Record<string, string>>>([]);
  const [importing, setImporting] = React.useState(false);
  const [pinSheet, setPinSheet] = React.useState<PinSheetRow[]>([]);

  // Pinned Notice Modal
  const [showNoticeModal, setShowNoticeModal] = React.useState(false);
  const [noticeTitle, setNoticeTitle] = React.useState('');
  const [noticeBody, setNoticeBody] = React.useState('');
  const [noticeTag, setNoticeTag] = React.useState('all');
  const [noticePinned, setNoticePinned] = React.useState(true);
  const [postingNotice, setPostingNotice] = React.useState(false);

  // Create Teacher / Admin state
  const [staffRole, setStaffRole] = React.useState<'teacher' | 'admin'>('teacher');
  const [staffName, setStaffName] = React.useState('');
  const [staffEmail, setStaffEmail] = React.useState('');
  const [staffPin, setStaffPin] = React.useState('');
  const [creatingStaff, setCreatingStaff] = React.useState(false);

  const loadAdminData = React.useCallback(async () => {
    try {
      const [admRes, notRes] = await Promise.all([
        fetch('/api/admin/import'),
        fetch('/api/notices'),
      ]);
      if (admRes.ok) {
        const data = await admRes.json();
        setStats(data.stats);
        setFormBreakdown(data.formBreakdown || []);
        setExcuseRequests(data.excuseRequests || []);
      }
      if (notRes.ok) {
        const notData = await notRes.json();
        setNotices(notData.notices || []);
      }
    } catch {
      toast({ title: 'Load error', description: 'Could not load admin dashboard.', variant: 'destructive' });
    }
  }, [toast]);

  React.useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleCsvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        setParsedRows(res.data || []);
        toast({
          title: 'CSV parsed',
          description: `${res.data.length} student row(s) ready to import.`,
        });
      },
      error: () => {
        toast({ title: 'CSV parse failed', variant: 'destructive' });
      },
    });
  };

  const handleLoadSampleCsv = () => {
    const res = Papa.parse<Record<string, string>>(SAMPLE_CSV, {
      header: true,
      skipEmptyLines: true,
    });
    setParsedRows(res.data || []);
    toast({ title: 'Sample CSV loaded', description: '3 GIS High School student rows ready.' });
  };

  const handleRunImport = async () => {
    if (parsedRows.length === 0) return;
    setImporting(true);
    try {
      const res = await fetch('/api/admin/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: parsedRows }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: 'Import failed', description: data.error, variant: 'destructive' });
        return;
      }
      setPinSheet(data.pinSheet || []);
      setParsedRows([]);
      toast({
        title: 'Bulk import complete',
        description: `${data.importedCount} student(s) imported with generated 4-digit PINs.`,
        variant: 'success',
      });
      loadAdminData();
    } finally {
      setImporting(false);
    }
  };

  const handleExcuseAction = async (recordId: string, status: 'excused' | 'absent') => {
    const res = await fetch('/api/admin/import', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recordId, status }),
    });
    if (res.ok) {
      toast({
        title: status === 'excused' ? 'Excuse approved' : 'Marked unexcused',
        variant: 'success',
      });
      loadAdminData();
    }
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
          is_pinned: noticePinned,
        }),
      });
      if (res.ok) {
        setShowNoticeModal(false);
        setNoticeTitle('');
        setNoticeBody('');
        toast({ title: 'Notice published', variant: 'success' });
        loadAdminData();
      }
    } finally {
      setPostingNotice(false);
    }
  };

  const navItems = [
    { label: 'School Overview', href: '/admin', icon: <ShieldCheck className="h-4 w-4" /> },
    { label: 'Staff Accounts', href: '/admin/staff', icon: <Users className="h-4 w-4" /> },
    { label: 'CSV Importer', href: '#importer', icon: <Upload className="h-4 w-4" /> },
    { label: 'Excuse Notes', href: '#excuses', icon: <CheckCircle className="h-4 w-4" /> },
    { label: 'Notice Board', href: '#notices', icon: <Megaphone className="h-4 w-4" /> },
  ];

  return (
    <PortalShell
      role="admin"
      userName="Mrs. T. Mogotsi"
      userMeta="GIS Admin Office"
      navItems={navItems}
    >
      <div className="space-y-8">
        <div className="no-print flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-textPrimary">GIS Admin Office</h1>
            <p className="mt-1 text-sm text-textMuted">
              High School enrollment (Forms 1–4), CSV PIN generation, excuse approvals, and pinned notices.
            </p>
          </div>
          <Button variant="secondary" onClick={() => setShowNoticeModal(true)}>
            <Plus className="h-4 w-4" />
            Post Pinned Notice
          </Button>
        </div>

        {/* School KPIs */}
        <div className="no-print grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card className="p-5">
            <div className="text-xs font-semibold uppercase text-textMuted">Total Students</div>
            <div className="mt-1 font-mono text-3xl font-bold text-gisNavy">
              {stats.totalStudents}
            </div>
          </Card>
          <Card className="p-5">
            <div className="text-xs font-semibold uppercase text-textMuted">Teaching Staff</div>
            <div className="mt-1 font-mono text-3xl font-bold text-gisNavy">
              {stats.totalTeachers}
            </div>
          </Card>
          <Card className="p-5">
            <div className="text-xs font-semibold uppercase text-textMuted">Active Classes</div>
            <div className="mt-1 font-mono text-3xl font-bold text-gisNavy">
              {stats.totalClasses}
            </div>
          </Card>
          <Card className="border-gisGold bg-gisGoldLight p-5">
            <div className="text-xs font-semibold uppercase text-textMuted">Pending Excuses</div>
            <div className="mt-1 font-mono text-3xl font-bold text-gisNavy">
              {stats.pendingExcuses}
            </div>
          </Card>
        </div>

        {/* Forms 1–4 Breakdown */}
        <section className="no-print space-y-3">
          <h2 className="text-lg font-semibold text-textPrimary">Attendance by Form Level (Forms 1–4)</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {formBreakdown.map((f) => (
              <Card key={f.formLevel} className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-gisNavy">{f.formLevel}</span>
                  <span className="font-mono text-lg font-bold text-statusPresent">
                    {f.attendanceRate}%
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gisNavy"
                    style={{ width: `${f.attendanceRate}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-textMuted">{f.studentCount} enrolled student(s)</p>
              </Card>
            ))}
          </div>
        </section>

        {/* CSV Bulk Importer & Printable PIN Sheet */}
        <section id="importer" className="space-y-4">
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-textPrimary">Admin CSV Bulk Importer</h2>
              <p className="text-xs text-textMuted">
                Columns: <span className="font-mono">student_code, full_name, form_level, parent_name, parent_email, class_codes</span>
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={handleLoadSampleCsv}>
              Load Sample CSV
            </Button>
          </div>

          <Card className="no-print p-5">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFile}
                className="block w-full text-xs text-textMuted file:mr-3 file:rounded-md file:border file:border-borderSubtle file:bg-canvas file:px-3 file:py-2 file:text-xs file:font-semibold file:text-gisNavy hover:file:bg-slate-100"
              />
              <Button
                disabled={parsedRows.length === 0 || importing}
                onClick={handleRunImport}
                className="shrink-0"
              >
                <Upload className="h-4 w-4" />
                {importing ? 'Importing...' : `Import ${parsedRows.length || 0} Row(s)`}
              </Button>
            </div>

            {parsedRows.length > 0 && (
              <div className="mt-4 overflow-x-auto rounded-md border border-borderSubtle">
                <table className="w-full text-left text-xs">
                  <thead className="bg-canvas text-textMuted">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Student ID</th>
                      <th className="px-3 py-2 font-semibold">Full Name</th>
                      <th className="px-3 py-2 font-semibold">Form</th>
                      <th className="px-3 py-2 font-semibold">Parent Email</th>
                      <th className="px-3 py-2 font-semibold">Classes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borderSubtle">
                    {parsedRows.slice(0, 10).map((row, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 font-mono">{row.student_code}</td>
                        <td className="px-3 py-2">{row.full_name}</td>
                        <td className="px-3 py-2">{row.form_level}</td>
                        <td className="px-3 py-2">{row.parent_email || '—'}</td>
                        <td className="px-3 py-2 font-mono">{row.class_codes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {pinSheet.length > 0 && (
            <Card className="border-gisGold bg-white p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-gisNavy">
                    Printable Student Check-In PIN Sheet
                  </h3>
                  <p className="text-xs text-textMuted">
                    Gaborone International School • Confidential Student Access Credentials
                  </p>
                </div>
                <Button size="sm" variant="secondary" className="no-print" onClick={() => window.print()}>
                  <Printer className="h-4 w-4" />
                  Print PIN Sheet
                </Button>
              </div>
              <div className="overflow-x-auto rounded-md border border-borderSubtle">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gisNavy text-white">
                    <tr>
                      <th className="px-3 py-2.5">Student ID</th>
                      <th className="px-3 py-2.5">Full Name</th>
                      <th className="px-3 py-2.5">Form Level</th>
                      <th className="px-3 py-2.5">4-Digit PIN</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borderSubtle">
                    {pinSheet.map((row) => (
                      <tr key={row.student_code}>
                        <td className="px-3 py-2 font-mono font-semibold text-gisNavy">
                          {row.student_code}
                        </td>
                        <td className="px-3 py-2">{row.full_name}</td>
                        <td className="px-3 py-2">{row.form_level}</td>
                        <td className="px-3 py-2 font-mono text-sm font-bold tracking-widest text-gisNavy">
                          {row.pin}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </section>

        {/* Parent Excuse Approvals */}
        <section id="excuses" className="no-print space-y-4">
          <h2 className="text-lg font-semibold text-textPrimary">Parent Excuse Note Approvals</h2>
          <Card className="p-0 overflow-hidden">
            {excuseRequests.length === 0 ? (
              <p className="p-6 text-center text-sm text-textMuted">No parent excuse notes submitted yet.</p>
            ) : (
              <div className="divide-y divide-borderSubtle">
                {excuseRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-textPrimary">
                          {req.student_name}
                        </span>
                        <span className="font-mono text-xs text-textMuted">{req.student_code}</span>
                        <StatusBadge status={req.status} />
                      </div>
                      <p className="mt-0.5 text-xs text-textMuted">
                        {req.class_name} • {req.recorded_at?.slice(0, 10)}
                      </p>
                      <p className="mt-1.5 rounded bg-canvas px-2.5 py-1.5 text-xs text-textPrimary">
                        {req.excuse_note}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleExcuseAction(req.id, 'excused')}
                        className="border-blue-200 text-statusExcused hover:bg-statusExcusedBg"
                      >
                        <CheckCircle className="h-3.5 w-3.5" />
                        Approve Excused
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleExcuseAction(req.id, 'absent')}
                        className="border-red-200 text-statusAbsent hover:bg-statusAbsentBg"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Decline
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </section>

        {/* Notice Board */}
        <div id="notices" className="no-print">
          <NoticeBoard notices={notices} />
        </div>
      </div>

      {/* Pinned Notice Modal */}
      {showNoticeModal && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handlePostNotice}
            className="w-full max-w-md rounded-xl border border-borderSubtle bg-white p-6 shadow-lg"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-textPrimary">Publish Official GIS Notice</h3>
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
                  placeholder="Official announcement title"
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-textPrimary">
                  Target Audience
                </label>
                <select
                  value={noticeTag}
                  onChange={(e) => setNoticeTag(e.target.value)}
                  className="h-10 w-full rounded-md border border-borderSubtle bg-white px-3 text-sm text-textPrimary focus:border-gisNavy focus:outline-none"
                >
                  <option value="all">All School</option>
                  <option value="parents">Parents</option>
                  <option value="Form 1">Form 1</option>
                  <option value="Form 2">Form 2</option>
                  <option value="Form 3">Form 3</option>
                  <option value="Form 4">Form 4</option>
                  <option value="clubs">Sports &amp; Clubs</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-textPrimary">Body</label>
                <textarea
                  rows={4}
                  value={noticeBody}
                  onChange={(e) => setNoticeBody(e.target.value)}
                  placeholder="Write official announcement..."
                  className="w-full rounded-md border border-borderSubtle bg-white p-3 text-sm text-textPrimary focus:border-gisNavy focus:outline-none focus:ring-2 focus:ring-gisNavy/15"
                  required
                />
              </div>
              <Checkbox
                checked={noticePinned}
                onCheckedChange={setNoticePinned}
                label="Pin notice to top of Notice Board"
              />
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
