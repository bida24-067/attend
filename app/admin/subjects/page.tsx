"use client";

import * as React from 'react';
import {
  Shield,
  Plus,
  Trash2,
  Edit3,
  RefreshCw,
  User,
  BookOpen,
} from 'lucide-react';
import { PortalShell } from '@/components/portal-shell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';

interface SubjectRow {
  id: string;
  subject_code: string;
  name: string;
  description: string;
  form_level: string;
  target_audience: string;
  created_at: string;
}

interface TeacherOption {
  id: string;
  full_name: string;
  email: string | null;
}

interface CreateSubjectInput {
  subject_code: string;
  name: string;
  description: string;
  form_level: string;
  target_audience: string;
}

export default function AdminSubjectsPage() {
  const { toast } = useToast();
  const [subjects, setSubjects] = React.useState<SubjectRow[]>([]);
  const [teachers, setTeachers] = React.useState<TeacherOption[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [creating, setCreating] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [assigning, setAssigning] = React.useState<string | null>(null);

  // Create form state
  const [newSubject, setNewSubject] = React.useState<CreateSubjectInput>({
    subject_code: '',
    name: '',
    description: '',
    form_level: 'Form 4',
    target_audience: '',
  });

  // Edit form state
  const [editData, setEditData] = React.useState<Partial<SubjectRow>>({});

  // Assignment state
  const [assignTeacherId, setAssignTeacherId] = React.useState<string>('');
  const [assignSubjectCode, setAssignSubjectCode] = React.useState<string>('');

  React.useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [subjRes, usersRes] = await Promise.all([
        fetch('/api/admin/subjects'),
        fetch('/api/admin/users'),
      ]);
      if (subjRes.ok) {
        const subjData = await subjRes.json();
        setSubjects(subjData.subjects || []);
      }
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        const teacherList = (usersData.users || []).filter(
          (u: any) => u.role === 'teacher'
        );
        setTeachers(teacherList);
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to load data.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch('/api/admin/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject_code: newSubject.subject_code.trim().toUpperCase(),
          name: newSubject.name.trim(),
          description: newSubject.description.trim(),
          form_level: newSubject.form_level.trim(),
          target_audience: newSubject.target_audience.trim(),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSubjects((prev) => [...prev, data.subject]);
        setNewSubject({
          subject_code: '',
          name: '',
          description: '',
          form_level: 'Form 4',
          target_audience: '',
        });
        toast({ title: 'Subject created', description: `${data.subject.name} has been added.` });
      } else {
        const err = await res.json();
        toast({ title: 'Error', description: err.error || 'Failed to create subject.', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to create subject.', variant: 'destructive' });
    } finally {
      setCreating(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    try {
      const res = await fetch(`/api/admin/subjects/${editingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editData.name?.trim(),
          description: editData.description?.trim(),
          form_level: editData.form_level?.trim(),
          target_audience: editData.target_audience?.trim(),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSubjects((prev) => prev.map((s) => (s.id === editingId ? data.subject : s)));
        setEditingId(null);
        toast({ title: 'Subject updated', description: `${data.subject.name} has been updated.` });
      } else {
        const err = await res.json();
        toast({ title: 'Error', description: err.error || 'Failed to update subject.', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to update subject.', variant: 'destructive' });
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssigning(assignTeacherId);
    try {
      const res = await fetch('/api/admin/subjects/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teacher_id: assignTeacherId,
          subject_code: assignSubjectCode,
        }),
      });
      if (res.ok) {
        toast({ title: 'Subject assigned', description: 'Subject assigned to teacher.' });
        setAssignTeacherId('');
        setAssignSubjectCode('');
      } else {
        const err = await res.json();
        toast({ title: 'Error', description: err.error || 'Failed to assign subject.', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to assign subject.', variant: 'destructive' });
    } finally {
      setAssigning(null);
    }
  };

  const openEdit = (subject: SubjectRow) => {
    setEditData({
      name: subject.name,
      description: subject.description,
      form_level: subject.form_level,
      target_audience: subject.target_audience,
    });
    setEditingId(subject.id);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas text-textPrimary p-6 flex items-center justify-center">
        <div className="flex items-center gap-2">
          <RefreshCw className="h-5 w-5 animate-spin" />
          <span className="text-sm font-medium text-textMuted">Loading subjects…</span>
        </div>
      </div>
    );
  }

  const navItems = [
    { label: 'Users', href: '/admin/users', icon: <User className="h-4 w-4" /> },
    { label: 'Subjects', href: '/admin/subjects', icon: <Shield className="h-4 w-4" /> },
  ];

  return (
    <PortalShell role="admin" userName="Admin Office" userMeta="GIS Attendance Portal" navItems={navItems}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-textPrimary">Subject Management</h1>
            <p className="mt-1 text-sm text-textMuted">
              Create, edit, and assign subjects to teachers across Forms 1–4.
            </p>
          </div>
        </div>

        {/* Create Subject Card */}
        <Card className="bg-white border-borderSubtle">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-textPrimary mb-4 flex items-center gap-2">
              <Plus className="h-4 w-4 text-gisNavy" /> Create New Subject
            </h2>
            <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="col-span-full lg:col-span-2">
                <label className="block text-xs font-medium text-textMuted mb-1">Subject Code</label>
                <Input
                  value={newSubject.subject_code}
                  onChange={(e) => setNewSubject({ ...newSubject, subject_code: e.target.value })}
                  placeholder="e.g. MATH-0580"
                  required
                />
              </div>
              <div className="col-span-full lg:col-span-2">
                <label className="block text-xs font-medium text-textMuted mb-1">Subject Name</label>
                <Input
                  value={newSubject.name}
                  onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
                  placeholder="e.g. IGCSE Mathematics"
                  required
                />
              </div>
              <div className="col-span-full">
                <label className="block text-xs font-medium text-textMuted mb-1">Description</label>
                <Input
                  value={newSubject.description}
                  onChange={(e) => setNewSubject({ ...newSubject, description: e.target.value })}
                  placeholder="e.g. Cambridge IGCSE Mathematics 0580"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-textMuted mb-1">Form Level</label>
                <select
                  value={newSubject.form_level}
                  onChange={(e) => setNewSubject({ ...newSubject, form_level: e.target.value })}
                  className="w-full rounded border border-borderSubtle bg-white px-3 py-2 text-sm focus:border-gisNavy focus:outline-none"
                >
                  <option value="Form 1">Form 1</option>
                  <option value="Form 2">Form 2</option>
                  <option value="Form 3">Form 3</option>
                  <option value="Form 4">Form 4</option>
                </select>
              </div>
              <div className="col-span-full">
                <label className="block text-xs font-medium text-textMuted mb-1">Target Audience</label>
                <Input
                  value={newSubject.target_audience}
                  onChange={(e) => setNewSubject({ ...newSubject, target_audience: e.target.value })}
                  placeholder="e.g. Form 4 students taking IGCSE"
                  required
                />
              </div>
              <div className="col-span-full flex items-end gap-2">
                <Button type="submit" disabled={creating} className="w-auto">
                  {creating ? 'Creating…' : 'Create Subject'}
                </Button>
                <Button type="button" variant="outline" onClick={() => setNewSubject({ subject_code: '', name: '', description: '', form_level: 'Form 4', target_audience: '' })}>Cancel</Button>
              </div>
            </form>
          </div>
        </Card>

        {/* Subjects Table */}
        <Card className="bg-white border-borderSubtle">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-borderSubtle bg-canvas">
                  <th className="px-4 py-3 text-xs font-semibold text-textMuted uppercase">Code</th>
                  <th className="px-4 py-3 text-xs font-semibold text-textMuted uppercase">Name</th>
                  <th className="px-4 py-3 text-xs font-semibold text-textMuted uppercase">Description</th>
                  <th className="px-4 py-3 text-xs font-semibold text-textMuted uppercase">Form</th>
                  <th className="px-4 py-3 text-xs font-semibold text-textMuted uppercase">Target Audience</th>
                  <th className="px-4 py-3 text-xs font-semibold text-textMuted uppercase">Actions</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((subject) => (
                  <tr key={subject.id} className="border-b border-borderSubtle hover:bg-slate-50/50">
                    <td className="px-4 py-3 text-sm font-medium text-textPrimary">
                      {subject.subject_code}
                    </td>
                    <td className="px-4 py-3 text-sm text-textPrimary">{subject.name}</td>
                    <td className="px-4 py-3 text-sm text-textMuted">{subject.description}</td>
                    <td className="px-4 py-3 text-sm text-textMuted">{subject.form_level}</td>
                    <td className="px-4 py-3 text-sm text-textMuted">{subject.target_audience}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEdit(subject)}
                          disabled={editingId !== null}
                        >
                          <Edit3 className="h-3 w-3" /> Edit
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {subjects.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-textMuted">
                      No subjects found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Edit Subject Modal */}
        {editingId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setEditingId(null)} />
            <div className="bg-white rounded-lg border border-borderSubtle p-6 w-full max-w-md shadow-xl">
              <h2 className="text-lg font-semibold text-textPrimary mb-4">Edit Subject</h2>
              <form onSubmit={handleUpdate} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-textMuted mb-1">Subject Name</label>
                  <Input
                    value={editData.name || ''}
                    onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-textMuted mb-1">Description</label>
                  <Input
                    value={editData.description || ''}
                    onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-textMuted mb-1">Form Level</label>
                  <select
                    value={editData.form_level || 'Form 4'}
                    onChange={(e) => setEditData({ ...editData, form_level: e.target.value })}
                    className="w-full rounded border border-borderSubtle bg-white px-3 py-2 text-sm focus:border-gisNavy focus:outline-none"
                  >
                    <option value="Form 1">Form 1</option>
                    <option value="Form 2">Form 2</option>
                    <option value="Form 3">Form 3</option>
                    <option value="Form 4">Form 4</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-textMuted mb-1">Target Audience</label>
                  <Input
                    value={editData.target_audience || ''}
                    onChange={(e) => setEditData({ ...editData, target_audience: e.target.value })}
                    required
                  />
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setEditingId(null)}>Cancel</Button>
                  <Button type="submit" disabled={editingId === null}>Save Changes</Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Assign Subject to Teacher Section */}
        <Card className="bg-white border-borderSubtle">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-textPrimary mb-4 flex items-center gap-2">
              <User className="h-4 w-4 text-gisNavy" /> Assign Subject to Teacher
            </h2>
            <form onSubmit={handleAssign} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-textMuted mb-1">Teacher</label>
                <select
                  value={assignTeacherId}
                  onChange={(e) => setAssignTeacherId(e.target.value)}
                  className="w-full rounded border border-borderSubtle bg-white px-3 py-2 text-sm focus:border-gisNavy focus:outline-none"
                >
                  <option value="">Select a teacher</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.full_name} ({t.email})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-textMuted mb-1">Subject Code</label>
                <Input
                  value={assignSubjectCode}
                  onChange={(e) => setAssignSubjectCode(e.target.value.toUpperCase())}
                  placeholder="e.g. MATH-0580"
                  required
                />
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={assigning === null ? false : true || !assignTeacherId || !assignSubjectCode} className="w-auto">
                  {assigning ? 'Assigning…' : 'Assign Subject'}
                </Button>
              </div>
            </form>
          </div>
        </Card>
      </div>
    </PortalShell>
  );
}
