"use client";

import * as React from 'react';
import { BarChart3, Download, Clock, LayoutDashboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { StatusBadge } from '@/components/status-badge';
import { PortalShell } from '@/components/portal-shell';
import { cn } from '@/lib/utils';

interface SubjectRow {
  subject_code: string;
  subject_name: string;
  form_level: string;
  totalSessions: number;
  totalEnrolled: number;
  totalPresent: number;
  totalAbsent: number;
  totalLate: number;
  totalExcused: number;
  attendanceRate: number;
}

interface DailyRow {
  date: string;
  totalSessions: number;
  totalEnrolled: number;
  totalPresent: number;
  totalAbsent: number;
  totalLate: number;
  totalExcused: number;
  attendanceRate: number;
}

interface AnalyticsResult {
  totalSessions: number;
  totalEnrolled: number;
  totalPresent: number;
  totalAbsent: number;
  totalLate: number;
  totalExcused: number;
  overallAttendanceRate: number;
  attendanceRate: number;
  subjects: SubjectRow[];
  daily: DailyRow[];
}

interface AnalyticsData {
  analytics: AnalyticsResult;
}

export default function TeacherAnalyticsPage() {
  const [data, setData] = React.useState<AnalyticsResult | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    fetch('/api/teacher/analytics')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load analytics');
        return res.json() as Promise<AnalyticsData>;
      })
      .then((json) => {
        if (!cancelled) {
          setData(json.analytics);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleExportCsv = () => {
    if (!data) return;

    const rows: string[][] = [
      ['Subject', 'Form Level', 'Sessions', 'Enrolled', 'Present', 'Absent', 'Late', 'Excused', 'Attendance Rate'],
      ...data.subjects.map((s) => [
        s.subject_name,
        s.form_level,
        String(s.totalSessions),
        String(s.totalEnrolled),
        String(s.totalPresent),
        String(s.totalAbsent),
        String(s.totalLate),
        String(s.totalExcused),
        `${s.attendanceRate}%`,
      ]),
      [],
      ['Date', 'Sessions', 'Enrolled', 'Present', 'Absent', 'Late', 'Excused', 'Attendance Rate'],
      ...data.daily.map((d) => [
        d.date,
        String(d.totalSessions),
        String(d.totalEnrolled),
        String(d.totalPresent),
        String(d.totalAbsent),
        String(d.totalLate),
        String(d.totalExcused),
        `${d.attendanceRate}%`,
      ]),
    ];

    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `gis-attendance-analytics-${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const navItems = [
    {
      label: 'Overview',
      href: '/teacher',
      icon: <LayoutDashboard className="h-4 w-4" />,
    },
    {
      label: 'Analytics',
      href: '/teacher/analytics',
      icon: <BarChart3 className="h-4 w-4" />,
    },
  ];

  const renderContent = () => {
    if (loading) {
      return (
        <div className="min-h-screen bg-canvas text-textPrimary p-6">
          <div className="flex items-center justify-center h-64">
            <Clock className="h-8 w-8 animate-spin text-gisNavy" />
            <span className="ml-2 text-sm font-medium text-textMuted">Loading analytics…</span>
          </div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="min-h-screen bg-canvas text-textPrimary p-6">
          <div className="max-w-md mx-auto bg-white rounded-lg border border-borderSubtle p-6">
            <h2 className="text-lg font-semibold text-textPrimary mb-2">Unable to load analytics</h2>
            <p className="text-sm text-textMuted mb-4">{error}</p>
            <Button onClick={() => window.location.reload()}>Try Again</Button>
          </div>
        </div>
      );
    }

    if (!data) {
      return null;
    }

    const presentRate = data.overallAttendanceRate;
    const absentRate = data.totalEnrolled > 0 ? Math.round((data.totalAbsent / data.totalEnrolled) * 1000) / 10 : 0;
    const lateRate = data.totalEnrolled > 0 ? Math.round((data.totalLate / data.totalEnrolled) * 1000) / 10 : 0;
    const excusedRate = data.totalEnrolled > 0 ? Math.round((data.totalExcused / data.totalEnrolled) * 1000) / 10 : 0;

    return (
      <div className="min-h-screen bg-canvas text-textPrimary p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-textPrimary">Attendance Analytics</h1>
            <p className="mt-1 text-sm text-textMuted">
              Subject-wise and daily attendance trends for your classes.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              className="flex items-center gap-2"
            >
              <Download className="h-4 w-4" /> Export CSV
            </Button>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card className="bg-white border-borderSubtle">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-textMuted uppercase tracking-wider font-semibold">Total Sessions</p>
                <p className="text-2xl font-bold text-textPrimary">{data.totalSessions}</p>
              </div>
              <div className="rounded-md bg-gisNavy/10 p-2 text-gisNavy">
                <BarChart3 className="h-5 w-5" />
              </div>
            </div>
          </Card>
          <Card className="bg-white border-borderSubtle">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-textMuted uppercase tracking-wider font-semibold">Attendance Rate</p>
                <p className="text-2xl font-bold text-textPrimary">{presentRate}%</p>
              </div>
              <div className="rounded-md bg-statusPresentBg/10 p-2 text-statusPresent">
                <Clock className="h-5 w-5" />
              </div>
            </div>
          </Card>
          <Card className="bg-white border-borderSubtle">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-textMuted uppercase tracking-wider font-semibold">Present</p>
                <p className="text-2xl font-bold text-statusPresent">{data.totalPresent}</p>
              </div>
              <StatusBadge status="present" className="ml-auto" />
            </div>
          </Card>
          <Card className="bg-white border-borderSubtle">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-textMuted uppercase tracking-wider font-semibold">Absent</p>
                <p className="text-2xl font-bold text-statusAbsent">{data.totalAbsent}</p>
              </div>
              <StatusBadge status="absent" className="ml-auto" />
            </div>
          </Card>
          <Card className="bg-white border-borderSubtle">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-textMuted uppercase tracking-wider font-semibold">Late</p>
                <p className="text-2xl font-bold text-statusLate">{data.totalLate}</p>
              </div>
              <StatusBadge status="late" className="ml-auto" />
            </div>
          </Card>
          <Card className="bg-white border-borderSubtle">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-textMuted uppercase tracking-wider font-semibold">Excused</p>
                <p className="text-2xl font-bold text-statusExcused">{data.totalExcused}</p>
              </div>
              <StatusBadge status="excused" className="ml-auto" />
            </div>
          </Card>
        </div>

        {/* Subject Breakdown */}
        <section className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-textPrimary">By Subject</h2>
            <p className="text-xs text-textMuted">
              Attendance rate = present ÷ enrolled students per subject
            </p>
          </div>
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-borderSubtle">
                    <th className="pb-3 text-xs font-semibold text-textMuted uppercase">Subject</th>
                    <th className="pb-3 text-xs font-semibold text-textMuted uppercase">Form Level</th>
                    <th className="pb-3 text-xs font-semibold text-textMuted uppercase text-right">Sessions</th>
                    <th className="pb-3 text-xs font-semibold text-textMuted uppercase text-right">Enrolled</th>
                    <th className="pb-3 text-xs font-semibold text-textMuted uppercase text-right">Present</th>
                    <th className="pb-3 text-xs font-semibold text-textMuted uppercase text-right">Absent</th>
                    <th className="pb-3 text-xs font-semibold text-textMuted uppercase text-right">Late</th>
                    <th className="pb-3 text-xs font-semibold text-textMuted uppercase text-right">Excused</th>
                    <th className="pb-3 text-xs font-semibold text-textMuted uppercase text-right">Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {data.subjects.map((s) => (
                    <tr key={s.subject_code} className="border-b border-borderSubtle hover:bg-slate-50/50">
                      <td className="py-3 text-sm text-textPrimary">{s.subject_name}</td>
                      <td className="py-3 text-sm text-textMuted">{s.form_level}</td>
                      <td className="py-3 text-sm text-textMuted text-right">{s.totalSessions}</td>
                      <td className="py-3 text-sm text-textMuted text-right">{s.totalEnrolled}</td>
                      <td className="py-3 text-sm text-statusPresent text-right">{s.totalPresent}</td>
                      <td className="py-3 text-sm text-statusAbsent text-right">{s.totalAbsent}</td>
                      <td className="py-3 text-sm text-statusLate text-right">{s.totalLate}</td>
                      <td className="py-3 text-sm text-statusExcused text-right">{s.totalExcused}</td>
                      <td className="py-3 text-sm font-semibold text-textPrimary text-right">
                        {s.attendanceRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </section>

        {/* Daily Breakdown */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-textPrimary">Daily Trends</h2>
            <p className="text-xs text-textMuted">
              Attendance rate = present ÷ enrolled students per day
            </p>
          </div>
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-borderSubtle">
                    <th className="pb-3 text-xs font-semibold text-textMuted uppercase">Date</th>
                    <th className="pb-3 text-xs font-semibold text-textMuted uppercase text-right">Sessions</th>
                    <th className="pb-3 text-xs font-semibold text-textMuted uppercase text-right">Enrolled</th>
                    <th className="pb-3 text-xs font-semibold text-textMuted uppercase text-right">Present</th>
                    <th className="pb-3 text-xs font-semibold text-textMuted uppercase text-right">Absent</th>
                    <th className="pb-3 text-xs font-semibold text-textMuted uppercase text-right">Late</th>
                    <th className="pb-3 text-xs font-semibold text-textMuted uppercase text-right">Excused</th>
                    <th className="pb-3 text-xs font-semibold text-textMuted uppercase text-right">Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {data.daily.map((d) => (
                    <tr key={d.date} className="border-b border-borderSubtle hover:bg-slate-50/50">
                      <td className="py-3 text-sm text-textPrimary">{d.date}</td>
                      <td className="py-3 text-sm text-textMuted text-right">{d.totalSessions}</td>
                      <td className="py-3 text-sm text-textMuted text-right">{d.totalEnrolled}</td>
                      <td className="py-3 text-sm text-statusPresent text-right">{d.totalPresent}</td>
                      <td className="py-3 text-sm text-statusAbsent text-right">{d.totalAbsent}</td>
                      <td className="py-3 text-sm text-statusLate text-right">{d.totalLate}</td>
                      <td className="py-3 text-sm text-statusExcused text-right">{d.totalExcused}</td>
                      <td className="py-3 text-sm font-semibold text-textPrimary text-right">
                        {d.attendanceRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </section>
      </div>
    );
  };

  return (
    <PortalShell role="teacher" userName="Teacher" userMeta="Forms 1–4" navItems={navItems}>
      {renderContent()}
    </PortalShell>
  );
}
