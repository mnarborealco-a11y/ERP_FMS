'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { callApi } from '@/lib/apiClient';
import { isApiError } from '@/lib/auth';
import { useComplianceCatalog } from '@/lib/compliance';
import { SCORE_WINDOWS, ScorePerson, fmtScore, onTimeRate, trend, useScoreOverview } from '@/lib/scoring';
import { OnTimeRing, SourceBar, Sparkline, TrendChip, WindowPicker, useScoreWindow } from '@/components/scoring';
import { Avatar, Button, EmptyState, ErrorBanner, Input, LoadingState, PageHeader, SectionTitle, StatCard, Tabs, useToast } from '@/components/ui';
import { Icon } from '@/components/icons';
import type { ComplianceCatalog, Role } from '@/types/api';

type Sort = 'ATTENTION' | 'BEST' | 'NAME';

export default function ScoreboardPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [role, setRole] = useState<Role>('EMPLOYEE');
  const win = useScoreWindow(30);
  const windowLabel = SCORE_WINDOWS.find((w) => w.value === win.key)?.label ?? `${win.days} days`;
  const { data, isLoading, error } = useScoreOverview(role, win.days);
  const { data: catalog } = useComplianceCatalog();
  const [sort, setSort] = useState<Sort>('ATTENTION');
  const [query, setQuery] = useState('');

  const recompute = useMutation({
    mutationFn: () => callApi<{ added: number }>('scoring_recompute_overdue_now'),
    onSuccess: (res) => {
      toast(`Scan complete: ${res.added ? fmtScore(res.added) : 'no change'} to scores`);
      queryClient.invalidateQueries({ queryKey: ['scoring'] });
    },
    onError: (err) => toast(isApiError(err) ? err.message : 'Something went wrong.', 'error')
  });

  const people = useMemo(() => data?.people ?? [], [data]);
  const isClient = role === 'CLIENT';
  const team = useMemo(() => {
    const period = people.reduce((s, p) => s + p.period, 0);
    const previous = people.reduce((s, p) => s + p.previous, 0);
    const done = people.reduce((s, p) => s + p.doneWithTarget, 0);
    const onTime = people.reduce((s, p) => s + p.onTime, 0);
    const lateNow = people.reduce((s, p) => s + p.lateNow, 0);
    const clean = people.filter((p) => p.period === 0).length;
    return { period, previous, rate: onTimeRate(done, onTime), lateNow, clean };
  }, [people]);

  const ranked = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = people.filter((p) => !q || p.name.toLowerCase().includes(q));
    const rate = (p: ScorePerson) => onTimeRate(p.doneWithTarget, p.onTime) ?? -1;
    return [...list].sort((a, b) =>
      sort === 'NAME' ? a.name.localeCompare(b.name) : sort === 'BEST' ? a.period - b.period || rate(b) - rate(a) : b.period - a.period || b.lateNow - a.lateNow
    );
  }, [people, sort, query]);

  const improved = useMemo(
    () =>
      people
        .filter((p) => trend(p.period, p.previous).direction === 'better')
        .sort((a, b) => b.previous - b.period - (a.previous - a.period))
        .slice(0, 3),
    [people]
  );

  return (
    <div>
      <PageHeader
        icon="trophy"
        eyebrow="Performance"
        title="Scoreboard"
        subtitle="Everyone starts at 0. Each working day a step runs past its target costs 1 point (days waiting on the client don't count), and so does each resubmission to the founder. Closer to 0 is better."
        actions={
          <Button variant="secondary" icon="refresh" loading={recompute.isPending} onClick={() => recompute.mutate()}>
            Recompute now
          </Button>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Tabs
          value={role}
          onChange={setRole}
          tabs={[
            { value: 'EMPLOYEE', label: 'Team' },
            { value: 'CLIENT', label: 'Clients' }
          ]}
        />
        <div className="ml-auto">
          <WindowPicker value={win.key} onChange={win.set} />
        </div>
      </div>

      {error ? (
        <ErrorBanner message={error instanceof Error ? error.message : 'Could not load the scoreboard.'} />
      ) : isLoading || !data ? (
        <LoadingState />
      ) : people.length === 0 ? (
        <EmptyState icon="users" message={isClient ? 'No clients yet.' : 'No employees yet.'} />
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label={`${isClient ? 'Client' : 'Team'} score · ${windowLabel}`} value={-team.period} icon="trophy" tone={team.period ? 'red' : 'green'} hint={`${fmtScore(team.previous)} in the window before`} />
            {isClient ? (
              <StatCard label="Clients with late data" value={people.filter((p) => p.period > 0).length} icon="hourglass" tone="amber" hint={`of ${people.length} clients`} />
            ) : (
              <StatCard
                label="Steps finished on time"
                value={team.rate ?? 0}
                icon="check-circle"
                tone={team.rate === null ? 'slate' : team.rate >= 85 ? 'green' : team.rate >= 60 ? 'amber' : 'red'}
                hint={team.rate === null ? 'No targeted steps finished yet' : `% of steps with a target, ${windowLabel}`}
              />
            )}
            <StatCard label={isClient ? 'Clean record' : 'Steps late right now'} value={isClient ? team.clean : team.lateNow} icon={isClient ? 'sparkles' : 'alert'} tone={isClient ? 'green' : team.lateNow ? 'amber' : 'green'} hint={isClient ? `no late data in ${windowLabel}` : 'across all open filings'} />
            <StatCard label="Clean score (0) this window" value={team.clean} icon="sparkles" tone="green" hint={`of ${people.length} ${isClient ? 'clients' : 'people'}`} />
          </div>

          {improved.length > 0 && !isClient && (
            <div className="mb-6 rounded-xl border border-emerald-200/70 bg-gradient-to-r from-emerald-50/80 to-white px-4 py-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-emerald-700 uppercase">
                <Icon name="sparkles" size={14} /> Most improved vs the previous {windowLabel}
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1">
                {improved.map((p) => (
                  <Link key={p.id} href={`/admin/scoreboard/${p.id}`} className="flex items-center gap-2 text-sm text-slate-700 hover:text-ink">
                    <Avatar name={p.name} size={22} />
                    {p.name}
                    <span className="text-xs font-medium text-emerald-600">
                      {fmtScore(p.previous)} → {fmtScore(p.period)}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <SectionTitle
            icon="users"
            count={ranked.length}
            action={
              <div className="flex items-center gap-2">
                <div className="relative w-44">
                  <Icon name="search" size={14} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-slate-400" />
                  <Input placeholder="Search…" value={query} onChange={(e) => setQuery(e.target.value)} className="py-1 pl-7 text-xs" />
                </div>
                <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600">
                  <option value="ATTENTION">Needs attention first</option>
                  <option value="BEST">Best first</option>
                  <option value="NAME">By name</option>
                </select>
              </div>
            }
          >
            {isClient ? 'Clients' : 'Ranking'}
          </SectionTitle>

          <div className="mb-1 hidden grid-cols-[2rem_minmax(0,1.6fr)_7rem_minmax(0,1.2fr)_3rem_6.5rem] items-center gap-4 px-4 text-[10px] font-semibold tracking-wider text-slate-400 uppercase md:grid">
            <span>#</span>
            <span>{isClient ? 'Client' : 'Person'}</span>
            <span>Last 12 weeks</span>
            <span>Where the score was lost</span>
            <span className="text-center">{isClient ? '' : 'On time'}</span>
            <span className="text-right">Score · {windowLabel}</span>
          </div>
          <ul key={role + win.days + sort} className="stagger flex flex-col gap-2">
            {ranked.map((p, i) => (
              <PersonRow key={p.id} p={p} rank={i + 1} catalog={catalog} isClient={isClient} index={i} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function PersonRow({ p, rank, catalog, isClient, index }: { p: ScorePerson; rank: number; catalog: ComplianceCatalog | undefined; isClient: boolean; index: number }) {
  return (
    <li style={{ ['--i' as string]: Math.min(index, 20) }}>
      <Link
        href={`/admin/scoreboard/${p.id}`}
        className="group grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-slate-200/70 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-all hover:-translate-y-px hover:border-slate-300 hover:shadow-[0_8px_24px_-12px_rgba(16,24,40,0.18)] md:grid-cols-[2rem_minmax(0,1.6fr)_7rem_minmax(0,1.2fr)_3rem_6.5rem] md:gap-4"
      >
        <span className="text-sm font-semibold text-slate-400 tabular-nums">{rank}</span>
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar name={p.name} size={32} />
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-ink">{p.name}</div>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span>{fmtScore(p.total)} all time</span>
              {p.lateNow > 0 && (
                <span className="inline-flex items-center gap-0.5 font-medium text-amber-600">
                  <Icon name="alert" size={11} /> {p.lateNow} late now
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="hidden md:block">
          <Sparkline values={p.weekly} />
        </div>
        <div className="hidden md:block">
          <SourceBar bySource={p.bySource} catalog={catalog} />
        </div>
        <div className="hidden justify-center md:flex">{!isClient && <OnTimeRing done={p.doneWithTarget} onTime={p.onTime} size={36} />}</div>
        <div className="text-right">
          <div className={`text-lg font-semibold tabular-nums ${p.period === 0 ? 'text-emerald-600' : 'text-red-600'}`}>{fmtScore(p.period)}</div>
          <TrendChip period={p.period} previous={p.previous} />
        </div>
      </Link>
    </li>
  );
}
