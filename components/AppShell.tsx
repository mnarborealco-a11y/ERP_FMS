'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ReactNode, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { useCompanyBranding } from '@/lib/useCompanyBranding';
import { MODULES, useComplianceCatalog, useComplianceModules, useFilings } from '@/lib/compliance';
import { Icon, IconName } from './icons';
import { Avatar } from './ui';

interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  badge?: number;
}

const employeeNav: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { href: '/matters', label: 'My Matters', icon: 'briefcase' },
  { href: '/tasks', label: 'My Tasks', icon: 'tasks' },
  { href: '/court', label: 'Court Appearances', icon: 'gavel' },
  { href: '/my-score', label: 'My Score', icon: 'trophy' },
  { href: '/reports', label: 'AI Reports', icon: 'sparkles' }
];

// Clients only ever see filings where they're the client (RLS-scoped).
const clientNav: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { href: '/my-score', label: 'My Score', icon: 'trophy' }
];

const adminTopNav: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { href: '/admin/approvals', label: 'Approvals', icon: 'approvals' },
  { href: '/matters', label: 'Matters', icon: 'briefcase' },
  { href: '/tasks', label: 'Tasks', icon: 'tasks' },
  { href: '/admin/court-appearances', label: 'Court Appearances', icon: 'gavel' },
  { href: '/admin/scoreboard', label: 'Scoreboard', icon: 'trophy' },
  { href: '/reports', label: 'AI Reports', icon: 'sparkles' }
];

const adminPanelNav: NavItem[] = [
  { href: '/admin/compliance-settings', label: 'Compliance Settings', icon: 'settings' },
  { href: '/admin/holidays', label: 'Holidays', icon: 'calendar' },
  { href: '/admin/users', label: 'Users', icon: 'users' }
];

const superAdminNav: NavItem[] = [{ href: '/super-admin/companies', label: 'Companies', icon: 'building' }];

function SidebarHeader({ size = 36 }: { size?: number }) {
  const { data: branding } = useCompanyBranding();
  const name = branding?.name ?? 'Praxis';
  const logoUrl = branding?.logoUrl ?? '/praxis-logo.png';
  // Logos aren't guaranteed to be square (e.g. a wide banner) -- size by
  // height only so a banner isn't crushed into a square box.
  const isDefaultLogo = logoUrl === '/praxis-logo.png';
  const maxWidth = size * 5;

  return (
    <div className="flex items-center gap-2.5 px-4 py-4">
      <Image
        src={logoUrl}
        alt={name}
        width={maxWidth}
        height={size}
        className="rounded-md object-contain object-left"
        style={{ width: 'auto', height: size, maxWidth }}
        priority
        unoptimized={!isDefaultLogo}
      />
      {/* A custom company logo already carries the company's name. */}
      {isDefaultLogo && (
        <div>
          <div className="text-sm font-semibold text-white">{name}</div>
          <div className="text-xs text-slate-400">Ops</div>
        </div>
      )}
    </div>
  );
}

function NavLink({ item, active, onClick, accentColor, accentText }: { item: NavItem; active: boolean; onClick?: () => void; accentColor: string; accentText: string }) {
  return (
    <Link
      href={item.href}
      onClick={onClick}
      style={active ? { backgroundColor: accentColor, color: accentText } : undefined}
      className={`group flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 ${
        active ? 'shadow-sm shadow-black/20' : 'text-slate-300 hover:translate-x-0.5 hover:bg-white/[0.07] hover:text-white'
      }`}
    >
      <Icon name={item.icon} size={17} className={active ? '' : 'text-slate-400 transition-colors group-hover:text-white'} />
      <span className="flex-1 truncate">{item.label}</span>
      {!!item.badge && (
        <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${active ? 'bg-white/25' : 'bg-brand text-white'}`}>{item.badge}</span>
      )}
    </Link>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return <div className="mt-4 mb-1 px-3 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">{children}</div>;
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();
  const { data: branding } = useCompanyBranding();
  const { data: modules } = useComplianceModules();
  const { data: catalog } = useComplianceCatalog();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const isAdmin = user?.role === 'FOUNDER_ADMIN';
  const isClient = user?.role === 'CLIENT';
  const { data: filings } = useFilings();
  const pathname = usePathname();
  const accentColor = branding?.colorPrimary ?? '#547afd';
  const accentText = branding?.textOnPrimary ?? '#ffffff';

  const hidden = new Set<string>();
  if (!isSuperAdmin && branding && !branding.tasksEnabled) hidden.add('/tasks');
  if (!isSuperAdmin && branding && !branding.mattersEnabled) hidden.add('/matters');
  if (!isSuperAdmin && branding && !branding.courtAppearancesEnabled) {
    hidden.add('/court');
    hidden.add('/admin/court-appearances');
  }

  const pendingApprovals = (filings ?? []).filter(
    (f) => f.status === 'IN_PROGRESS' && catalog?.[f.workflow]?.steps.find((s) => s.key === f.current_step)?.actor === 'ADMIN'
  ).length;
  const base = (isSuperAdmin ? superAdminNav : isAdmin ? adminTopNav : isClient ? clientNav : employeeNav)
    .filter((item) => !hidden.has(item.href))
    .map((item) => (item.href === '/admin/approvals' ? { ...item, badge: pendingApprovals } : item));

  const complianceItems: NavItem[] =
    isSuperAdmin || isClient || !modules?.length
      ? []
      : [
          { href: '/compliance', label: 'Overview', icon: 'shield' },
          ...MODULES.filter((m) => modules.some((x) => x.workflow === m.workflow)).map((m) => ({
            href: `/compliance/${m.slug}`,
            label: catalog?.[m.workflow]?.name ?? m.workflow,
            icon: m.icon
          }))
        ];

  const isActive = (href: string) => pathname === href || (href !== '/compliance' && href !== '/dashboard' && pathname.startsWith(href + '/'));
  const render = (items: NavItem[]) =>
    items.map((item) => <NavLink key={item.href} item={item} active={isActive(item.href)} onClick={onNavigate} accentColor={accentColor} accentText={accentText} />);

  const [first, ...rest] = base;
  return (
    <nav className="flex flex-col gap-0.5 px-3 pb-4">
      {first && render([first])}
      {complianceItems.length > 0 && (
        <>
          <SectionLabel>Compliance</SectionLabel>
          {render(complianceItems)}
          <SectionLabel>Workspace</SectionLabel>
        </>
      )}
      {render(rest)}
      {isAdmin && (
        <>
          <SectionLabel>Admin</SectionLabel>
          {render(adminPanelNav)}
        </>
      )}
    </nav>
  );
}

function roleLabel(role: string | undefined): string {
  if (role === 'SUPER_ADMIN') return 'Super Admin';
  if (role === 'FOUNDER_ADMIN') return 'Admin';
  if (role === 'CLIENT') return 'Client';
  return 'Employee';
}

function UserCard() {
  const { user, logout } = useAuth();
  return (
    <div className="mt-auto border-t border-white/10 p-3">
      <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
        <Link href="/profile" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md hover:opacity-90">
          <Avatar name={user?.name || user?.email} size={30} />
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-white">{user?.name || user?.email}</div>
            <div className="text-[11px] text-slate-400">{roleLabel(user?.role)}</div>
          </div>
        </Link>
        <button onClick={() => logout()} aria-label="Log out" title="Log out" className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white">
          <Icon name="logout" size={16} />
        </button>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { data: branding } = useCompanyBranding();
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Close the mobile drawer automatically on navigation.
  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  return (
    <div className="flex min-h-screen bg-surface">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto bg-ink sm:flex">
        <SidebarHeader />
        <SidebarNav />
        <UserCard />
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 sm:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-slate-900/50 animate-fade-in" onClick={() => setMobileNavOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col overflow-y-auto bg-ink shadow-xl animate-slide-in-left">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <SidebarHeader size={32} />
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close menu"
                className="mr-3 rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <Icon name="x" size={18} />
              </button>
            </div>
            <SidebarNav onNavigate={() => setMobileNavOpen(false)} />
            <UserCard />
          </div>
        </div>
      )}

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200/70 bg-white/80 px-4 py-3 backdrop-blur-md sm:hidden">
          <button type="button" onClick={() => setMobileNavOpen(true)} aria-label="Open menu" className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100">
            <Icon name="menu" size={20} />
          </button>
          <span className="text-sm font-semibold text-ink">{branding?.name ?? 'Praxis'}</span>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
