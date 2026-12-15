"use client";

import * as React from 'react';
import { Lock, CheckCircle2, Circle } from 'lucide-react';
import { validatePasswordPolicy } from '@/lib/password-policy';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';

export default function ResetPasswordPage() {
  const { toast } = useToast();
  const [newPin, setNewPin] = React.useState('');
  const [confirmPin, setConfirmPin] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  const checks = [
    { label: 'At least 10 characters long', met: newPin.length >= 10 },
    { label: 'At least one uppercase letter (A-Z)', met: /[A-Z]/.test(newPin) },
    { label: 'At least one lowercase letter (a-z)', met: /[a-z]/.test(newPin) },
    { label: 'At least one number (0-9)', met: /[0-9]/.test(newPin) },
    { label: 'At least one special character (!@#$%^&*...)', met: /[^A-Za-z0-9]/.test(newPin) },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const policy = validatePasswordPolicy(newPin.trim());
    if (!policy.valid) {
      toast({
        title: 'Password policy not met',
        description: policy.errors.join(', '),
        variant: 'destructive',
      });
      return;
    }
    if (newPin !== confirmPin) {
      toast({
        title: 'Mismatch',
        description: 'Passwords do not match.',
        variant: 'destructive',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPin }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: 'Reset failed', description: data.error, variant: 'destructive' });
        return;
      }
      toast({
        title: 'Password updated',
        description: 'Redirecting to your portal...',
        variant: 'success',
      });
      const role = data.role || 'student';
      if (role === 'admin') window.location.href = '/admin';
      else if (role === 'teacher') window.location.href = '/teacher';
      else if (role === 'parent') window.location.href = '/parent';
      else window.location.href = '/student';
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
      <Card className="w-full max-w-md border-borderSubtle bg-white p-6 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-gisNavy">
          <Lock className="h-5 w-5" />
          <h1 className="text-xl font-bold text-textPrimary">Set Your Account Password</h1>
        </div>
        <p className="mb-4 text-sm text-textMuted">
          Your account requires a strong password (valid for 4 months) before you can continue.
        </p>

        <div className="mb-4 space-y-1.5 rounded-md border border-borderSubtle bg-canvas p-3 text-xs">
          {checks.map((c) => (
            <div key={c.label} className="flex items-center gap-2">
              {c.met ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-statusPresent" />
              ) : (
                <Circle className="h-3.5 w-3.5 text-textMuted" />
              )}
              <span className={c.met ? 'font-medium text-textPrimary' : 'text-textMuted'}>
                {c.label}
              </span>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-textPrimary">
              New Password
            </label>
            <Input
              type="password"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              placeholder="Enter strong password"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-textPrimary">
              Confirm Password
            </label>
            <Input
              type="password"
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value)}
              placeholder="Re-enter password"
              required
            />
          </div>
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Updating...' : 'Save Password & Continue'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
