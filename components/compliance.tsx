'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { callApi } from '@/lib/apiClient';
import { isApiError } from '@/lib/auth';
import { useClients } from '@/lib/useClients';
import { useEmployees } from '@/lib/useEmployees';
import { FilingAssessment, Insight, STATE_META, filingHref, relativeDays, variantChip } from '@/lib/compliance';
import { Avatar, Badge, Button, ErrorBanner, Field, Input, Modal, ProgressBar, Select, useToast } from './ui';
import { Icon } from './icons';
import type { CatalogWorkflow, ComplianceFilingOverview, ComplianceWorkflow } from '@/types/api';

export function StateBadge({ a }: { a: FilingAssessment }) {
  const m = STATE_META[a.state];
  return (
    <Badge tone={m.tone} icon={m.icon}>
      {m.label}
    </Badge>
  );
}

const insightTones = {
  red: 'border-red-200/80 bg-red-50/60 text-red-800 [&_svg]:text-red-500',
  amber: 'border-amber-200/80 bg-amber-50/60 text-amber-900 [&_svg]:text-amber-500',
  purple: 'border-violet-200/80 bg-violet-50/60 text-violet-900 [&_svg]:text-violet-500',
  green: 'border-emerald-200/80 bg-emerald-50/60 text-emerald-900 [&_svg]:text-emerald-500',
  blue: 'border-brand/20 bg-brand-light/60 text-brand-dark [&_svg]:text-brand'
};

export function InsightsPanel({ insights }: { insights: Insight[] }) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-gradient-to-br from-brand/20 to-violet-400/10 blur-2xl"
      />
      <div className="relative mb-3 flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand to-violet-500 text-white shadow-sm shadow-brand/30">
          <Icon name="sparkles" size={15} />
        </div>
        <h2 className="text-sm font-semibold text-slate-900">Smart insights</h2>
        <span className="text-[11px] text-slate-400">Live, from your deadlines, client delays and workload</span>
      </div>
      <ul className="stagger relative flex flex-col gap-2">
        {insights.map((ins, i) => {
          const body = (
            <>
              <Icon name={ins.icon} size={16} className="mt-0.5 shrink-0" />
              <span className="flex-1">{ins.text}</span>
              {ins.href && <Icon name="arrow-right" size={14} className="mt-0.5 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5" />}
            </>
          );
          const cls = `group flex items-start gap-2.5 rounded-lg border px-3 py-2 text-sm ${insightTones[ins.tone]}`;
          return (
            <li key={i} style={{ ['--i' as string]: i }}>
              {ins.href ? (
                <Link href={ins.href} className={`${cls} transition-colors hover:brightness-[0.98]`}>
                  {body}
                </Link>
              ) : (
                <div className={cls}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function FilingRow({
  f,
  a,
  index,
  showWorkflow,
  workflowName
}: {
  f: ComplianceFilingOverview;
  a: FilingAssessment;
  index: number;
  showWorkflow?: boolean;
  workflowName?: string;
}) {
  const chip = variantChip(a.steps, f.variant);
  const tone =
    a.state === 'OVERDUE' || a.state === 'DONE_LATE'
      ? 'red'
      : a.state === 'AT_RISK' || a.state === 'WAITING_CLIENT'
        ? 'amber'
        : a.progress === 100
          ? 'green'
          : 'brand';
  return (
    <li style={{ ['--i' as string]: index }}>
      <Link
        href={filingHref(f.id)}
        className="group grid grid-cols-1 items-center gap-3 rounded-xl border border-slate-200/70 bg-white px-4 py-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_8px_24px_-12px_rgba(16,24,40,0.25)] sm:grid-cols-[minmax(0,2.2fr)_minmax(0,2fr)_minmax(8.5rem,1.2fr)_auto]"
      >
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={f.client_name} size={34} />
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-ink">{f.client_name}</div>
            <div className="flex items-center gap-1.5 truncate text-xs text-slate-500">
              <span className="truncate">
                {showWorkflow && workflowName ? `${workflowName} · ` : ''}
                {f.period_label}
              </span>
              {chip && <span className="shrink-0 rounded bg-slate-100 px-1.5 py-px text-[10px] font-medium text-slate-600">{chip}</span>}
            </div>
          </div>
        </div>
        <div className="min-w-0">
          <div className="mb-1 flex items-center justify-between gap-2 text-xs">
            <span className="truncate text-slate-600">
              {a.currentStep ? a.currentStep.label : a.state === 'CANCELLED' ? 'Cancelled' : 'All steps complete'}
            </span>
            <span className="shrink-0 text-slate-400 tabular-nums">
              {Math.min(a.stepIndex + (a.progress === 100 ? 0 : 1), a.steps.length)}/{a.steps.length}
            </span>
          </div>
          <ProgressBar value={a.progress} tone={tone} />
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Icon name="calendar" size={14} className="text-slate-400" />
          <div className="whitespace-nowrap">
            <div className={a.state === 'OVERDUE' ? 'font-medium text-red-600' : 'text-slate-700'}>
              {f.status === 'IN_PROGRESS' ? relativeDays(a.daysLeft) : a.detail}
            </div>
            {a.deadline && f.status === 'IN_PROGRESS' && (
              <div className="text-[11px] text-slate-400">
                {a.deadlineLabel} ·{' '}
                {new Date(a.deadline).toLocaleDateString(undefined, {
                  day: 'numeric',
                  month: 'short'
                })}
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <StateBadge a={a} />
          {f.assignee_name && <Avatar name={f.assignee_name} size={26} />}
          <Icon
            name="chevron-right"
            size={16}
            className="hidden text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-500 sm:block"
          />
        </div>
      </Link>
    </li>
  );
}

function periodOptions(workflow: ComplianceWorkflow): { value: string; label: string }[] {
  const out: { value: string; label: string }[] = [];
  const now = new Date();
  const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  if (workflow === 'ADVANCE_TAX') {
    // Installment quarters start Jan/Apr/Jul/Oct; each is due the 15th of its last month.
    for (let i = 6; i >= -12; i--) {
      const start = new Date(now.getFullYear(), now.getMonth() + i, 1);
      if (start.getMonth() % 3 !== 0) continue;
      const due = new Date(start.getFullYear(), start.getMonth() + 2, 15);
      out.push({
        value: fmt(start),
        label: `Installment due ${due.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`
      });
    }
    return out;
  }
  for (let i = 0; i < 15; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({
      value: fmt(d),
      label: d.toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric'
      })
    });
  }
  return out;
}

function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function NewFilingModal({
  open,
  onClose,
  workflow,
  def,
  isAdmin = true
}: {
  open: boolean;
  onClose: () => void;
  workflow: ComplianceWorkflow;
  def: CatalogWorkflow | undefined;
  isAdmin?: boolean;
}) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { data: clients } = useClients();
  const { data: employees } = useEmployees();
  const daily = !!def?.daily;
  const periods = periodOptions(workflow);
  const [clientId, setClientId] = useState('');
  const [period, setPeriod] = useState(daily ? localToday() : ((periods[1] ?? periods[0])?.value ?? ''));
  const [assignee, setAssignee] = useState('');
  const [error, setError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: () =>
      callApi<{ filing: { id: string } }>('compliance_filing_create', {
        p_workflow: workflow,
        p_client_id: clientId,
        p_period_start: period,
        p_assigned_to: assignee || null
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['compliance'] });
      toast(daily ? `Entry ${res.filing.id} logged` : `Filing ${res.filing.id} created`);
      setError(null);
      onClose();
    },
    onError: (err) => setError(isApiError(err) ? err.message : 'Something went wrong.')
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    create.mutate();
  }

  return (
    <Modal open={open} onClose={onClose} title={daily ? `Log ${def?.name ?? ''} work day` : `New ${def?.name ?? ''} filing`}>
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <p className="text-sm text-slate-500">
          {daily
            ? 'Log a client visit / work day. Targets follow from the day: accounting done 2 working days after work starts, CVR the working day after.'
            : 'Filings are normally created automatically from Compliance Settings. Use this for a missed or back-dated period. Due dates are calculated for you.'}
        </p>
        <Field label="Client">
          <Select required value={clientId} onChange={(e) => setClientId(e.target.value)}>
            <option value="">Select a client…</option>
            {clients?.map((c) => (
              <option key={c.userId} value={c.userId}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        {daily ? (
          <Field label="Day" hint="Today, or an earlier day you're catching up on.">
            <Input type="date" required max={localToday()} value={period} onChange={(e) => setPeriod(e.target.value)} className="max-w-[200px]" />
          </Field>
        ) : (
          <Field
            label={workflow === 'ADVANCE_TAX' ? 'Installment' : 'Period'}
            hint={def?.usesGstFrequency ? 'Quarterly clients are grouped to their quarter automatically.' : undefined}
          >
            <Select required value={period} onChange={(e) => setPeriod(e.target.value)}>
              {periods.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </Select>
          </Field>
        )}
        {isAdmin && (
          <Field label="Assign to" hint="Leave blank to use the employee set for this client in Settings.">
            <Select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
              <option value="">From client settings</option>
              {employees?.map((e) => (
                <option key={e.userId} value={e.userId}>
                  {e.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
        {error && <ErrorBanner message={error} />}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={create.isPending} icon="plus">
            {daily ? 'Log work day' : 'Create filing'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
