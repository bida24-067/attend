"use client";

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  LayoutDashboard,
  Users,
  Trash2,
  BookOpen,
  UserPlus,
  Check,
} from 'lucide-react';
import { PortalShell } from '@/components/portal-shell';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';

interface StaffUser {
  id: string;
  role: 'teacher' | 'admin';
  full_name: string;
  email: string | null;
  must_change_password: boolean;
  created_at: string;
}

interface ClassItem {
  id: string;
  name: string;
  subject_code: string;
  form_level: string;
  teacher_id: string | null;
}

export default function AdminStaffPage() {
  const { toast } = useToast();
  const [users, setUsers] = React.useState<StaffUser[]>([]);
  const [classes, setClasses] = React.useState<ClassItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  // Create form state
  const [role, setRole] = React.useState<'teacher' | 'admin'>('teacher');
  const [fullName, setFullName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [pin, setPin] = React.useState('');
  const [creating, setCreating] = React.useState(false);

  // Class assignment modal/drawer state
  const [editingTeacher, setEditingTeacher] = React.useState<StaffUser | null>(null);
  const [selectedClassIds, setSelectedClassIds] = React.useState<string[]>([]);
  const [savingClasses, setSavingClasses] = React.useState(false);

  const loadStaff = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/users');
      if (!res.ok) {
        toast({ title: 'Error', description: 'Failed to load staff accounts.', variant: 'destructive' });
        return;
      }
      const data = await res.json();
      setUsers(data.users || []);
      setClasses(data.classes || []);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  React.useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, fullName, email, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: 'Failed to create account', description: data.error, variant: 'destructive' });
        return;
      }
      toast({
        title: 'Staff account created',
        description: `${data.user.full_name} will be prompted to reset their password on initial login.`,
        variant: 'success',
      });
      setFullName('');
      setEmail('');
      setPin('');
      loadStaff();
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (user: StaffUser) => {
    const res = await fetch(`/api/admin/users?id=${encodeURIComponent(user.id)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: 'Delete failed', description: data.error, variant: 'destructive' });
      return;
    }
    toast({ title: 'Account removed', description: `${user.full_name} has been removed.`, variant: 'success' });
    loadStaff();
  };

  const openClassManager = (teacher: StaffUser) => {
    setEditingTeacher(teacher);
    setSelectedClassIds(classes.filter((c) => c.teacher_id === teacher.id).map((c) => c.id));
  };

  const toggleClass = (classId: string) => {
    setSelectedClassIds((prev) =>
      prev.includes(classId) ? prev.filter((id) => id !== classId) : [...prev, classId]
    );
  };

  const handleSaveClasses = async () => {
    if (!editingTeacher) return;
    setSavingClasses(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: editingTeacher.id, classIds: selectedClassIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: 'Save failed', description: data.error, variant: 'destructive' });
        return;
      }
      toast({
        title: 'Classes updated',
        description: `Updated assigned classes for ${editingTeacher.full_name}.`,
        variant: 'success',
      });
      setEditingTeacher(null);
      loadStaff();
    } finally {
      setSavingClasses(false);
    }
  };

  const navItems = [
    { label: 'Admin Dashboard', href: '/admin', icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: 'Staff Accounts', href: '/admin/staff', icon: <Users className="h-4 w-4" /> },
  ];

  return (
    <PortalShell role="admin" userName="GIS Admin Office" navItems={navItems}>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href="/admin"
            aria-label="Back to Admin Dashboard"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-borderSubtle bg-white text-textPrimary hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-textPrimary">Staff Account Management</h1>
            <p className="text-sm text-textMuted">
              Add, remove, and manage teacher &amp; admin accounts and assign classes.
            </p>
          </div>
        </div>

        {/* Add Teacher / Admin */}
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-gisNavy" />
            <h2 className="text-base font-semibold text-textPrimary">Add Teacher or Admin</h2>
          </div>
          <p className="mb-4 text-xs text-textMuted">
            New accounts are created with a temporary PIN/password and must reset it on their first login.
          </p>
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'teacher' | 'admin')}
              className="h-10 rounded-md border border-borderSubtle bg-white px-3 text-sm text-textPrimary focus:border-gisNavy focus:outline-none"
              aria-label="Staff Role"
            >
              <option value="teacher">Teacher</option>
              <option value="admin">Admin</option>
            </select>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full Name"
              required
            />
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (e.g. name@gis.ac.bw)"
              required
            />
            <Input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Temporary PIN / Password"
              required
            />
            <Button type="submit" disabled={creating}>
              {creating ? 'Creating...' : 'Create Account'}
            </Button>
          </form>
        </Card>

        {/* Staff List */}
        <Card className="overflow-hidden">
          <div className="border-b border-borderSubtle bg-canvas px-5 py-3">
            <h2 className="text-sm font-semibold text-textPrimary">
              Existing Staff Accounts ({users.length})
            </h2>
          </div>
          {loading ? (
            <div className="p-6 text-sm text-textMuted">Loading staff accounts...</div>
          ) : users.length === 0 ? (
            <div className="p-6 text-sm text-textMuted">No staff accounts found.</div>
          ) : (
            <div className="divide-y divide-borderSubtle">
              {users.map((u) => {
                const teacherClasses = classes.filter((c) => c.teacher_id === u.id);
                return (
                  <div
                    key={u.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-textPrimary">{u.full_name}</span>
                        <span
                          className={cn(
                            'rounded px-2 py-0.5 text-[11px] font-bold uppercase',
                            u.role === 'admin'
                              ? 'bg-gisGoldLight text-gisNavy'
                              : 'bg-slate-100 text-textPrimary'
                          )}
                        >
                          {u.role}
                        </span>
                        {u.must_change_password && (
                          <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                            Password Reset Pending
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-textMuted">{u.email || 'No email'}</p>
                      {u.role === 'teacher' && (
                        <p className="text-xs text-textMuted">
                          Classes:{' '}
                          {teacherClasses.length > 0
                            ? teacherClasses.map((c) => c.name).join(', ')
                            : 'None assigned'}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {u.role === 'teacher' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openClassManager(u)}
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          Manage Classes
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(u)}
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Manage Teacher Classes Modal */}
        {editingTeacher && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <Card className="w-full max-w-lg bg-white p-6 shadow-lg">
              <h3 className="text-lg font-bold text-textPrimary">
                Assign Classes — {editingTeacher.full_name}
              </h3>
              <p className="mt-1 text-xs text-textMuted">
                Select all classes this teacher teaches.
              </p>
              <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1">
                {classes.map((cls) => {
                  const checked = selectedClassIds.includes(cls.id);
                  return (
                    <button
                      key={cls.id}
                      type="button"
                      onClick={() => toggleClass(cls.id)}
                      className={cn(
                        'flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-sm transition',
                        checked
                          ? 'border-gisNavy bg-gisGoldLight/40 text-gisNavy'
                          : 'border-borderSubtle bg-white text-textPrimary hover:bg-slate-50'
                      )}
                    >
                      <div>
                        <div className="font-medium">{cls.name}</div>
                        <div className="text-xs text-textMuted">
                          {cls.subject_code} · {cls.form_level}
                        </div>
                      </div>
                      {checked && <Check className="h-4 w-4 text-gisNavy" />}
                    </button>
                  );
                })}
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditingTeacher(null)}>
                  Cancel
                </Button>
                <Button onClick={handleSaveClasses} disabled={savingClasses}>
                  {savingClasses ? 'Saving...' : 'Save Classes'}
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </PortalShell>
  );
}
