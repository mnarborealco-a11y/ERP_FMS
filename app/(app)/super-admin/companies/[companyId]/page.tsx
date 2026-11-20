'use client';

import Link from 'next/link';
import { FormEvent, ReactNode, use, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { callApi } from '@/lib/apiClient';
import { supabase } from '@/lib/supabaseClient';
import { isApiError } from '@/lib/auth';
import { contrastTextColor } from '@/lib/contrastColor';
import { MODULES, useComplianceCatalog } from '@/lib/compliance';
import { CompanyRow, seatTone, useCompanies, workWeek } from '@/lib/superAdmin';
import { CompanyMark } from '@/components/superAdmin';
import { Avatar, Badge, Button, ErrorBanner, Field, Input, LoadingState, Modal, ProgressBar, Switch, useToast } from '@/components/ui';
import { Icon } from '@/components/icons';
import type { ComplianceWorkflow } from '@/types/api';

const errText = (err: unknown) => (isApiError(err) ? err.message : err instanceof Error ? err.message : 'Something went wrong.');

export default function CompanyDetailPage({ params }: { params: Promise<{ companyId: string }> }) {
  const { companyId } = use(params);
  const { data: companies, isLoading } = useCompanies();
  const company = companies?.find((c) => c.id === companyId);

  if (isLoading) return <LoadingState />;
  if (!company) return <ErrorBanner message="Company not found." />;
  return <CompanyView company={company} />;
}

function CompanyView({ company }: { company: CompanyRow }) {
  const [confirmSuspend, setConfirmSuspend] = useState(false);
  const suspended = company.status !== 'ACTIVE';
  const tone = seatTone(company.activeUserCount, company.maxUsers);

  return (
    <div>
      <div className="mb-3">
        <Link href="/super-admin/companies" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-ink">
          <Icon name="chevron-right" size={13} className="rotate-180" /> All companies
        </Link>
      </div>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <CompanyMark c={company} size={52} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-2xl font-semibold tracking-tight text-ink">{company.name}</h1>
            <Badge tone={suspended ? 'red' : 'green'} dot>
              {suspended ? 'Suspended' : 'Active'}
            </Badge>
          </div>
          <div className="text-sm text-slate-500">
            {workWeek(company)} · {company.modules.length} compliance module{company.modules.length === 1 ? '' : 's'} · since{' '}
            {new Date(company.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
          </div>
        </div>
        <Button variant={suspended ? 'secondary' : 'danger'} icon={suspended ? 'refresh' : 'alert'} onClick={() => setConfirmSuspend(true)}>
          {suspended ? 'Reactivate' : 'Suspend'}
        </Button>
      </div>

      {suspended && (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          <Icon name="alert" size={16} /> This company is suspended: its users can&apos;t sign in and nothing is auto-created for it.
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-semibold tracking-tight text-ink tabular-nums">
              {company.activeUserCount}
              <span className="text-base font-normal text-slate-400"> / {company.maxUsers}</span>
            </span>
            <Icon name="users" size={18} className="text-slate-400" />
          </div>
          <div className="mt-0.5 mb-2 text-xs font-medium text-slate-500">Staff seats used</div>
          <ProgressBar value={(company.activeUserCount / Math.max(1, company.maxUsers)) * 100} tone={tone} />
        </div>
        <MiniStat label="Employees" value={company.employeeCount} icon="user" />
        <MiniStat label="Clients (don't use seats)" value={company.clientCount} icon="briefcase" />
        <MiniStat label="Open filings" value={company.openFilings} icon="layers" />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <SettingsForm key={company.id} company={company} />
        <div className="flex flex-col gap-5">
          <AdminsCard company={company} />
          <ComplianceModulesCard companyId={company.id} />
        </div>
      </div>

      <SuspendModal open={confirmSuspend} onClose={() => setConfirmSuspend(false)} company={company} />
    </div>
  );
}

function MiniStat({ label, value, icon }: { label: string; value: number; icon: 'user' | 'briefcase' | 'layers' }) {
  return (
    <div className="rounded-xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="flex items-baseline justify-between">
        <span className="text-2xl font-semibold tracking-tight text-ink tabular-nums">{value}</span>
        <Icon name={icon} size={18} className="text-slate-400" />
      </div>
      <div className="mt-0.5 text-xs font-medium text-slate-500">{label}</div>
    </div>
  );
}

function Panel({ title, subtitle, icon, children, action }: { title: string; subtitle?: string; icon: 'settings' | 'shield' | 'layers' | 'sparkles' | 'building'; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <header className="flex items-start gap-3 border-b border-slate-100 px-5 py-4">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <Icon name={icon} size={16} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-ink">{title}</h2>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
        {action}
      </header>
      <div className="px-5 py-4">{children}</div>
    </section>
  );
}

function ToggleRow({ title, hint, checked, onChange }: { title: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2.5">
      <span>
        <span className="block text-sm font-medium text-slate-800">{title}</span>
        <span className="block text-xs text-slate-500">{hint}</span>
      </span>
      <Switch checked={checked} onChange={onChange} label={title} />
    </label>
  );
}

function SettingsForm({ company }: { company: CompanyRow }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const initial = {
    name: company.name,
    maxUsers: String(company.maxUsers),
    worksSaturday: company.worksSaturday,
    worksSunday: company.worksSunday,
    logoUrl: company.logoUrl ?? '',
    colorPrimary: company.colorPrimary ?? '#547afd',
    colorSecondary: company.colorSecondary ?? '#3d5fe0',
    tasksEnabled: company.tasksEnabled,
    mattersEnabled: company.mattersEnabled,
    courtAppearancesEnabled: company.courtAppearancesEnabled
  };
  const [f, setF] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof typeof initial>(k: K, v: (typeof initial)[K]) => setF((x) => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(f) !== JSON.stringify(saved);
  const seatsTooLow = Number(f.maxUsers) < company.activeUserCount;

  const save = useMutation({
    mutationFn: () =>
      callApi('super_admin_update_company', {
        p_company_id: company.id,
        p_name: f.name.trim(),
        p_works_saturday: f.worksSaturday,
        p_works_sunday: f.worksSunday,
        p_max_users: Number(f.maxUsers),
        p_logo_url: f.logoUrl.trim() || null,
        p_color_primary: f.colorPrimary || null,
        p_color_secondary: f.colorSecondary || null,
        p_tasks_enabled: f.tasksEnabled,
        p_matters_enabled: f.mattersEnabled,
        p_court_appearances_enabled: f.courtAppearancesEnabled
      }),
    onSuccess: () => {
      setError(null);
      setSaved(f);
      toast('Company settings saved');
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'companies'] });
      queryClient.invalidateQueries({ queryKey: ['company', 'branding'] });
    },
    onError: (err) => setError(errText(err))
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    save.mutate();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <Panel icon="settings" title="General" subtitle="Name, seats and the working week used for every deadline.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
          <Field label="Company name">
            <Input required value={f.name} onChange={(e) => set('name', e.target.value)} />
          </Field>
          <Field label="Staff seat limit">
            <Input type="number" min={1} required value={f.maxUsers} onChange={(e) => set('maxUsers', e.target.value)} />
          </Field>
        </div>
        {seatsTooLow && (
          <p className="mt-2 text-xs text-amber-700">
            {company.activeUserCount} staff are active, above this limit. Nobody is removed, but no new staff can be added until it&apos;s raised.
          </p>
        )}
        <div className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200 px-3">
          <ToggleRow title="Works Saturdays" hint="Saturdays count as working days for deadlines and late days." checked={f.worksSaturday} onChange={(v) => set('worksSaturday', v)} />
          <ToggleRow title="Works Sundays" hint="Sundays count as working days." checked={f.worksSunday} onChange={(v) => set('worksSunday', v)} />
        </div>
        <p className="mt-2 text-xs text-slate-400">Working week: {workWeek(f)}. Company holidays are managed by its admin.</p>
      </Panel>

      <Panel icon="layers" title="Features" subtitle="Older modules from before the compliance workflows. Hidden from the company when off.">
        <div className="divide-y divide-slate-100">
          <ToggleRow title="Matters" hint="Litigation / non-litigation matter workflow." checked={f.mattersEnabled} onChange={(v) => set('mattersEnabled', v)} />
          <ToggleRow title="Court appearances" hint="Dated log of court visits per matter." checked={f.courtAppearancesEnabled} onChange={(v) => set('courtAppearancesEnabled', v)} />
          <ToggleRow title="Independent tasks" hint="Ad-hoc tasks with due dates and push requests." checked={f.tasksEnabled} onChange={(v) => set('tasksEnabled', v)} />
        </div>
      </Panel>

      <Panel icon="sparkles" title="Branding" subtitle="Shown in this company's sidebar and accents.">
        <Field label="Logo URL" hint="A wide logo works best; it's shown at the top of the sidebar.">
          <Input value={f.logoUrl} onChange={(e) => set('logoUrl', e.target.value)} placeholder="https://…" />
        </Field>
        <div className="mt-4 grid grid-cols-2 gap-4">
          {(['colorPrimary', 'colorSecondary'] as const).map((k) => (
            <Field key={k} label={k === 'colorPrimary' ? 'Primary colour' : 'Secondary colour'}>
              <div className="flex items-center gap-2">
                <input type="color" value={f[k]} onChange={(e) => set(k, e.target.value)} className="h-9 w-11 shrink-0 cursor-pointer rounded-md border border-slate-200 bg-white p-0.5" />
                <Input value={f[k]} onChange={(e) => set(k, e.target.value)} className="font-mono text-xs" />
              </div>
            </Field>
          ))}
        </div>
        <div className="mt-4">
          <div className="mb-1.5 text-xs font-medium text-slate-500">Preview</div>
          <div className="flex overflow-hidden rounded-xl border border-slate-200">
            <div className="flex w-52 shrink-0 flex-col gap-1 bg-ink p-3">
              <div className="mb-2 h-8">
                {f.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- arbitrary tenant logo URLs
                  <img src={f.logoUrl} alt="" className="h-8 max-w-full rounded object-contain object-left" />
                ) : (
                  <span className="text-sm font-semibold text-white">{f.name || 'Company'}</span>
                )}
              </div>
              <div className="rounded-md px-2.5 py-1.5 text-xs font-medium" style={{ backgroundColor: f.colorPrimary, color: contrastTextColor(f.colorPrimary) }}>
                Dashboard
              </div>
              <div className="rounded-md px-2.5 py-1.5 text-xs text-slate-300">Compliance</div>
              <div className="rounded-md px-2.5 py-1.5 text-xs text-slate-300">Scoreboard</div>
            </div>
            <div className="flex flex-1 flex-col justify-center gap-2 bg-slate-50 p-4">
              <span className="w-fit rounded-md px-3 py-1.5 text-xs font-medium" style={{ backgroundColor: f.colorPrimary, color: contrastTextColor(f.colorPrimary) }}>
                Primary button
              </span>
              <span className="w-fit rounded-md px-3 py-1.5 text-xs font-medium" style={{ backgroundColor: f.colorSecondary, color: contrastTextColor(f.colorSecondary) }}>
                Secondary accent
              </span>
            </div>
          </div>
        </div>
      </Panel>

      {error && <ErrorBanner message={error} />}
      <div
        className={`sticky bottom-4 z-10 flex items-center gap-3 rounded-xl border px-4 py-3 shadow-lg transition-all ${
          dirty ? 'border-brand/30 bg-white shadow-brand/10' : 'pointer-events-none translate-y-2 border-transparent bg-transparent opacity-0 shadow-none'
        }`}
        aria-hidden={!dirty}
      >
        <span className="h-2 w-2 rounded-full bg-amber-400" />
        <span className="text-sm text-slate-600">Unsaved changes</span>
        <Button type="button" variant="ghost" className="ml-auto" onClick={() => setF(saved)}>
          Discard
        </Button>
        <Button type="submit" icon="check" loading={save.isPending}>
          Save changes
        </Button>
      </div>
    </form>
  );
}

function AdminsCard({ company }: { company: CompanyRow }) {
  const [adding, setAdding] = useState(false);
  return (
    <Panel
      icon="shield"
      title="Founder / Admins"
      subtitle="They manage their own team, clients and settings."
      action={
        <Button variant="secondary" icon="plus" onClick={() => setAdding(true)}>
          Add
        </Button>
      }
    >
      {company.admins.length === 0 ? (
        <div className="rounded-lg border border-dashed border-amber-300 bg-amber-50/60 px-4 py-3 text-sm text-amber-800">
          No admin yet. Add the company&apos;s first Founder/Admin so they can sign in and set things up.
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {company.admins.map((a) => (
            <li key={a.id} className="flex items-center gap-3 rounded-lg border border-slate-100 px-3 py-2">
              <Avatar name={a.name} size={30} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-ink">{a.name}</div>
                <div className="truncate text-xs text-slate-500">{a.email}</div>
              </div>
              {a.status !== 'ACTIVE' && <Badge tone="slate">Deactivated</Badge>}
            </li>
          ))}
        </ul>
      )}
      <AddAdminModal open={adding} onClose={() => setAdding(false)} companyId={company.id} companyName={company.name} />
    </Panel>
  );
}

function AddAdminModal({ open, onClose, companyId, companyName }: { open: boolean; onClose: () => void; companyId: string; companyName: string }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('create-user', {
        body: { name, email, role: 'FOUNDER_ADMIN', initialPassword: password, companyId }
      });
      if (error) {
        const ctx = (error as { context?: Response }).context;
        const body = ctx && typeof ctx.json === 'function' ? await ctx.json().catch(() => null) : null;
        throw new Error(body?.error?.message ?? error.message);
      }
      if (data && data.ok === false) throw new Error(data.error?.message ?? 'Failed to create admin.');
      return data;
    },
    onSuccess: () => {
      toast(`Admin added for ${companyName}`);
      setError(null);
      setName('');
      setEmail('');
      setPassword('');
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'companies'] });
      onClose();
    },
    onError: (err) => setError(errText(err))
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    create.mutate();
  }

  return (
    <Modal open={open} onClose={onClose} title={`Add a Founder/Admin to ${companyName}`}>
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <Field label="Name">
          <Input required autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Email" hint="This is their login.">
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Initial password" hint="At least 8 characters. Share it privately; they should change it after signing in.">
          <Input type="text" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error && <ErrorBanner message={error} />}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" icon="plus" loading={create.isPending}>
            Add admin
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function SuspendModal({ open, onClose, company }: { open: boolean; onClose: () => void; company: CompanyRow }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const suspended = company.status !== 'ACTIVE';
  const [error, setError] = useState<string | null>(null);
  const toggle = useMutation({
    mutationFn: () => callApi('super_admin_update_company', { p_company_id: company.id, p_status: suspended ? 'ACTIVE' : 'SUSPENDED' }),
    onSuccess: () => {
      toast(suspended ? `${company.name} reactivated` : `${company.name} suspended`);
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'companies'] });
      onClose();
    },
    onError: (err) => setError(errText(err))
  });
  return (
    <Modal open={open} onClose={onClose} title={suspended ? `Reactivate ${company.name}?` : `Suspend ${company.name}?`}>
      <p className="mb-4 text-sm text-slate-600">
        {suspended
          ? 'Its users can sign in again and daily filing creation resumes.'
          : `All ${company.activeUserCount} staff will be blocked from signing in and no new filings are created. Nothing is deleted; you can reactivate any time.`}
      </p>
      {error && (
        <div className="mb-3">
          <ErrorBanner message={error} />
        </div>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant={suspended ? 'primary' : 'danger'} loading={toggle.isPending} onClick={() => toggle.mutate()}>
          {suspended ? 'Reactivate' : 'Suspend company'}
        </Button>
      </div>
    </Modal>
  );
}

function ComplianceModulesCard({ companyId }: { companyId: string }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { data: catalog } = useComplianceCatalog();
  const { data: enabled } = useQuery({
    queryKey: ['super-admin', 'compliance-modules', companyId],
    queryFn: () => callApi<ComplianceWorkflow[]>('super_admin_get_compliance_modules', { p_company_id: companyId })
  });
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: (next: ComplianceWorkflow[]) => callApi<ComplianceWorkflow[]>('super_admin_set_compliance_modules', { p_company_id: companyId, p_workflows: next }),
    onSuccess: (data) => {
      setError(null);
      queryClient.setQueryData(['super-admin', 'compliance-modules', companyId], data);
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'companies'] });
      toast('Modules updated');
    },
    onError: (err) => setError(errText(err))
  });

  const toggle = (w: ComplianceWorkflow) => {
    const cur = enabled ?? [];
    save.mutate(cur.includes(w) ? cur.filter((x) => x !== w) : [...cur, w]);
  };

  return (
    <Panel icon="layers" title="Compliance modules" subtitle="The filings this company runs. Its admin then sets up each client.">
      {error && (
        <div className="mb-3">
          <ErrorBanner message={error} />
        </div>
      )}
      {!enabled || !catalog ? (
        <LoadingState inline />
      ) : (
        <ul className="flex flex-col gap-1.5">
          {MODULES.map((m) => {
            const on = enabled.includes(m.workflow);
            return (
              <li key={m.workflow} className={`flex items-center gap-3 rounded-lg px-2 py-2 transition-colors ${on ? 'bg-white' : 'opacity-70'}`}>
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${m.accent} text-white ${on ? '' : 'grayscale'}`}>
                  <Icon name={m.icon} size={15} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-ink">{catalog[m.workflow]?.name}</div>
                  <div className="truncate text-xs text-slate-500">{catalog[m.workflow]?.cadence}</div>
                </div>
                <Switch checked={on} onChange={() => !save.isPending && toggle(m.workflow)} label={catalog[m.workflow]?.name} />
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
