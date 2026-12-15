"use client";

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  Download,
  FolderOpen,
  LayoutDashboard,
  Plus,
  Trash2,
} from 'lucide-react';
import { PortalShell } from '@/components/portal-shell';
import { PageErrorFallback, PageLoadingBuffer } from '@/components/page-state';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';

interface ResourceRow {
  id: string;
  class_id: string;
  class_name: string;
  title: string;
  topic: string;
  description: string | null;
  file_name: string;
  file_type: string;
  file_url: string;
  created_at: string;
}

interface ClassItem {
  id: string;
  name: string;
  form_level: string;
}

export default function TeacherResourcesPage() {
  const { toast } = useToast();
  const [resources, setResources] = React.useState<ResourceRow[]>([]);
  const [classes, setClasses] = React.useState<ClassItem[]>([]);
  const [selectedClassId, setSelectedClassId] = React.useState('');
  const [search, setSearch] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Upload form
  const [title, setTitle] = React.useState('');
  const [topic, setTopic] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [file, setFile] = React.useState<File | null>(null);
  const [linkUrl, setLinkUrl] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  const loadResources = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/resources');
      if (!res.ok) throw new Error('Failed to load resource bank.');
      const data = await res.json();
      setResources(data.resources || []);
      const clsList = (data.classes || []) as ClassItem[];
      setClasses(clsList);
      if (clsList.length > 0 && !selectedClassId) {
        setSelectedClassId(clsList[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load resource bank.');
    } finally {
      setLoading(false);
    }
  }, [selectedClassId]);

  React.useEffect(() => {
    loadResources();
  }, [loadResources]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || (!file && !linkUrl.trim())) {
      toast({
        title: 'Missing file or link',
        description: 'Attach a file or enter a resource URL.',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    try {
      let fileUrl = linkUrl.trim();
      let fileName = title.trim();
      let fileType = 'link';

      if (file) {
        fileName = file.name;
        fileType = file.type || 'file';
        fileUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed to read file'));
          reader.readAsDataURL(file);
        });
      }

      const res = await fetch('/api/resources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classId: selectedClassId,
          title,
          topic: topic || 'General',
          description,
          fileName,
          fileType,
          fileUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: 'Upload failed', description: data.error, variant: 'destructive' });
        return;
      }

      toast({ title: 'Resource added', description: `${title} is now available to students.`, variant: 'success' });
      setTitle('');
      setTopic('');
      setDescription('');
      setFile(null);
      setLinkUrl('');
      loadResources();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/resources?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      toast({ title: 'Resource removed', variant: 'success' });
      loadResources();
    }
  };

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return resources.filter((r) => {
      if (selectedClassId && r.class_id !== selectedClassId) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.topic.toLowerCase().includes(q) ||
        r.file_name.toLowerCase().includes(q)
      );
    });
  }, [resources, selectedClassId, search]);

  const navItems = [
    { label: 'Teacher Dashboard', href: '/teacher', icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: 'Resource Bank', href: '/teacher/resources', icon: <FolderOpen className="h-4 w-4" /> },
  ];

  return (
    <PortalShell role="teacher" userName="Teacher Portal" navItems={navItems}>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href="/teacher"
            aria-label="Back to Teacher Dashboard"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-borderSubtle bg-white text-textPrimary hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-textPrimary">Subject Resource Bank</h1>
            <p className="text-sm text-textMuted">
              Upload study guides, past papers, and links for your classes.
            </p>
          </div>
        </div>

        {loading ? (
          <PageLoadingBuffer label="Loading resource bank..." />
        ) : error ? (
          <PageErrorFallback message={error} onRetry={loadResources} />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <BookOpen className="h-4 w-4 text-gisNavy" />
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="h-10 rounded-md border border-borderSubtle bg-white px-3 text-sm font-medium text-textPrimary focus:border-gisNavy focus:outline-none"
                aria-label="Select Class"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.form_level})
                  </option>
                ))}
              </select>
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by title, topic, or filename..."
                className="h-10 max-w-xs"
              />
            </div>

            <Card className="p-5">
              <div className="mb-3 flex items-center gap-2">
                <Plus className="h-4 w-4 text-gisNavy" />
                <h2 className="text-base font-semibold text-textPrimary">Add Resource</h2>
              </div>
              <form onSubmit={handleUpload} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Resource Title (e.g. Chapter 4 Notes)"
                  required
                />
                <Input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Topic / Unit (e.g. Algebra)"
                />
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description (optional)"
                />
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="h-10 rounded-md border border-borderSubtle bg-white px-3 py-2 text-xs text-textPrimary"
                />
                <Input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="Or paste external link (https://...)"
                />
                <Button type="submit" disabled={saving}>
                  {saving ? 'Uploading...' : 'Add Resource'}
                </Button>
              </form>
            </Card>

            <Card className="overflow-hidden">
              <div className="border-b border-borderSubtle bg-canvas px-5 py-3">
                <h2 className="text-sm font-semibold text-textPrimary">
                  Class Resources ({filtered.length})
                </h2>
              </div>
              {filtered.length === 0 ? (
                <div className="p-6 text-sm text-textMuted">No resources uploaded for this class yet.</div>
              ) : (
                <div className="divide-y divide-borderSubtle">
                  {filtered.map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-textPrimary">{r.title}</span>
                          <span className="rounded bg-gisGoldLight px-2 py-0.5 text-[11px] font-semibold text-gisNavy">
                            {r.topic}
                          </span>
                        </div>
                        {r.description && <p className="mt-0.5 text-xs text-textMuted">{r.description}</p>}
                        <p className="mt-0.5 text-[11px] text-textMuted">{r.file_name}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={r.file_url}
                          download={r.file_name}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-borderSubtle bg-white px-3 text-xs font-medium text-textPrimary hover:bg-slate-50"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Open
                        </a>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDelete(r.id)}
                          className="text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </>
        )}
      </div>
    </PortalShell>
  );
}
