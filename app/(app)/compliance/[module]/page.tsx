'use client';

import Link from 'next/link';
import { use, useMemo, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { FilingState, STATE_META, assessFiling, buildInsights, moduleBySlug, moduleByWorkflow, planHint, sortByUrgency, stepScopeHint, useComplianceCatalog, useComplianceModules, useFilings } from '@/lib/compliance';
import { Button, EmptyState, ErrorBanner, Input, LoadingState, PageHeader, Select, StatCard, Tabs } from '@/components/ui';
import { FilingRow, InsightsPanel, NewFilingModal } from '@/components/compliance';
import { Icon } from '@/components/icons';
import type { ComplianceWorkflow } from '@/types/api';

type Tab = 'ACTIVE' | 'COMPLETED' | 'ALL';

export default function ComplianceModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module: slug } = use(params);
  const meta = moduleBySlug(slug);
  if (!meta) return <ErrorBanner message="Unknown compliance module." />;
  return <ModuleView workflow={meta.workflow} />;
}

function ModuleView({ workflow }: { workflow: ComplianceWorkflow }) {
  const meta = moduleByWorkflow(workflow);
  const { user } = useAuth();
  const isAdmin = user?.role === 'FOUNDER_ADMIN';
  const { data: catalog } = useComplianceCatalog();
  const { data: modules } = useComplianceModules();
  const { data: filings, isLoading } = useFilings(workflow);
  const [tab, setTab] = useState<Tab>('ACTIVE');
  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState<FilingState | ''>('');
  const [assignee, setAssignee] = useState('');
  const [showNew, setShowNew] = useState(false);

  const assessed = useMemo(() => (filings ?? []).map((f) => ({ f, a: assessFiling(f, catalog) })), [filings, catalog]);
  const insights = useMemo(() => buildInsights(filings ?? [], catalog, { isAdmin }), [filings, catalog, isAdmin]);
  const def = catalog?.[workflow];

  if (isLoading || !catalog) return <LoadingState />;
  if (modules && !modules.some((m) => m.workflow === workflow)) {
    return <EmptyState message={`${def?.name ?? 'This module'} isn't enabled for your company.`} />;
  }

  const active = assessed.filter((x) => x.f.status === 'IN_PROGRESS');
  const completed = assessed.filter((x) => x.f.status !== 'IN_PROGRESS');
  const assignees = [...new Set(assessed.map((x) => x.f.assignee_name).filter(Boolean) as string[])].sort();
  const q = query.trim().toLowerCase();

  const rows = sortByUrgency(
    (tab === 'ACTIVE' ? active : tab === 'COMPLETED' ? completed : [...assessed]).filter(
      (x) =>
        (!q || x.f.client_name.toLowerCase().includes(q) || x.f.id.toLowerCase().includes(q) || x.f.period_label.toLowerCase().includes(q)) &&
        (!stateFilter || x.a.state === stateFilter) &&
        (!assignee || x.f.assignee_name === assignee)
    )
  );
  const onTime = completed.filter((x) => x.a.state === 'DONE_ON_TIME').length;

  return (
    <div>
      <PageHeader
        icon={meta.icon}
        eyebrow={def?.cadence}
        title={def?.name ?? workflow}
        subtitle={def?.statutoryDue ?? def?.description}
        actions={
          <>
            {isAdmin && (
              <Link href="/admin/compliance-settings">
                <Button variant="secondary" icon="settings">
                  Settings
                </Button>
              </Link>
            )}
            {(isAdmin || (def?.daily && user?.role === 'EMPLOYEE')) && (
              <Button icon="plus" onClick={() => setShowNew(true)}>
                {def?.daily ? 'Log work day' : 'New filing'}
              </Button>
            )}
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Open" value={active.length} icon="layers" />
        <StatCard label="Overdue" value={active.filter((x) => x.a.state === 'OVERDUE').length} icon="alert" tone="red" />
        <StatCard label="Waiting for client data" value={active.filter((x) => x.a.state === 'WAITING_CLIENT').length} icon="hourglass" tone="amber" />
        <StatCard label="Completed on time" value={onTime} icon="check-circle" tone="green" hint={completed.length ? `${completed.length} completed in total` : undefined} />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,1.1fr)]">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Tabs
              value={tab}
              onChange={setTab}
              tabs={[
                { value: 'ACTIVE', label: 'Active', count: active.length },
                { value: 'COMPLETED', label: 'Completed', count: completed.length },
                { value: 'ALL', label: 'All', count: assessed.length }
              ]}
            />
            <div className="relative ml-auto w-full sm:w-56">
              <Icon name="search" size={15} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-slate-400" />
              <Input placeholder="Search client, period, ID…" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-8" />
            </div>
            <Select className="w-auto" value={stateFilter} onChange={(e) => setStateFilter(e.target.value as FilingState | '')}>
              <option value="">Any status</option>
              {(Object.keys(STATE_META) as FilingState[]).map((s) => (
                <option key={s} value={s}>
                  {STATE_META[s].label}
                </option>
              ))}
            </Select>
            {isAdmin && assignees.length > 1 && (
              <Select className="w-auto" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
                <option value="">Everyone</option>
                {assignees.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </Select>
            )}
          </div>

          {rows.length === 0 ? (
            <EmptyState
              icon={tab === 'ACTIVE' ? 'check-circle' : 'layers'}
              message={q || stateFilter || assignee ? 'No filings match these filters.' : tab === 'ACTIVE' ? def?.daily ? 'Nothing open. Log a work day when a client visit starts.' : 'No open filings. New ones appear automatically on the creation day.' : 'Nothing here yet.'}
            />
          ) : (
            <ul key={tab + stateFilter + assignee} className="stagger flex flex-col gap-2">
              {rows.map((x, i) => (
                <FilingRow key={x.f.id} f={x.f} a={x.a} index={i} />
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <InsightsPanel insights={insights} />
          {def && (
            <div className="rounded-xl border border-slate-200/70 bg-white p-5">
              <div className="mb-3 text-sm font-semibold text-slate-900">How {def.name} runs</div>
              <ol className="flex flex-col gap-2">
                {def.steps.map((s, i) => (
                  <li key={s.key} className="flex items-start gap-2.5 text-xs text-slate-600">
                    <span
                      className={`mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
                        s.kind === 'APPROVAL' ? 'bg-violet-100 text-violet-700' : s.actor === 'ADMIN' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span>
                      {s.label}
                      {stepScopeHint(s) && <span className="ml-1 text-slate-400">({stepScopeHint(s)})</span>}
                      {s.conditional && <span className="ml-1 text-slate-400">(only if a rectification is received)</span>}
                      {s.milestone && s.milestone !== 'STEP' && <span className="ml-1 font-medium text-brand-dark">· {s.milestoneLabel} deadline</span>}
                      {planHint(s, def.steps) && <span className="ml-1 text-slate-400">(target: {planHint(s, def.steps)})</span>}
                      {s.naLabel && <span className="ml-1 text-slate-400">(can be “{s.naLabel}”)</span>}
                      {s.options && (
                        <span className="mt-1 flex flex-wrap gap-1">
                          {s.options.map((o) => (
                            <span key={o.value} title={o.hint} className="rounded bg-slate-100 px-1.5 py-px text-[10px] font-medium text-slate-600">
                              {o.label}
                            </span>
                          ))}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>

      {(isAdmin || def?.daily) && <NewFilingModal open={showNew} onClose={() => setShowNew(false)} workflow={workflow} def={def} isAdmin={isAdmin} />}
    </div>
  );
}
