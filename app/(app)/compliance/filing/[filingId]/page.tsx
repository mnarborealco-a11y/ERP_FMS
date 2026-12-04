'use client';

import Link from 'next/link';
import { use, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { callApi } from '@/lib/apiClient';
import { isApiError, useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabaseClient';
import { useEmployees } from '@/lib/useEmployees';
import { applicableSteps, assessFiling, moduleByWorkflow, relativeDays, stepInPeriod, useComplianceCatalog, useFilingSteps, variantOption } from '@/lib/compliance';
import { Avatar, Badge, Button, Card, ErrorBanner, Field, Input, LoadingState, Modal, ProgressBar, SectionTitle, Select, Textarea, formatDate, formatDateTime, useToast } from '@/components/ui';
import { StateBadge } from '@/components/compliance';
import { Icon } from '@/components/icons';
import type { CatalogStep, ComplianceFilingOverview, ComplianceFilingStep } from '@/types/api';

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function FilingDetailPage({ params }: { params: Promise<{ filingId: string }> }) {
  const { filingId: raw } = use(params);
  const filingId = decodeURIComponent(raw);
  const { user } = useAuth();
  const isAdmin = user?.role === 'FOUNDER_ADMIN';
  const { data: catalog } = useComplianceCatalog();
  const { data: employees } = useEmployees();
  const { data: filing, isLoading } = useQuery({
    queryKey: ['compliance', 'filing', filingId],
    queryFn: async (): Promise<ComplianceFilingOverview | null> => {
      const { data, error } = await supabase.from('compliance_filings_overview').select('*').eq('id', filingId).maybeSingle();
      if (error) throw error;
      return data as ComplianceFilingOverview | null;
    }
  });
  const { data: stepRows } = useFilingSteps(filingId);

  if (isLoading || !catalog) return <LoadingState />;
  if (!filing) return <ErrorBanner message="Filing not found, or you don't have access to it." />;

  const def = catalog[filing.workflow];
  const meta = moduleByWorkflow(filing.workflow);
  const a = assessFiling(filing, catalog);
  const who = (id: string | null) => (!id ? '—' : id === user?.userId ? 'You' : employees?.find((e) => e.userId === id)?.name ?? 'Admin');
  const canAct =
    !!a.currentStep && filing.status === 'IN_PROGRESS' && (isAdmin || (a.currentStep.actor === 'EMPLOYEE' && filing.assigned_to === user?.userId));

  return (
    <div>
      <div className="mb-4 flex items-center gap-1.5 text-xs text-slate-500">
        <Link href="/compliance" className="hover:text-ink">
          Compliance
        </Link>
        <Icon name="chevron-right" size={12} />
        <Link href={`/compliance/${meta.slug}`} className="hover:text-ink">
          {def.name}
        </Link>
        <Icon name="chevron-right" size={12} />
        <span className="text-slate-700">{filing.id}</span>
      </div>

      <div className="relative mb-6 overflow-hidden rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${meta.accent}`} />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar name={filing.client_name} size={48} />
            <div>
              <div className="text-xs font-medium text-slate-500">
                {def.name} · {filing.period_label}
              </div>
              <h1 className="text-xl font-semibold tracking-tight text-ink">{filing.client_name}</h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <StateBadge a={a} />
                <span className="text-xs text-slate-400">{filing.id}</span>
              </div>
            </div>
          </div>
          <div className="w-full max-w-xs">
            <div className="mb-1 flex justify-between text-xs text-slate-500">
              <span>Progress</span>
              <span className="tabular-nums">{a.progress}%</span>
            </div>
            <ProgressBar value={a.progress} tone={a.state === 'OVERDUE' ? 'red' : a.progress === 100 ? 'green' : 'brand'} />
            <div className="mt-2 text-xs text-slate-500">{a.detail}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          {a.currentStep && filing.status === 'IN_PROGRESS' && (
            <ActionPanel
              key={filing.current_step}
              filing={filing}
              step={a.currentStep}
              canAct={canAct}
              isAdmin={isAdmin}
              assigneeName={filing.assignee_name}
            />
          )}
          <Card>
            <SectionTitle icon="layers" action={isAdmin && filing.status !== 'CANCELLED' && <UndoStep filing={filing} rows={stepRows ?? []} steps={def.steps} />}>
              Steps
            </SectionTitle>
            <Timeline allSteps={def.steps} filing={filing} rows={stepRows ?? []} who={who} />
          </Card>
          <Card>
            <SectionTitle icon="clock">Activity</SectionTitle>
            <Activity rows={stepRows ?? []} def={def.steps} who={who} />
          </Card>
        </div>

        <div className="flex flex-col gap-5">
          <DeadlineCard filing={filing} daysLeft={a.daysLeft} deadline={a.deadline} deadlineLabel={a.deadlineLabel} />
          <PeopleCard filing={filing} isAdmin={isAdmin} />
        </div>
      </div>
    </div>
  );
}

function toLocalInput(iso: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function TargetRow({ filing, isAdmin }: { filing: ComplianceFilingOverview; isAdmin: boolean }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(toLocalInput(filing.current_planned_at));
  const save = useMutation({
    mutationFn: () => callApi('compliance_step_set_planned', { p_filing_id: filing.id, p_planned_at: new Date(value).toISOString() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance'] });
      toast('Target updated');
      setEditing(false);
    },
    onError: (err) => toast(isApiError(err) ? err.message : 'Something went wrong.', 'error')
  });
  if (!filing.current_planned_at && !isAdmin) return null;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
      <Icon name="calendar" size={14} className="text-slate-400" />
      {editing ? (
        <>
          <Input type="datetime-local" value={value} onChange={(e) => setValue(e.target.value)} className="!w-auto" />
          <Button variant="secondary" loading={save.isPending} disabled={!value} onClick={() => save.mutate()}>
            Save
          </Button>
          <Button variant="ghost" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </>
      ) : (
        <>
          <span>
            Target: <span className="font-medium text-ink">{filing.current_planned_at ? formatDateTime(filing.current_planned_at) : 'none'}</span>
          </span>
          {isAdmin && (
            <button type="button" onClick={() => setEditing(true)} className="font-medium text-brand hover:underline">
              Change
            </button>
          )}
        </>
      )}
    </div>
  );
}

function ActionPanel({
  filing,
  step,
  canAct,
  isAdmin,
  assigneeName
}: {
  filing: ComplianceFilingOverview;
  step: CatalogStep;
  canAct: boolean;
  isAdmin: boolean;
  assigneeName: string | null;
}) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [notes, setNotes] = useState('');
  const [receivedOn, setReceivedOn] = useState(todayIso());
  const [choice, setChoice] = useState(step.options?.[0]?.value ?? '');
  const [error, setError] = useState<string | null>(null);
  const chosen = step.options?.find((o) => o.value === choice);
  const needsDate = !!step.dataMarker && !(step.kind === 'CHOICE' && chosen?.noData);

  const advance = useMutation({
    mutationFn: (outcome: string) =>
      callApi('compliance_filing_advance', {
        p_filing_id: filing.id,
        p_step_key: step.key,
        p_outcome: outcome,
        p_notes: notes.trim() || null,
        p_received_on: needsDate ? receivedOn : null
      }),
    onSuccess: (_d, outcome) => {
      setNotes('');
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['compliance'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast(
        outcome === 'REJECTED'
          ? 'Sent back for changes'
          : outcome === 'APPROVED'
            ? 'Approved'
            : outcome === 'NA'
              ? `Marked “${step.naLabel}”`
              : step.kind === 'CHOICE'
                ? `Saved: ${chosen?.label}`
                : 'Step completed'
      );
    },
    onError: (err) => setError(isApiError(err) ? err.message : 'Something went wrong.')
  });

  const dataDue = filing.data_due_at ? new Date(filing.data_due_at) : null;
  const receivedLate = dataDue && new Date(receivedOn + 'T12:00:00') > dataDue;

  return (
    <div className="relative overflow-hidden rounded-xl border border-brand/25 bg-gradient-to-br from-brand-light/70 via-white to-white p-5 shadow-[0_8px_30px_-16px_rgba(84,122,253,0.5)] animate-scale-in">
      <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold tracking-wider text-brand uppercase">
        <span className="h-2 w-2 rounded-full bg-brand animate-pulse-ring" />
        Current step
      </div>
      <div className="mb-2 text-base font-semibold text-ink">{step.label}</div>
      <TargetRow key={filing.current_planned_at ?? 'none'} filing={filing} isAdmin={isAdmin} />

      {!canAct ? (
        <div className="flex items-center gap-2 rounded-lg bg-white/80 px-3 py-2 text-sm text-slate-600 ring-1 ring-slate-200">
          <Icon name={step.actor === 'ADMIN' ? 'shield' : 'user'} size={16} className="text-slate-400" />
          {step.actor === 'ADMIN' ? 'Waiting on an admin.' : `Assigned to ${assigneeName ?? 'an employee'}.`}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {step.kind === 'CHOICE' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup">
              {step.options?.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={choice === o.value}
                  onClick={() => setChoice(o.value)}
                  className={`rounded-lg border px-3 py-2.5 text-left transition-all ${
                    choice === o.value ? 'border-brand bg-white shadow-sm ring-2 ring-brand/20' : 'border-slate-200 bg-white/70 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-medium text-ink">
                    <span className={`flex h-4 w-4 items-center justify-center rounded-full border ${choice === o.value ? 'border-brand' : 'border-slate-300'}`}>
                      {choice === o.value && <span className="h-2 w-2 rounded-full bg-brand" />}
                    </span>
                    {o.label}
                  </div>
                  {o.hint && <div className="mt-0.5 pl-6 text-xs text-slate-500">{o.hint}</div>}
                </button>
              ))}
            </div>
          )}
          {needsDate && (
            <Field label={step.dataLabel ?? 'Data received from client on'} hint={dataDue ? `Client's data was due ${formatDate(filing.data_due_at)}.` : 'No data-due day is set for this client, so lateness isn’t tracked.'}>
              <Input type="date" max={todayIso()} value={receivedOn} onChange={(e) => setReceivedOn(e.target.value)} className="max-w-[200px]" />
            </Field>
          )}
          {needsDate && receivedLate && (
            <div className="flex items-center gap-2 text-xs text-amber-700">
              <Icon name="hourglass" size={14} /> Late data: the client is scored for it, and your deadline moves out by the same number of working days.
            </div>
          )}
          {step.kind === 'CHECK' && <div className="text-sm text-slate-700">{step.question}</div>}
          {(step.kind === 'APPROVAL' || step.kind === 'CHECK') && (
            <Textarea
              rows={2}
              placeholder={step.kind === 'APPROVAL' ? 'Notes (required when requesting changes)' : 'Notes (optional)'}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          )}
          {error && <ErrorBanner message={error} />}
          <div className="flex flex-wrap gap-2">
            {step.kind === 'TASK' && (
              <Button icon="check" loading={advance.isPending && advance.variables === 'DONE'} disabled={advance.isPending} onClick={() => advance.mutate('DONE')}>
                Mark as done
              </Button>
            )}
            {step.kind === 'TASK' && step.naLabel && (
              <Button variant="secondary" loading={advance.isPending && advance.variables === 'NA'} disabled={advance.isPending} onClick={() => advance.mutate('NA')}>
                {step.naLabel}
              </Button>
            )}
            {step.kind === 'CHOICE' && (
              <Button icon="check" loading={advance.isPending} disabled={!choice} onClick={() => advance.mutate(choice)}>
                Save
              </Button>
            )}
            {step.kind === 'APPROVAL' && (
              <>
                <Button variant="success" icon="check" loading={advance.isPending && advance.variables === 'APPROVED'} disabled={advance.isPending} onClick={() => advance.mutate('APPROVED')}>
                  Approve
                </Button>
                <Button
                  variant="danger"
                  icon="refresh"
                  disabled={advance.isPending || !notes.trim()}
                  title={!notes.trim() ? 'Add a note explaining what needs to change' : undefined}
                  onClick={() => advance.mutate('REJECTED')}
                >
                  Request changes
                </Button>
              </>
            )}
            {step.kind === 'CHECK' && (
              <>
                <Button variant="danger" disabled={advance.isPending} onClick={() => advance.mutate('YES')}>
                  Yes, default found
                </Button>
                <Button variant="success" icon="check" disabled={advance.isPending} onClick={() => advance.mutate('NO')}>
                  No, all clear
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function delayText(planned: string | null, actual: string | null): { text: string; late: boolean } | null {
  if (!planned || !actual) return null;
  const ms = new Date(actual).getTime() - new Date(planned).getTime();
  if (ms <= 0) return { text: 'on time', late: false };
  const hours = Math.round(ms / 3_600_000);
  return { text: hours < 24 ? `${hours}h late` : `${Math.floor(hours / 24)}d ${hours % 24}h late`, late: true };
}

function outcomeText(step: CatalogStep, outcome: string | null) {
  if (step.kind === 'CHOICE') return step.options?.find((o) => o.value === outcome)?.label ?? 'Done';
  if (outcome === 'NA') return step.naLabel ?? 'Not applicable';
  if (outcome === 'APPROVED') return 'Approved';
  if (outcome === 'REJECTED') return 'Changes requested';
  if (outcome === 'YES') return 'Default found';
  if (outcome === 'NO') return 'No default';
  return 'Done';
}

function Timeline({
  allSteps,
  filing,
  rows,
  who
}: {
  allSteps: CatalogStep[];
  filing: ComplianceFilingOverview;
  rows: ComplianceFilingStep[];
  who: (id: string | null) => string;
}) {
  // Every step is listed; ones this month's path skips (e.g. nil filing) are shown greyed out.
  const steps = allSteps.filter((s) => stepInPeriod(s, filing) && (!s.conditional || rows.some((r) => r.step_key === s.key)));
  const path = applicableSteps(allSteps, filing, filing.current_step, filing.variant).map((s) => s.key);
  const currentPathIdx = filing.current_step ? path.indexOf(filing.current_step) : path.length;
  const skippedBy = variantOption(allSteps, filing.variant)?.label;
  return (
    <ol className="relative">
      {steps.map((s, i) => {
        const entries = rows.filter((r) => r.step_key === s.key);
        const latest = entries[entries.length - 1];
        const pathIdx = path.indexOf(s.key);
        const state = pathIdx === -1 ? 'skipped' : pathIdx < currentPathIdx ? 'done' : pathIdx === currentPathIdx ? 'current' : 'todo';
        const delay = state === 'done' ? delayText(latest?.planned_at ?? null, latest?.completed_at ?? null) : null;
        return (
          <li key={s.key} className={`relative flex gap-3 pb-4 last:pb-0 ${state === 'skipped' ? 'opacity-50' : ''}`}>
            {i < steps.length - 1 && (
              <span className={`absolute top-7 left-[13px] h-[calc(100%-24px)] w-px ${state === 'done' ? 'bg-emerald-300' : 'bg-slate-200'}`} />
            )}
            <span
              className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                state === 'done'
                  ? 'bg-emerald-500 text-white'
                  : state === 'current'
                    ? 'bg-brand text-white animate-pulse-ring'
                    : 'bg-slate-100 text-slate-400 ring-1 ring-slate-200'
              }`}
            >
              {state === 'done' ? <Icon name="check" size={14} strokeWidth={2.5} /> : state === 'skipped' ? <Icon name="x" size={12} /> : i + 1}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className={`flex flex-wrap items-center gap-2 text-sm ${state === 'todo' || state === 'skipped' ? 'text-slate-400' : 'font-medium text-ink'}`}>
                <span className={state === 'skipped' ? 'line-through' : ''}>{s.label}</span>
                {s.kind === 'APPROVAL' && <Badge tone="purple">Approval</Badge>}
                {s.actor === 'ADMIN' && s.kind !== 'APPROVAL' && <Badge>Admin</Badge>}
                {s.milestone && s.milestone !== 'STEP' && <Badge tone="blue">{s.milestoneLabel} deadline</Badge>}
                {entries.length > 1 && <Badge tone="amber">Pass {entries.length}</Badge>}
              </div>
              {state === 'skipped' && <div className="mt-0.5 text-xs text-slate-400">Skipped{skippedBy ? ` · ${skippedBy}` : ''}</div>}
              {state === 'done' && latest?.completed_at && (
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                  <span>
                    {outcomeText(s, latest.outcome)} · {formatDateTime(latest.completed_at)}
                    {latest.completed_by && ` · ${who(latest.completed_by)}`}
                  </span>
                  {delay && (
                    <span className={delay.late ? 'font-medium text-red-600' : 'text-emerald-600'}>
                      {delay.late ? `${delay.text} (target ${formatDateTime(latest.planned_at)})` : delay.text}
                    </span>
                  )}
                </div>
              )}
              {state === 'current' && latest && (
                <div className="mt-0.5 text-xs text-brand-dark">
                  In progress since {formatDateTime(latest.started_at)}
                  {latest.planned_at && ` · target ${formatDateTime(latest.planned_at)}`}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Activity({ rows, def, who }: { rows: ComplianceFilingStep[]; def: CatalogStep[]; who: (id: string | null) => string }) {
  const done = rows.filter((r) => r.completed_at).sort((x, y) => (y.completed_at ?? '').localeCompare(x.completed_at ?? ''));
  if (!done.length) return <div className="text-sm text-slate-400">No activity yet.</div>;
  const label = (key: string) => def.find((d) => d.key === key)?.label ?? key;
  return (
    <ul className="flex flex-col gap-3">
      {done.map((r) => (
        <li key={r.id} className="flex gap-3 text-sm">
          <Icon
            name={r.outcome === 'REJECTED' || r.outcome === 'UNDONE' ? 'refresh' : r.outcome === 'CANCELLED' ? 'x' : 'check-circle'}
            size={16}
            className={`mt-0.5 shrink-0 ${r.outcome === 'REJECTED' || r.outcome === 'CANCELLED' ? 'text-red-500' : r.outcome === 'UNDONE' ? 'text-amber-500' : 'text-emerald-500'}`}
          />
          <div className="min-w-0">
            <div className="text-slate-700">
              {r.completed_by ? (
                <>
                  <span className="font-medium text-ink">{who(r.completed_by)}</span>{' '}
                  {r.outcome === 'REJECTED' ? 'requested changes on' : r.outcome === 'APPROVED' ? 'approved' : r.outcome === 'CANCELLED' ? 'cancelled at' : 'completed'}{' '}
                  {label(r.step_key)}
                  {r.outcome === 'UNDONE' && (
                    <span className="ml-1.5">
                      <Badge tone="amber">Undone</Badge>
                    </span>
                  )}
                </>
              ) : (
                <>
                  <span className="font-medium text-ink">{label(r.step_key)}</span> completed
                </>
              )}
            </div>
            {r.notes && <div className="mt-1 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-200">“{r.notes}”</div>}
            <div className="text-xs text-slate-400">{formatDateTime(r.completed_at)}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function formatDeadline(iso: string | null | undefined) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.getHours() === 23 && d.getMinutes() === 59 ? formatDate(iso) : formatDateTime(iso);
}

function DeadlineCard({ filing, daysLeft, deadline, deadlineLabel }: { filing: ComplianceFilingOverview; daysLeft: number | null; deadline: string | null; deadlineLabel: string }) {
  const graceShift =
    filing.effective_due_at && filing.due_at ? Math.round((new Date(filing.effective_due_at).getTime() - new Date(filing.due_at).getTime()) / 86_400_000) : 0;
  const open = filing.status === 'IN_PROGRESS';
  return (
    <Card>
      <SectionTitle icon="calendar">Deadlines</SectionTitle>
      {open && (
        <div
          className={`mb-4 rounded-xl px-4 py-3 ${
            daysLeft !== null && daysLeft < 0 ? 'bg-red-50 text-red-700' : daysLeft !== null && daysLeft <= 3 ? 'bg-amber-50 text-amber-800' : 'bg-slate-50 text-slate-700'
          }`}
        >
          <div className="text-2xl font-semibold tracking-tight tabular-nums">{daysLeft === null ? '—' : Math.abs(daysLeft)}</div>
          <div className="text-xs">
            {daysLeft === null ? 'No deadline' : daysLeft < 0 ? `days overdue · ${deadlineLabel}` : `days left · ${deadlineLabel}`}
            {deadline && ` (${formatDeadline(deadline)})`}
          </div>
        </div>
      )}
      <dl className="flex flex-col gap-2.5 text-sm">
        <Row label="Statutory due date" value={formatDeadline(filing.due_at)} />
        {filing.return_due_at && <Row label="Return due date" value={formatDeadline(filing.return_due_at)} />}
        <Row label="Client data due" value={filing.data_due_at ? formatDeadline(filing.data_due_at) : 'Not set'} />
        <Row
          label="Client data received"
          value={filing.data_received_at ? formatDate(filing.data_received_at) : 'Not yet'}
          tone={filing.client_delay_days > 0 ? 'amber' : undefined}
        />
        {filing.client_delay_days > 0 && <Row label="Client delay" value={`${filing.client_delay_days} working days`} tone="amber" />}
        {filing.effective_due_at && <Row label="Employee's deadline" value={formatDeadline(filing.effective_due_at)} strong />}
      </dl>
      {graceShift > 0 && (filing.client_delay_days > 0 || !filing.score_from) && (
        <p className="mt-3 rounded-lg bg-brand-light/60 px-3 py-2 text-xs text-brand-dark">
          <Icon name="sparkles" size={12} className="mr-1 inline" />
          The employee&apos;s deadline is pushed out because of client delay or time spent waiting on approval, so they aren&apos;t penalised for either.
        </p>
      )}
      {open && <div className="mt-3 text-[11px] text-slate-400">{relativeDays(daysLeft)}. Scoring: +1 per working day late.</div>}
    </Card>
  );
}

function Row({ label, value, tone, strong }: { label: string; value: string; tone?: 'amber'; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-slate-500">{label}</dt>
      <dd className={`text-right ${tone === 'amber' ? 'text-amber-700' : 'text-slate-800'} ${strong ? 'font-semibold' : ''}`}>{value}</dd>
    </div>
  );
}

function PeopleCard({ filing, isAdmin }: { filing: ComplianceFilingOverview; isAdmin: boolean }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { data: employees } = useEmployees();
  const [assignee, setAssignee] = useState(filing.assigned_to ?? '');
  const [error, setError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const reassign = useMutation({
    mutationFn: () => callApi('compliance_filing_reassign', { p_filing_id: filing.id, p_employee_id: assignee }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance'] });
      toast('Filing reassigned');
      setError(null);
    },
    onError: (err) => setError(isApiError(err) ? err.message : 'Something went wrong.')
  });
  const cancel = useMutation({
    mutationFn: () => callApi('compliance_filing_cancel', { p_filing_id: filing.id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance'] });
      toast('Filing cancelled', 'info');
    },
    onError: (err) => setError(isApiError(err) ? err.message : 'Something went wrong.')
  });

  return (
    <Card>
      <SectionTitle icon="users">People</SectionTitle>
      <div className="flex flex-col gap-3 text-sm">
        <div className="flex items-center gap-2.5">
          <Avatar name={filing.client_name} />
          <div>
            <div className="font-medium text-ink">{filing.client_name}</div>
            <div className="text-xs text-slate-500">Client</div>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Avatar name={filing.assignee_name ?? '?'} />
          <div>
            <div className="font-medium text-ink">{filing.assignee_name ?? 'Unassigned'}</div>
            <div className="text-xs text-slate-500">Assigned employee</div>
          </div>
        </div>
      </div>
      {isAdmin && filing.status === 'IN_PROGRESS' && (
        <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
          <Field label="Reassign to">
            <div className="flex gap-2">
              <Select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
                {employees?.map((e) => (
                  <option key={e.userId} value={e.userId}>
                    {e.name}
                  </option>
                ))}
              </Select>
              <Button variant="secondary" loading={reassign.isPending} disabled={!assignee || assignee === filing.assigned_to} onClick={() => reassign.mutate()}>
                Save
              </Button>
            </div>
          </Field>
          {error && <ErrorBanner message={error} />}
          {confirmCancel ? (
            <div className="flex items-center gap-2 text-xs text-slate-600">
              Cancel this filing? It stops scoring.
              <Button variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate()}>
                Yes, cancel
              </Button>
              <Button variant="ghost" onClick={() => setConfirmCancel(false)}>
                No
              </Button>
            </div>
          ) : (
            <Button variant="ghost" className="self-start text-red-600 hover:bg-red-50" onClick={() => setConfirmCancel(true)}>
              Cancel filing
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}

/** Admin-only: reopen the most recently completed step (and the filing, if it was completed). */
function UndoStep({ filing, rows, steps }: { filing: ComplianceFilingOverview; rows: ComplianceFilingStep[]; steps: CatalogStep[] }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const last = rows
    .filter((r) => r.completed_at && r.outcome !== 'CANCELLED' && r.outcome !== 'UNDONE')
    .sort((x, y) => (y.completed_at ?? '').localeCompare(x.completed_at ?? '') || y.started_at.localeCompare(x.started_at))[0];
  const lastLabel = last ? steps.find((s) => s.key === last.step_key)?.label ?? last.step_key : null;
  const lastDef = last ? steps.find((s) => s.key === last.step_key) : undefined;

  const undo = useMutation({
    mutationFn: () => callApi('compliance_step_undo', { p_filing_id: filing.id, p_reason: reason.trim() || null }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance'] });
      toast(`Reopened: ${lastLabel}`);
      setReason('');
      setError(null);
      setOpen(false);
    },
    onError: (err) => setError(isApiError(err) ? err.message : 'Something went wrong.')
  });

  if (!last) return null;
  return (
    <>
      <Button variant="ghost" icon="refresh" onClick={() => setOpen(true)}>
        Undo last step
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Undo the last step?">
        <div className="flex flex-col gap-3">
          <p className="text-sm text-slate-600">
            <span className="font-medium text-ink">{lastLabel}</span> goes back to being the current step
            {filing.status === 'COMPLETED' ? ', and this completed filing is reopened' : ''}. It keeps its original target, and the undo is noted in Activity.
          </p>
          {lastDef?.dataMarker && (
            <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-amber-200">
              This also clears the data-received date{lastDef.kind === 'CHOICE' ? ' and the chosen option (e.g. Nil filing)' : ''}.
            </div>
          )}
          <Field label="Reason (optional)">
            <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. marked done by mistake" />
          </Field>
          {error && <ErrorBanner message={error} />}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Keep it
            </Button>
            <Button icon="refresh" loading={undo.isPending} onClick={() => undo.mutate()}>
              Undo step
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
