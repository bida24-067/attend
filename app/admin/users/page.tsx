"use client";

import * as React from 'react';
import {
  User,
  Shield,
  Lock,
  EyeOff,
  Plus,
  Trash2,
  Edit3,
  RefreshCw,
  Mail,
} from 'lucide-react';
import { PortalShell } from '@/components/portal-shell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';

interface UserRow {
  id: string;
  role: 'admin' | 'teacher' | 'student' | 'parent';
  full_name: string;
  email: string | null;
  student_code: string | null;
  form_level: string | null;
  status: 'active' | 'deactivated';
  must_change_password: boolean;
  is_super_admin: boolean;
  created_at: string;
}

interface CreateUserInput {
  role: 'admin' | 'teacher' | 'student' | 'parent';
  full_name: string;
  email: string;
  student_code?: string;
  form_level?: string;
}

const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin',
  teacher: 'Teacher',
  student: 'Student',
  parent: 'Parent',
};

const ROLE_ICONS: Record<string, React.ReactNode> = {
  admin: <Shield className="h-4 w-4" />,
  teacher: <User className="h-4 w-4" />,
  student: <User className="h-4 w-4" />,
  parent: <User className="h-4 w-4" />,
};

const STATUS_BADGE: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  deactivated: 'bg-red-100 text-red-800',
};

export default function AdminUsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = React.useState<UserRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [creating, setCreating] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [deactivatingId, setDeactivatingId] = React.useState<string | null>(null);
  const [resettingId, setResettingId] = React.useState<string | null>(null);
  const [tempPassword, setTempPassword] = React.useState<string | null>(null);

  // Create form state
  const [newUser, setNewUser] = React.useState<CreateUserInput>({
    role: 'teacher',
    full_name: '',
    email: '',
    student_code: '',
    form_level: '',
  });

  // Edit form state
  const [editData, setEditData] = React.useState<{
    full_name: string;
    email: string;
    form_level: string;
  }>({ full_name: '', email: '', form_level: '' });

  React.useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/users');
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      } else {
        toast({ title: 'Error', description: 'Failed to load users.', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to load users.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: newUser.role,
          full_name: newUser.full_name.trim(),
          email: newUser.email.trim().toLowerCase(),
          student_code: newUser.student_code?.trim() || undefined,
          form_level: newUser.form_level?.trim() || undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setUsers((prev) => [...prev, data.user]);
        setNewUser({ role: 'teacher', full_name: '', email: '', student_code: '', form_level: '' });
        toast({ title: 'User created', description: `${data.user.full_name} has been added.` });
      } else {
        const err = await res.json();
        toast({ title: 'Error', description: err.error || 'Failed to create user.', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to create user.', variant: 'destructive' });
    } finally {
      setCreating(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setEditingId(editingId); // keep button disabled state
    try {
      const res = await fetch(`/api/admin/users/${editingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: editData.full_name.trim(),
          email: editData.email.trim().toLowerCase(),
          form_level: editData.form_level.trim() || undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setUsers((prev) => prev.map((u) => (u.id === editingId ? data.user : u)));
        setEditingId(null);
        toast({ title: 'User updated', description: `${data.user.full_name} has been updated.` });
      } else {
        const err = await res.json();
        toast({ title: 'Error', description: err.error || 'Failed to update user.', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to update user.', variant: 'destructive' });
    }
  };

  const handleDeactivate = async (id: string) => {
    if (!window.confirm('Are you sure you want to deactivate this user?')) return;
    setDeactivatingId(id);
    try {
      const res = await fetch(`/api/admin/users/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status: 'deactivated' as const } : u)));
        toast({ title: 'User deactivated', description: 'The user has been deactivated.' });
      } else {
        const err = await res.json();
        toast({ title: 'Error', description: err.error || 'Failed to deactivate user.', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to deactivate user.', variant: 'destructive' });
    } finally {
      setDeactivatingId(null);
    }
  };

  const handleResetPassword = async (id: string) => {
    setResettingId(id);
    try {
      const res = await fetch(`/api/admin/users/${id}/reset-password`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setTempPassword(data.temporaryPassword);
        toast({ title: 'Password reset', description: 'A temporary password has been generated.' });
      } else {
        const err = await res.json();
        toast({ title: 'Error', description: err.error || 'Failed to reset password.', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to reset password.', variant: 'destructive' });
    } finally {
      setResettingId(null);
    }
  };

  const openEdit = (user: UserRow) => {
    setEditData({
      full_name: user.full_name,
      email: user.email || '',
      form_level: user.form_level || '',
    });
    setEditingId(user.id);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas text-textPrimary p-6 flex items-center justify-center">
        <div className="flex items-center gap-2">
          <RefreshCw className="h-5 w-5 animate-spin" />
          <span className="text-sm font-medium text-textMuted">Loading users…</span>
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
            <h1 className="text-2xl font-bold text-textPrimary">User Management</h1>
            <p className="mt-1 text-sm text-textMuted">
              Create, edit, deactivate, and manage user accounts across the school.
            </p>
          </div>
          <Button onClick={() => setEditingId(null)}>Close</Button>
        </div>

        {/* Create User Card */}
        <Card className="bg-white border-borderSubtle">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-textPrimary mb-4 flex items-center gap-2">
              <Plus className="h-4 w-4 text-gisNavy" /> Create New User
            </h2>
            <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="col-span-full lg:col-span-2">
                <label className="block text-xs font-medium text-textMuted mb-1">Full Name</label>
                <Input
                  value={newUser.full_name}
                  onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })}
                  placeholder="e.g. Ms. Sarah Mokoena"
                  required
                />
              </div>
              <div className="col-span-full lg:col-span-2">
                <label className="block text-xs font-medium text-textMuted mb-1">Email</label>
                <Input
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  placeholder="e.g. sarah@gaboroneintl.bw"
                  type="email"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-textMuted mb-1">Role</label>
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value as any })}
                  className="w-full rounded border border-borderSubtle bg-white px-3 py-2 text-sm focus:border-gisNavy focus:outline-none"
                >
                  <option value="teacher">Teacher</option>
                  <option value="admin">Admin</option>
                  <option value="student">Student</option>
                  <option value="parent">Parent</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-textMuted mb-1">Student Code (students only)</label>
                <Input
                  value={newUser.student_code}
                  onChange={(e) => setNewUser({ ...newUser, student_code: e.target.value })}
                  placeholder="GIS-2026-0000"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-textMuted mb-1">Form Level</label>
                <Input
                  value={newUser.form_level}
                  onChange={(e) => setNewUser({ ...newUser, form_level: e.target.value })}
                  placeholder="e.g. Form 3"
                />
              </div>
              <div className="col-span-full flex items-end gap-2">
                <Button type="submit" disabled={creating} className="w-auto">
                  {creating ? 'Creating…' : 'Create User'}
                </Button>
                <Button type="button" variant="outline" onClick={() => setNewUser({ role: 'teacher', full_name: '', email: '', student_code: '', form_level: '' })}>Cancel</Button>
              </div>
            </form>
          </div>
        </Card>

        {/* Users Table */}
        <Card className="bg-white border-borderSubtle">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-borderSubtle bg-canvas">
                  <th className="px-4 py-3 text-xs font-semibold text-textMuted uppercase">User</th>
                  <th className="px-4 py-3 text-xs font-semibold text-textMuted uppercase">Role</th>
                  <th className="px-4 py-3 text-xs font-semibold text-textMuted uppercase">Email</th>
                  <th className="px-4 py-3 text-xs font-semibold text-textMuted uppercase">Form</th>
                  <th className="px-4 py-3 text-xs font-semibold text-textMuted uppercase">Status</th>
                  <th className="px-4 py-3 text-xs font-semibold text-textMuted uppercase">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b border-borderSubtle hover:bg-slate-50/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gisNavy/10 flex items-center justify-center text-gisNavy font-medium text-xs">
                          {user.full_name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-textPrimary">{user.full_name}</p>
                          {user.is_super_admin && (
                            <span className="text-[10px] font-bold text-gisGold uppercase tracking-wider">SUPER ADMIN</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-textPrimary">
                      <span className="flex items-center gap-1.5">
                        {ROLE_ICONS[user.role]}
                        {ROLE_LABELS[user.role]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-textMuted">
                      {user.email || <span className="italic text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-3 text-sm text-textMuted">
                      {user.form_level || <span className="italic text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={user.status === 'active' ? 'default' : 'destructive'} className="text-xs">
                        {user.status === 'active' ? 'Active' : 'Deactivated'}
                      </Badge>
                      {user.must_change_password && (
                        <span className="ml-2 inline-flex items-center rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          <Mail className="h-3 w-3 mr-1" /> Reset Password
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {!user.is_super_admin && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEdit(user)}
                            disabled={editingId !== null}
                          >
                            <Edit3 className="h-3 w-3" /> Edit
                          </Button>
                        )}
                        {!user.is_super_admin && user.status === 'active' && (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeactivate(user.id)}
                            disabled={deactivatingId === user.id}
                          >
                            {deactivatingId === user.id ? '…' : <Trash2 className="h-3 w-3" />}
                          </Button>
                        )}
                        {!user.is_super_admin && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleResetPassword(user.id)}
                            disabled={resettingId === user.id}
                          >
                            {resettingId === user.id ? '…' : <RefreshCw className="h-3 w-3" />}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-textMuted">
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Edit User Modal */}
        {editingId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setEditingId(null)} />
            <div className="bg-white rounded-lg border border-borderSubtle p-6 w-full max-w-md shadow-xl">
              <h2 className="text-lg font-semibold text-textPrimary mb-4">Edit User</h2>
              <form onSubmit={handleUpdate} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-textMuted mb-1">Full Name</label>
                  <Input
                    value={editData.full_name}
                    onChange={(e) => setEditData({ ...editData, full_name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-textMuted mb-1">Email</label>
                  <Input
                    value={editData.email}
                    onChange={(e) => setEditData({ ...editData, email: e.target.value })}
                    type="email"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-textMuted mb-1">Form Level</label>
                  <Input
                    value={editData.form_level}
                    onChange={(e) => setEditData({ ...editData, form_level: e.target.value })}
                    placeholder="e.g. Form 3"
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

        {/* Temporary Password Modal */}
        {tempPassword && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setTempPassword(null)} />
            <div className="bg-white rounded-lg border border-borderSubtle p-6 w-full max-w-md shadow-xl">
              <h2 className="text-lg font-semibold text-textPrimary mb-4">Temporary Password</h2>
              <p className="text-sm text-textMuted mb-4">
                Share this temporary password with the user. They will be required to create a new password on their next login.
              </p>
              <div className="mb-4">
                <label className="block text-xs font-medium text-textMuted mb-1">Temporary Password</label>
                <div className="flex gap-2">
                  <Input
                    value={tempPassword}
                    readOnly
                    className="font-mono text-sm bg-gisNavy/5"
                  />
                  <Button size="sm" onClick={() => {
                    navigator.clipboard.writeText(tempPassword);
                    toast({ title: 'Copied', description: 'Temporary password copied to clipboard.' });
                  }}>
                    Copy
                  </Button>
                </div>
              </div>
              <div className="flex justify-end">
                <Button onClick={() => setTempPassword(null)}>Close</Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PortalShell>
  );
}
