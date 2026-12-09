"use client";

import * as React from 'react';
import { ShieldCheck, GraduationCap, Users, Mail, KeyRound, ArrowRight } from 'lucide-react';
import { GisCrest } from '@/components/gis-crest';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

type AuthTab = 'staff' | 'student' | 'parent';
type DemoRole = 'admin' | 'teacher' | 'student' | 'parent';

export default function AuthPage() {
  const [tab, setTab] = React.useState<AuthTab>('staff');
  const [staffRole, setStaffRole] = React.useState<'teacher' | 'admin'>('teacher');
  const [email, setEmail] = React.useState('johnson@gaboroneintl.bw');
  const [password, setPassword] = React.useState('gis-demo-2026');
  const [studentCode, setStudentCode] = React.useState('GIS-2026-0101');
  const [pin, setPin] = React.useState('4821');
  const [parentEmail, setParentEmail] = React.useState('parent@gaboroneintl.bw');

  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [magicSent, setMagicSent] = React.useState(false);

  const submitLogin = async (payload: Record<string, unknown>) => {
    setLoading(true);
    setError(null);
    setMagicSent(false);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to sign in');
        return;
      }
      window.location.href = data.redirect || '/';
    } catch {
      setError('Network error while signing in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === 'staff') {
      submitLogin({ mode: 'credentials', role: staffRole, email, password });
    } else if (tab === 'student') {
      submitLogin({ mode: 'credentials', role: 'student', studentCode, pin });
    } else {
      submitLogin({ mode: 'credentials', role: 'parent', email: parentEmail });
    }
  };

  const handleDemoQuickLogin = (role: DemoRole) => {
    submitLogin({ mode: 'demo', role });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10 sm:px-6">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-xl border border-borderSubtle bg-white shadow-sm lg:grid-cols-12">
        {/* Left Institutional Panel (Solid Navy, Gradient-Free) */}
        <div className="flex flex-col justify-between bg-gisNavy p-8 text-white lg:col-span-5 lg:p-10">
          <div>
            <GisCrest size="lg" tone="light" />
            <div className="mt-8 border-t border-gisNavyDark pt-6">
              <p className="text-xs font-bold uppercase tracking-widest text-gisGold">
                From Legacy to Leadership
              </p>
              <h1 className="mt-2 text-2xl font-bold leading-snug text-white">
                High School Attendance &amp; Notice Portal
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Real-time classroom check-ins, instant parent absence alerts, and official Form 1–4 notices for Gaborone International School.
              </p>
            </div>
          </div>

          <div className="mt-10 space-y-4 border-t border-gisNavyDark pt-6 text-xs text-slate-300">
            <div className="flex flex-wrap gap-2">
              {['Generosity', 'Integrity', 'Self-Discipline'].map((val) => (
                <span
                  key={val}
                  className="rounded border border-gisGold/40 bg-gisNavyDark px-2.5 py-1 font-medium text-gisGold"
                >
                  {val}
                </span>
              ))}
            </div>
            <p className="text-[11px] leading-relaxed text-slate-400">
              Plot No. 37224, Block 8, Off Western By-Pass, Gaborone, Botswana
            </p>
          </div>
        </div>

        {/* Right Sign-In Card */}
        <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-7">
          <div>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-textPrimary">Sign in to GIS Portal</h2>
              <p className="mt-1 text-sm text-textMuted">
                Choose your account type or use the 1-click pilot demo switcher below.
              </p>
            </div>

            {/* Role Auth Tabs */}
            <div className="mb-6 grid grid-cols-3 gap-2 rounded-lg border border-borderSubtle bg-canvas p-1">
              <button
                type="button"
                onClick={() => {
                  setTab('staff');
                  setError(null);
                }}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-colors sm:text-sm',
                  tab === 'staff'
                    ? 'bg-gisNavy text-white'
                    : 'text-textMuted hover:text-textPrimary'
                )}
              >
                <ShieldCheck className="h-4 w-4" />
                Staff
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('student');
                  setError(null);
                }}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-colors sm:text-sm',
                  tab === 'student'
                    ? 'bg-gisNavy text-white'
                    : 'text-textMuted hover:text-textPrimary'
                )}
              >
                <GraduationCap className="h-4 w-4" />
                Student
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('parent');
                  setError(null);
                }}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-colors sm:text-sm',
                  tab === 'parent'
                    ? 'bg-gisNavy text-white'
                    : 'text-textMuted hover:text-textPrimary'
                )}
              >
                <Users className="h-4 w-4" />
                Parent
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-md border border-red-200 bg-statusAbsentBg px-3.5 py-2.5 text-xs font-medium text-statusAbsent">
                {error}
              </div>
            )}

            {magicSent && (
              <div className="mb-4 rounded-md border border-green-200 bg-statusPresentBg px-3.5 py-2.5 text-xs font-medium text-statusPresent">
                Magic sign-in verified. Redirecting to Parent Portal...
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4">
              {tab === 'staff' && (
                <>
                  <div className="flex gap-2">
                    {(['teacher', 'admin'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          setStaffRole(r);
                          setEmail(
                            r === 'admin'
                              ? 'admin@gaboroneintl.bw'
                              : 'johnson@gaboroneintl.bw'
                          );
                        }}
                        className={cn(
                          'flex-1 rounded-md border py-2 text-xs font-semibold capitalize transition-colors',
                          staffRole === r
                            ? 'border-gisNavy bg-gisGoldLight text-gisNavy'
                            : 'border-borderSubtle bg-white text-textMuted hover:bg-slate-50'
                        )}
                      >
                        {r === 'admin' ? 'Admin Office' : 'Teacher'}
                      </button>
                    ))}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-textPrimary">
                      School Email
                    </label>
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@gaboroneintl.bw"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-textPrimary">
                      Password
                    </label>
                    <Input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                    />
                  </div>
                </>
              )}

              {tab === 'student' && (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-textPrimary">
                      Student Admission ID
                    </label>
                    <Input
                      type="text"
                      value={studentCode}
                      onChange={(e) => setStudentCode(e.target.value.toUpperCase())}
                      placeholder="GIS-2026-0101"
                      className="font-mono uppercase"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-textPrimary">
                      4-Digit PIN
                    </label>
                    <Input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="4821"
                      className="font-mono tracking-[0.4em]"
                      required
                    />
                    <p className="mt-1 text-[11px] text-textMuted">
                      Demo Student: <span className="font-mono font-semibold">GIS-2026-0101</span> / PIN{' '}
                      <span className="font-mono font-semibold">4821</span>
                    </p>
                  </div>
                </>
              )}

              {tab === 'parent' && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-textPrimary">
                    Parent / Guardian Email
                  </label>
                  <div className="relative">
                    <Input
                      type="email"
                      value={parentEmail}
                      onChange={(e) => setParentEmail(e.target.value)}
                      placeholder="parent@gaboroneintl.bw"
                      required
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-textMuted">
                    Passwordless email verification via Resend. Demo email:{' '}
                    <span className="font-mono font-semibold">parent@gaboroneintl.bw</span>
                  </p>
                </div>
              )}

              <Button type="submit" disabled={loading} className="w-full">
                {tab === 'parent' ? (
                  <>
                    <Mail className="h-4 w-4" />
                    {loading ? 'Verifying...' : 'Continue with Parent Magic Link'}
                  </>
                ) : tab === 'student' ? (
                  <>
                    <KeyRound className="h-4 w-4" />
                    {loading ? 'Signing in...' : 'Sign In with Student PIN'}
                  </>
                ) : (
                  <>
                    <span>{loading ? 'Signing in...' : 'Sign In to Portal'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </div>

          {/* 1-Click Pilot Demo Role Switcher */}
          <div className="mt-8 border-t border-borderSubtle pt-5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-textMuted">
                1-Click Demo Role Switcher
              </span>
              <span className="rounded bg-gisGoldLight px-2 py-0.5 text-[10px] font-semibold text-gisNavy">
                GIS Pilot Mode
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(['admin', 'teacher', 'student', 'parent'] as const).map((r) => (
                <Button
                  key={r}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={loading}
                  onClick={() => handleDemoQuickLogin(r)}
                  className="capitalize"
                >
                  {r}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
