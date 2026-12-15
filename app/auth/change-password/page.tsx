"use client";

import * as React from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Lock, Mail, ArrowRight } from 'lucide-react';
import { GisCrest } from '@/components/gis-crest';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface ChangePasswordFormData {
  temporaryPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export default function ChangePasswordPage() {
  const router = useRouter();
  const pathname = usePathname();
  const [form, setForm] = React.useState<ChangePasswordFormData>({
    temporaryPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);

  const isForced = pathname.includes('must-change');

  const validatePassword = (password: string): string[] => {
    const errors: string[] = [];
    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long.');
    }
    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter.');
    }
    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter.');
    }
    if (!/[0-9]/.test(password)) {
      errors.push('Password must contain at least one digit.');
    }
    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (form.newPassword !== form.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    const policyErrors = validatePassword(form.newPassword);
    if (policyErrors.length > 0) {
      setError(policyErrors.join(' '));
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          temporaryPassword: form.temporaryPassword,
          newPassword: form.newPassword,
        }),
      });

      if (res.ok) {
        setSuccess(true);
        setTimeout(() => {
          router.push('/');
        }, 1500);
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to change password.');
      }
    } catch {
      setError('Network error while changing password.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="max-w-md w-full bg-white rounded-xl border border-borderSubtle p-8 shadow-sm">
          <div className="flex items-center justify-center mb-6">
            <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center text-green-600">
              <Lock className="h-6 w-6" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-textPrimary text-center mb-2">Password Changed</h2>
          <p className="text-sm text-textMuted text-center mb-6">
            Your password has been successfully updated. Redirecting you to the dashboard…
          </p>
          <Button onClick={() => router.push('/')}>Go to Dashboard</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10 sm:px-6">
      <div className="grid w-full max-w-md overflow-hidden rounded-xl border border-borderSubtle bg-white shadow-sm">
        <div className="bg-gisNavy p-6 text-white">
          <GisCrest size="md" tone="light" />
          <div className="mt-4">
            <p className="text-xs font-bold uppercase tracking-widest text-gisGold">
              Secure Your Account
            </p>
            <h1 className="mt-1 text-xl font-bold leading-snug text-white">
              {isForced ? 'Create a New Password' : 'Change Password'}
            </h1>
          </div>
        </div>
        <div className="p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-textMuted mb-1 flex items-center gap-2">
                <Mail className="h-3 w-3" /> Temporary Password
              </label>
              <Input
                value={form.temporaryPassword}
                onChange={(e) =>
                  setForm({ ...form, temporaryPassword: e.target.value })
                }
                type="password"
                placeholder="Enter your temporary password"
                required
                disabled={loading}
              />
              {isForced && (
                <p className="mt-1 text-xs text-amber-600">
                  You must create a new password before you can access the portal.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-textMuted mb-1 flex items-center gap-2">
                <Lock className="h-3 w-3" /> New Password
              </label>
              <Input
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                type="password"
                placeholder="At least 8 characters, with uppercase, lowercase, and a number"
                required
                disabled={loading}
              />
              <p className="mt-1 text-xs text-textMuted">
                8+ characters • uppercase • lowercase • number
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-textMuted mb-1 flex items-center gap-2">
                <Lock className="h-3 w-3" /> Confirm New Password
              </label>
              <Input
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm({ ...form, confirmPassword: e.target.value })
                }
                type="password"
                placeholder="Confirm your new password"
                required
                disabled={loading}
              />
            </div>

            {error && (
              <div className="rounded-md bg-statusAbsent/10 border border-statusAbsent/20 p-3 text-sm text-statusAbsent">
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="w-full"
            >
              {loading ? 'Saving…' : isForced ? 'Create Password' : 'Change Password'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
