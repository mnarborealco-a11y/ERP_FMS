'use client';

import { FormEvent, useMemo, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { callApi } from '@/lib/apiClient';
import { isApiError } from '@/lib/auth';
import { CompanyRow, seatTone, useCompanies, workWeek } from '@/lib/superAdmin';
import { Badge, Button, EmptyState, ErrorBanner, Field, Input, LoadingState, Modal, PageHeader, ProgressBar, StatCard, Switch, formatDate, useToast } from '@/components/ui';
import { Icon } from '@/components/icons';
import { CompanyMark } from '@/components/superAdmin';
import type { Company } from '@/types/api';

type Filter = 'ALL' | 'ACTIVE' | 'SUSPENDED';

export default function SuperAdminCompaniesPage() {
  const { data, isLoading, error } = useCompanies();
  const [showNew, setShowNew] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('ALL');

  const companies = useMemo(() => data ?? [], [data]);
  const totals = useMemo(
    () => ({
      active: companies.filter((c) => c.status === 'ACTIVE').length,
      seats: companies.reduce((s, c) => s + c.activeUserCount, 0),
      seatLimit: companies.reduce((s, c) => s + c.maxUsers, 0),
      clients: companies.reduce((s, c) => s + c.clientCount, 0),
      filings: companies.reduce((s, c) => s + c.openFilings, 0)
    }),
    [companies]
  );
  const q = query.trim().toLowerCase();
  const rows = companies.filter((c) => (filter === 'ALL' || c.status === filter) && (!q || c.name.toLowerCase().includes(q) || c.admins.some((a) => a.email.toLowerCase().includes(q))));

  return (
    <div>
      <PageHeader
        icon="building"
        eyebrow="Platform"
        title="Companies"
        subtitle="Every firm on Praxis. Each company's data is fully separated from every other company."
        actions={
          <Button icon="plus" onClick={() => setShowNew(true)}>
            New company
          </Button>
        }
      />

      {error && (
        <div className="mb-4">
          <ErrorBanner message={isApiError(error) ? error.message : 'Failed to load companies.'} />
        </div>
      )}

      {isLoading || !data ? (
        <LoadingState />
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Companies" value={companies.length} icon="building" hint={`${totals.active} active`} />
            <StatCard label="Staff seats in use" value={totals.seats} icon="users" tone="purple" hint={`of ${totals.seatLimit} across all companies`} />
            <StatCard label="Clients managed" value={totals.clients} icon="briefcase" tone="green" hint="Clients don't use seats" />
            <StatCard label="Open filings" value={totals.filings} icon="layers" tone="amber" hint="Across every company" />
          </div>

          {companies.length === 0 ? (
            <EmptyState
              icon="building"
              message="No companies yet. Create one, then add its first Founder/Admin."
              action={
                <Button icon="plus" onClick={() => setShowNew(true)}>
                  New company
                </Button>
              }
            />
          ) : (
            <>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg bg-slate-100 p-1">
                  {(['ALL', 'ACTIVE', 'SUSPENDED'] as Filter[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFilter(f)}
                      className={`rounded-md px-3 py-1 text-sm font-medium transition-all ${filter === f ? 'bg-white text-ink shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      {f === 'ALL' ? 'All' : f === 'ACTIVE' ? 'Active' : 'Suspended'}
                    </button>
                  ))}
                </div>
                <div className="relative ml-auto w-full sm:w-64">
                  <Icon name="search" size={15} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-slate-400" />
                  <Input placeholder="Search company or admin email…" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-8" />
                </div>
              </div>
              {rows.length === 0 ? (
                <EmptyState icon="search" message="No companies match." />
              ) : (
                <ul className="stagger grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {rows.map((c, i) => (
                    <CompanyCard key={c.id} c={c} index={i} />
                  ))}
                </ul>
              )}
            </>
          )}
        </>
      )}

      <NewCompanyModal open={showNew} onClose={() => setShowNew(false)} />
    </div>
  );
}

function CompanyCard({ c, index }: { c: CompanyRow; index: number }) {
  const tone = seatTone(c.activeUserCount, c.maxUsers);
  const suspended = c.status !== 'ACTIVE';
  return (
    <li style={{ ['--i' as string]: Math.min(index, 12) }}>
      <Link
        href={`/super-admin/companies/${c.id}`}
        className={`group flex h-full flex-col rounded-2xl border bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_32px_-14px_rgba(16,24,40,0.25)] ${
          suspended ? 'border-red-200/70 opacity-80' : 'border-slate-200/70 hover:border-slate-300'
        }`}
      >
        <div className="mb-4 flex items-start gap-3">
          <CompanyMark c={c} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-base font-semibold text-ink">{c.name}</div>
            <div className="text-xs text-slate-400">Since {formatDate(c.createdAt)}</div>
          </div>
          <Badge tone={suspended ? 'red' : 'green'} dot>
            {suspended ? 'Suspended' : 'Active'}
          </Badge>
        </div>

        <div className="mb-1 flex items-baseline justify-between text-xs">
          <span className="font-medium text-slate-600">Staff seats</span>
          <span className="tabular-nums text-slate-500">
            <span className="font-semibold text-ink">{c.activeUserCount}</span> / {c.maxUsers}
          </span>
        </div>
        <ProgressBar value={(c.activeUserCount / Math.max(1, c.maxUsers)) * 100} tone={tone} className="mb-4" />

        <div className="mb-4 grid grid-cols-3 gap-2 text-center">
          {[
            ['Employees', c.employeeCount],
            ['Clients', c.clientCount],
            ['Open filings', c.openFilings]
          ].map(([label, v]) => (
            <div key={label} className="rounded-lg bg-slate-50 px-2 py-2">
              <div className="text-base font-semibold text-ink tabular-nums">{v}</div>
              <div className="text-[10px] font-medium tracking-wide text-slate-400 uppercase">{label}</div>
            </div>
          ))}
        </div>

        <div className="mt-auto flex items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <Icon name="calendar" size={13} className="text-slate-400" />
          {workWeek(c)}
          <span className="text-slate-300">·</span>
          <Icon name="layers" size={13} className="text-slate-400" />
          {c.modules.length} module{c.modules.length === 1 ? '' : 's'}
          <span className="text-slate-300">·</span>
          <Icon name="shield" size={13} className="text-slate-400" />
          {c.admins.length} admin{c.admins.length === 1 ? '' : 's'}
          <Icon name="chevron-right" size={15} className="ml-auto text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-500" />
        </div>
      </Link>
    </li>
  );
}

function NewCompanyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [name, setName] = useState('');
  const [maxUsers, setMaxUsers] = useState('10');
  const [worksSaturday, setWorksSaturday] = useState(true);
  const [worksSunday, setWorksSunday] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: () =>
      callApi<{ company: Company }>('super_admin_create_company', {
        p_name: name.trim(),
        p_works_saturday: worksSaturday,
        p_works_sunday: worksSunday,
        p_max_users: Number(maxUsers)
      }),
    onSuccess: () => {
      toast(`${name.trim()} created. Add its first admin from the company page.`);
      setError(null);
      setName('');
      setMaxUsers('10');
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'companies'] });
      onClose();
    },
    onError: (err) => setError(isApiError(err) ? err.message : 'Something went wrong.')
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    create.mutate();
  }

  return (
    <Modal open={open} onClose={onClose} title="New company">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Company name">
          <Input required autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. mn&co" />
        </Field>
        <Field label="Staff seat limit" hint="Admins and employees count; clients never do.">
          <Input type="number" min={1} required value={maxUsers} onChange={(e) => setMaxUsers(e.target.value)} className="max-w-[140px]" />
        </Field>
        <div>
          <div className="mb-1.5 text-sm font-medium text-slate-700">Working days</div>
          <div className="flex flex-col gap-2 rounded-lg border border-slate-200 p-3">
            <label className="flex items-center justify-between text-sm text-slate-700">
              Works Saturdays
              <Switch checked={worksSaturday} onChange={setWorksSaturday} label="Works Saturdays" />
            </label>
            <label className="flex items-center justify-between text-sm text-slate-700">
              Works Sundays
              <Switch checked={worksSunday} onChange={setWorksSunday} label="Works Sundays" />
            </label>
          </div>
          <div className="mt-1 text-xs text-slate-400">Deadlines and late days skip non-working days. Currently: {workWeek({ worksSaturday, worksSunday })}.</div>
        </div>
        {error && <ErrorBanner message={error} />}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" icon="plus" loading={create.isPending}>
            Create company
          </Button>
        </div>
      </form>
    </Modal>
  );
}

