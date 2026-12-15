"use client";

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, Menu, X, Clock } from 'lucide-react';
import { GisCrest } from '@/components/gis-crest';
import { cn } from '@/lib/utils';

export interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: string;
}

export interface PortalShellProps {
  role: 'admin' | 'teacher' | 'student' | 'parent';
  userName?: string;
  userMeta?: string;
  navItems: NavItem[];
  children: React.ReactNode;
}

const ROLE_LABELS: Record<PortalShellProps['role'], string> = {
  admin: 'Admin Office',
  teacher: 'Teacher Portal',
  student: 'Student Portal',
  parent: 'Parent Portal',
};

const DEMO_ROLES: Array<{ role: PortalShellProps['role']; label: string }> = [
  { role: 'admin', label: 'Admin' },
  { role: 'teacher', label: 'Teacher' },
  { role: 'student', label: 'Student' },
  { role: 'parent', label: 'Parent' },
];

export function PortalShell({
  role,
  userName,
  userMeta,
  navItems,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [switchingRole, setSwitchingRole] = React.useState<string | null>(null);
  const [gaboroneTime, setGaboroneTime] = React.useState<string>('');

  React.useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Africa/Gaborone',
          weekday: 'short',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date());
        setGaboroneTime(formatted);
      } catch {
        setGaboroneTime('');
      }
    };
    updateClock();
    const id = setInterval(updateClock, 1000);
    return () => clearInterval(id);
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  };

  const handleDemoSwitch = async (targetRole: PortalShellProps['role']) => {
    if (targetRole === role) return;
    setSwitchingRole(targetRole);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'demo', role: targetRole }),
      });
      const data = await res.json();
      if (res.ok && data.redirect) {
        window.location.href = data.redirect;
      }
    } finally {
      setSwitchingRole(null);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-gisNavy text-white">
      <div>
        <div className="border-b border-gisNavyDark px-5 py-5">
          <GisCrest size="md" tone="light" subtitle={ROLE_LABELS[role]} />
        </div>

        <div className="border-b border-gisNavyDark px-5 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center rounded bg-gisGold px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-gisNavy">
              {role}
            </span>
            {userMeta && (
              <span className="font-mono text-[11px] text-slate-300">{userMeta}</span>
            )}
          </div>
          {userName && (
            <p className="mt-1.5 truncate text-sm font-semibold text-white">{userName}</p>
          )}
        </div>

        <nav className="space-y-1 p-3" aria-label="Portal navigation">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== `/${role}` && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href + item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-gisGold text-gisNavy font-semibold'
                    : 'text-slate-200 hover:bg-gisNavyDark hover:text-white'
                )}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                      isActive ? 'bg-gisNavy text-white' : 'bg-gisNavyDark text-gisGold'
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-gisNavyDark p-4">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-md border border-slate-600 bg-gisNavyDark px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-gisGold hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
        <p className="mt-3 text-center text-[10px] tracking-wide text-slate-400">
          From Legacy to Leadership • GIS
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-textPrimary">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 border-r border-gisNavyDark lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 shrink-0">{sidebarContent}</aside>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            className="relative z-10 m-3 flex h-9 w-9 items-center justify-center rounded-md bg-white text-gisNavy shadow"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar with Demo Role Switcher */}
        <header className="no-print sticky top-0 z-30 border-b border-borderSubtle bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-borderSubtle bg-white text-gisNavy hover:bg-slate-50 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="lg:hidden">
                <GisCrest size="sm" showText={true} subtitle={ROLE_LABELS[role]} />
              </div>
              {gaboroneTime && (
                <div className="hidden items-center gap-1.5 rounded-md border border-borderSubtle bg-canvas px-2.5 py-1 text-xs font-medium text-textMuted sm:inline-flex">
                  <Clock className="h-3.5 w-3.5 text-gisNavy" />
                  <span>Gaborone: {gaboroneTime} (CAT)</span>
                </div>
              )}
            </div>

            {/* 1-Click Demo Role Switcher */}
            <div className="flex items-center gap-1.5">
              <span className="hidden text-[11px] font-medium uppercase tracking-wider text-textMuted md:inline">
                Demo Switch:
              </span>
              <div className="inline-flex rounded-md border border-borderSubtle bg-canvas p-0.5">
                {DEMO_ROLES.map((item) => (
                  <button
                    key={item.role}
                    type="button"
                    disabled={switchingRole !== null}
                    onClick={() => handleDemoSwitch(item.role)}
                    className={cn(
                      'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                      role === item.role
                        ? 'bg-gisNavy text-white'
                        : 'text-textMuted hover:bg-white hover:text-textPrimary'
                    )}
                  >
                    {switchingRole === item.role ? '...' : item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
