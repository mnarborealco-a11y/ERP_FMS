'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { FilingState, MODULES, assessFiling, buildInsights, sortByUrgency, useComplianceCatalog, useComplianceModules, useFilings } from '@/lib/compliance';
import { EmptyState, LoadingState, PageHeader, SectionTitle, StatCard } from '@/components/ui';
import { FilingRow, InsightsPanel } from '@/components/compliance';
import { Icon } from '@/components/icons';

type Focus = 'ALL' | FilingState | 'DUE_SOON';

export default function ComplianceOverviewPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'FOUNDER_ADMIN';
  const { data: catalog } = useComplianceCatalog();
  const { data: modules, isLoading: modulesLoading } = useComplianceModules();
  const { data: filings, isLoading } = useFilings();
  const [focus, setFocus] = useState<Focus>('ALL');

  const assessed = useMemo(() => (filings ?? []).map((f) => ({ f, a: assessFiling(f, catalog) })), [filings, catalog]);
  const active = assessed.filter((x) => x.f.status === 'IN_PROGRESS');
  const insights = useMemo(() => buildInsights(filings ?? [], catalog, { isAdmin }), [filings, catalog, isAdmin]);

  if (isLoading || modulesLoading || !catalog) return <LoadingState />;

  const count = (s: FilingState) => active.filter((x) => x.a.state === s).length;
  const dueSoon = active.filter((x) => x.a.daysLeft !== null && x.a.daysLeft >= 0 && x.a.daysLeft <= 7);
  const enabled = MODULES.filter((m) => modules?.some((x) => x.workflow === m.workflow));

  const focused = sortByUrgency(
    focus === 'ALL' ? [...active] : focus === 'DUE_SOON' ? [...dueSoon] : active.filter((x) => x.a.state === focus)
  ).slice(0, 12);

  const toggle = (f: Focus) => setFocus((cur) => (cur === f ? 'ALL' : f));

  return (
    <div>
      <PageHeader
        icon="shield"
        eyebrow="Compliance"
        title={isAdmin ? 'Compliance overview' : 'My compliance work'}
        subtitle={isAdmin ? 'Every filing across GST, TDS, advance tax and accounting, ranked by urgency.' : 'Your filings, ordered by what needs you first.'}
      />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard label="Open filings" value={active.length} icon="layers" tone="brand" onClick={() => setFocus('ALL')} active={focus === 'ALL'} />
        <StatCard label="Overdue" value={count('OVERDUE')} icon="alert" tone="red" onClick={() => toggle('OVERDUE')} active={focus === 'OVERDUE'} />
        <StatCard label="Due in 7 days" value={dueSoon.length} icon="clock" tone="amber" onClick={() => toggle('DUE_SOON')} active={focus === 'DUE_SOON'} />
        <StatCard label="Waiting for client data" value={count('WAITING_CLIENT')} icon="hourglass" tone="amber" onClick={() => toggle('WAITING_CLIENT')} active={focus === 'WAITING_CLIENT'} />
        <StatCard label="Waiting on admin" value={count('NEEDS_APPROVAL')} icon="approvals" tone="purple" onClick={() => toggle('NEEDS_APPROVAL')} active={focus === 'NEEDS_APPROVAL'} />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div>
          <SectionTitle icon="sparkles" count={focused.length}>
            {focus === 'ALL' ? 'Needs attention first' : 'Filtered'}
          </SectionTitle>
          {focused.length === 0 ? (
            <EmptyState icon="check-circle" message={focus === 'ALL' ? 'No open filings.' : 'Nothing in this bucket. Nice.'} />
          ) : (
            <ul className="stagger flex flex-col gap-2">
              {focused.map((x, i) => (
                <FilingRow key={x.f.id} f={x.f} a={x.a} index={i} showWorkflow workflowName={catalog[x.f.workflow]?.name} />
              ))}
            </ul>
          )}
        </div>
        <div className="flex flex-col gap-5">
          <InsightsPanel insights={insights} />
        </div>
      </div>

      <SectionTitle icon="layers">Modules</SectionTitle>
      {enabled.length === 0 ? (
        <EmptyState message="No compliance modules are enabled for your company yet." />
      ) : (
        <div className="stagger grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {enabled.map((m, i) => {
            const rows = assessed.filter((x) => x.f.workflow === m.workflow);
            const open = rows.filter((x) => x.f.status === 'IN_PROGRESS');
            const late = open.filter((x) => x.a.state === 'OVERDUE').length;
            const def = catalog[m.workflow];
            return (
              <Link
                key={m.workflow}
                href={`/compliance/${m.slug}`}
                style={{ ['--i' as string]: i }}
                className="group relative overflow-hidden rounded-xl border border-slate-200/70 bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-12px_rgba(16,24,40,0.25)]"
              >
                <div className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${m.accent} opacity-70 transition-opacity group-hover:opacity-100`} />
                <div className="flex items-start gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${m.accent} text-white shadow-sm`}>
                    <Icon name={m.icon} size={19} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold text-ink">{def?.name}</div>
                      <Icon name="arrow-right" size={15} className="text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-slate-500" />
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      {def?.description} · {def?.cadence}
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-4 text-xs">
                  <span className="text-slate-600">
                    <span className="text-base font-semibold text-ink tabular-nums">{open.length}</span> open
                  </span>
                  <span className={late ? 'text-red-600' : 'text-slate-400'}>
                    <span className="text-base font-semibold tabular-nums">{late}</span> overdue
                  </span>
                  <span className="text-slate-400">{def?.steps.length} steps</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
