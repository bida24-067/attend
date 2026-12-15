"use client";

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, ClipboardCheck, Download, FolderOpen, Megaphone } from 'lucide-react';
import { PortalShell } from '@/components/portal-shell';
import { PageErrorFallback, PageLoadingBuffer } from '@/components/page-state';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface ResourceRow {
  id: string;
  class_id: string;
  class_name: string;
  title: string;
  topic: string;
  description: string | null;
  file_name: string;
  file_url: string;
  teacher_name: string;
}

export default function StudentResourcesPage() {
  const [resources, setResources] = React.useState<ResourceRow[]>([]);
  const [search, setSearch] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadResources = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/resources');
      if (!res.ok) throw new Error('Failed to load subject resources.');
      const data = await res.json();
      setResources(data.resources || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load subject resources.');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadResources();
  }, [loadResources]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return resources;
    return resources.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.topic.toLowerCase().includes(q) ||
        r.class_name.toLowerCase().includes(q)
    );
  }, [resources, search]);

  const navItems = [
    { label: 'Notice Board', href: '/student', icon: <Megaphone className="h-4 w-4" /> },
    { label: 'Attendance', href: '/student/attendance', icon: <ClipboardCheck className="h-4 w-4" /> },
    { label: 'My Grades', href: '/student/grades', icon: <ClipboardCheck className="h-4 w-4" /> },
    { label: 'Resource Bank', href: '/student/resources', icon: <FolderOpen className="h-4 w-4" /> },
  ];

  return (
    <PortalShell role="student" userName="Student Portal" navItems={navItems}>
      <div className="space-y-6">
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
              <h1 className="text-2xl font-bold text-textPrimary">Subject Resource Bank</h1>
              <p className="text-sm text-textMuted">
                Study materials, notes, and links shared by your teachers.
              </p>
            </div>
          </div>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subject, topic, or title..."
            className="max-w-xs"
          />
        </div>

        {loading ? (
          <PageLoadingBuffer label="Loading subject resources..." />
        ) : error ? (
          <PageErrorFallback message={error} onRetry={loadResources} />
        ) : filtered.length === 0 ? (
          <Card className="p-6 text-sm text-textMuted">
            No resources available for your enrolled classes yet.
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((r) => (
              <Card key={r.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-gisNavy">{r.class_name}</span>
                    <span className="rounded bg-gisGoldLight px-2 py-0.5 text-[11px] font-semibold text-gisNavy">
                      {r.topic}
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-base font-bold text-textPrimary">{r.title}</h2>
                  {r.description && <p className="mt-1 text-xs text-textMuted">{r.description}</p>}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-borderSubtle pt-3 text-xs text-textMuted">
                  <span>By {r.teacher_name}</span>
                  <a
                    href={r.file_url}
                    download={r.file_name}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-gisNavy hover:underline"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download / Open
                  </a>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PortalShell>
  );
}
