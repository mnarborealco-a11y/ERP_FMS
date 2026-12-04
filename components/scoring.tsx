'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useComplianceCatalog, filingHref } from '@/lib/compliance';
import { SCORE_WINDOWS, SOURCE_COLORS, ScoreDetail, fmtScore, fyDays, onTimeRate, sourceLabel, trend, useScorePerson } from '@/lib/scoring';
import { EmptyState, ErrorBanner, LoadingState, SectionTitle, StatCard, formatDate } from './ui';
import { Icon } from './icons';
import type { ComplianceCatalog } from '@/types/api';

/* ------------------------------------------------------------------ small visuals */

export function Sparkline({ values, width = 96, height = 28 }: { values: number[]; width?: number; height?: number }) {
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? width / (values.length - 1) : width;
  // Points lost pull the line down, like the score itself.
  const pts = values.map((v, i) => [i * step, 2 + (v / max) * (height - 4)] as const);
  const line = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const last = values[values.length - 1] ?? 0;
  const color = last === 0 ? '#10b981' : last >= max * 0.66 ? '#ef4444' : '#f59e0b';
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden className="overflow-visible">
      <polygon points={`0,0 ${line} ${width},0`} fill={color} opacity={0.12} />
      <polyline points={line} fill="none" stroke={color} strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" />
      {pts.length > 0 && <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r={2.5} fill={color} />}
    </svg>
  );
}

export function OnTimeRing({ done, onTime, size = 40 }: { done: number; onTime: number; size?: number }) {
  const rate = onTimeRate(done, onTime);
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const color = rate === null ? '#cbd5e1' : rate >= 85 ? '#10b981' : rate >= 60 ? '#f59e0b' : '#ef4444';
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      title={rate === null ? 'No targeted steps finished in this window' : `${onTime} of ${done} steps on time`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f1f5f9" strokeWidth={5} />
        {rate !== null && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={5}
            strokeLinecap="round"
            strokeDasharray={`${(rate / 100) * c} ${c}`}
            className="transition-[stroke-dasharray] duration-700"
          />
        )}
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold text-slate-700 tabular-nums">
        {rate === null ? '–' : `${rate}%`}
      </span>
    </div>
  );
}

export function TrendChip({ period, previous }: { period: number; previous: number }) {
  const t = trend(period, previous);
  if (t.direction === 'same') return <span className="text-[11px] text-slate-400">no change</span>;
  if (t.direction === 'new') return <span className="text-[11px] font-medium text-red-600">new this window</span>;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[11px] font-medium whitespace-nowrap ${t.direction === 'better' ? 'text-emerald-600' : 'text-red-600'}`}
      title={`${t.direction === 'better' ? 'Better' : 'Worse'} score than the previous window`}
    >
      <Icon name="chevron-down" size={12} className={t.direction === 'better' ? 'rotate-180' : ''} />
      {t.pct}%
    </span>
  );
}

export function SourceBar({
  bySource,
  catalog,
  showLegend = false
}: {
  bySource: Record<string, number>;
  catalog: ComplianceCatalog | undefined;
  showLegend?: boolean;
}) {
  const entries = Object.entries(bySource)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, v]) => s + v, 0);
  if (!total) return <div className="h-1.5 w-full rounded-full bg-emerald-100" title="Score 0 in this window" />;
  return (
    <div>
      <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        {entries.map(([k, v]) => (
          <div
            key={k}
            style={{
              width: `${(v / total) * 100}%`,
              backgroundColor: SOURCE_COLORS[k] ?? SOURCE_COLORS.OTHER
            }}
            title={`${sourceLabel(k, catalog)}: ${fmtScore(v)}`}
          />
        ))}
      </div>
      {showLegend && (
        <div className="mt-3 flex flex-col gap-2">
          {entries.map(([k, v]) => (
            <div key={k} className="flex items-center gap-2 text-sm">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{
                  backgroundColor: SOURCE_COLORS[k] ?? SOURCE_COLORS.OTHER
                }}
              />
              <span className="flex-1 text-slate-600">{sourceLabel(k, catalog)}</span>
              <span className="font-semibold text-red-600 tabular-nums">{fmtScore(v)}</span>
              <span className="w-10 text-right text-xs text-slate-400 tabular-nums">{Math.round((v / total) * 100)}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function WeeklyBars({ values, weekStart }: { values: number[]; weekStart: string }) {
  const max = Math.max(1, ...values);
  const start = new Date(weekStart);
  return (
    <div className="flex h-36 items-end gap-1.5">
      {values.map((v, i) => {
        const wk = new Date(start.getTime() + i * 7 * 86_400_000);
        const label = wk.toLocaleDateString(undefined, {
          day: 'numeric',
          month: 'short'
        });
        const current = i === values.length - 1;
        return (
          <div key={i} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className={`text-[10px] tabular-nums ${v ? 'text-slate-600' : 'text-transparent'} group-hover:text-slate-900`}>{fmtScore(v)}</span>
            <div
              className={`w-full rounded-t-md transition-all duration-500 ${v === 0 ? 'bg-emerald-200' : current ? 'bg-brand' : 'bg-brand/45 group-hover:bg-brand/70'}`}
              style={{
                height: `${v === 0 ? 3 : Math.max(6, (v / max) * 100)}%`
              }}
              title={`Week of ${label}: ${fmtScore(v)}`}
            />
            <span
              className={`text-[9px] whitespace-nowrap ${current ? 'font-semibold text-brand-dark' : 'text-slate-400'} ${i % 2 && !current ? 'hidden sm:block' : ''}`}
            >
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function WindowPicker({ value, onChange }: { value: number; onChange: (days: number, key: number) => void }) {
  return (
    <div className="inline-flex rounded-lg bg-slate-100 p-1">
      {SCORE_WINDOWS.map((w) => (
        <button
          key={w.value}
          type="button"
          onClick={() => onChange(w.value === 0 ? fyDays(new Date()) : w.value, w.value)}
          className={`rounded-md px-3 py-1 text-sm font-medium transition-all duration-150 ${value === w.value ? 'bg-white text-ink shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          {w.label}
        </button>
      ))}
    </div>
  );
}

/** Window state shared by the scoring pages: the picked key (14/30/90/0=FY) and the day count sent to the server. */
export function useScoreWindow(initial = 30) {
  const [key, setKey] = useState(initial);
  const [days, setDays] = useState(initial);
  const set = (d: number, k: number) => {
    setDays(d);
    setKey(k);
  };
  return { key, days, set };
}

/* ------------------------------------------------------------------ person detail (admin drill-down + My Score) */

export function ScoreDetailView({ personId, windowDays, windowLabel }: { personId: string | null; windowDays: number; windowLabel: string }) {
  const { data, isLoading, error } = useScorePerson(personId, windowDays);
  const { data: catalog } = useComplianceCatalog();
  if (error) return <ErrorBanner message={error instanceof Error ? error.message : 'Could not load this score.'} />;
  if (isLoading || !data) return <LoadingState />;
  return <ScoreDetailBody d={data} catalog={catalog} windowLabel={windowLabel} />;
}

function ScoreDetailBody({ d, catalog, windowLabel }: { d: ScoreDetail; catalog: ComplianceCatalog | undefined; windowLabel: string }) {
  const [source, setSource] = useState('');
  const [shown, setShown] = useState(25);
  const isClient = d.role === 'CLIENT';
  const rate = onTimeRate(d.onTime.done, d.onTime.onTime);
  const items = useMemo(() => d.items.filter((i) => !source || i.source === source), [d.items, source]);
  const sources = [...new Set(d.items.map((i) => i.source))];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label={`Score · ${windowLabel}`}
          value={-d.period}
          icon="trophy"
          tone={d.period ? 'red' : 'green'}
          hint={`${fmtScore(d.previous)} in the window before`}
        />
        {isClient ? (
          <StatCard label="Score · all time" value={-d.total} icon="layers" tone="slate" />
        ) : (
          <StatCard
            label="Steps on time"
            value={rate ?? 0}
            icon="check-circle"
            tone={rate === null ? 'slate' : rate >= 85 ? 'green' : rate >= 60 ? 'amber' : 'red'}
            hint={rate === null ? 'No targeted steps finished yet' : `${d.onTime.onTime} of ${d.onTime.done} steps, as %`}
          />
        )}
        <StatCard
          label={isClient ? 'Filings waiting on data' : 'Late right now'}
          value={d.lateNow.length}
          icon="alert"
          tone={d.lateNow.length ? 'amber' : 'green'}
        />
        <StatCard label="Score · all time" value={-d.total} icon="layers" tone="slate" hint="Closer to 0 is better" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="rounded-xl border border-slate-200/70 bg-white p-5">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <div className="text-sm font-semibold text-ink">Score lost per week</div>
            <TrendChip period={d.period} previous={d.previous} />
          </div>
          <WeeklyBars values={d.weekly} weekStart={d.weekStart} />
        </div>
        <div className="rounded-xl border border-slate-200/70 bg-white p-5">
          <div className="mb-3 text-sm font-semibold text-ink">Where the score was lost · {windowLabel}</div>
          {Object.keys(d.bySource).length ? (
            <SourceBar bySource={d.bySource} catalog={catalog} showLegend />
          ) : (
            <div className="flex items-center gap-2 text-sm text-emerald-700">
              <Icon name="sparkles" size={16} /> A clean window: score 0.
            </div>
          )}
        </div>
      </div>

      {d.lateNow.length > 0 && (
        <div>
          <SectionTitle icon="alert" count={d.lateNow.length}>
            Late right now
          </SectionTitle>
          <ul className="stagger grid grid-cols-1 gap-2 md:grid-cols-2">
            {d.lateNow.map((l, i) => (
              <li key={l.filingId} style={{ ['--i' as string]: i }}>
                <Link
                  href={filingHref(l.filingId)}
                  className="group flex items-center gap-3 rounded-lg border border-amber-200/80 bg-amber-50/40 px-3 py-2.5 transition-colors hover:border-amber-300 hover:bg-amber-50"
                >
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: SOURCE_COLORS[l.workflow] }} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-ink">
                      {l.client} <span className="font-normal text-slate-400">· {l.period}</span>
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      {sourceLabel(l.workflow, catalog)} · {l.step}
                    </div>
                  </div>
                  <span className="shrink-0 text-[11px] font-medium text-amber-700">due {formatDate(l.plannedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <SectionTitle
          icon="layers"
          count={items.length}
          action={
            sources.length > 1 && (
              <select
                value={source}
                onChange={(e) => {
                  setSource(e.target.value);
                  setShown(25);
                }}
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600"
              >
                <option value="">All sources</option>
                {sources.map((s) => (
                  <option key={s} value={s}>
                    {sourceLabel(s, catalog)}
                  </option>
                ))}
              </select>
            )
          }
        >
          Point history
        </SectionTitle>
        {items.length === 0 ? (
          <EmptyState icon="check-circle" message="Clean record: score 0." />
        ) : (
          <ul className="flex flex-col gap-1.5">
            {items.slice(0, shown).map((i) => {
              const body = (
                <>
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold text-white tabular-nums"
                    style={{
                      backgroundColor: SOURCE_COLORS[i.source] ?? SOURCE_COLORS.OTHER
                    }}
                  >
                    -{i.points}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm text-ink">{i.description ?? i.refId}</div>
                    <div className="text-[11px] text-slate-400">
                      {i.points > 1 ? `${formatDate(i.first)} – ${formatDate(i.last)}` : formatDate(i.last)}
                      {i.eventType === 'CLIENT_DATA_NOT_PROVIDED' && ' · client data late'}
                      {i.eventType === 'FOUNDER_RESUBMISSION' && ' · resubmission'}
                    </div>
                  </div>
                  {i.filingId && (
                    <Icon
                      name="chevron-right"
                      size={15}
                      className="shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-500"
                    />
                  )}
                </>
              );
              const cls = 'group flex items-center gap-3 rounded-lg border border-slate-200/70 bg-white px-3 py-2 transition-colors';
              return (
                <li key={`${i.refType}:${i.refId}:${i.eventType}`}>
                  {i.filingId ? (
                    <Link href={filingHref(i.filingId)} className={`${cls} hover:border-slate-300 hover:bg-slate-50`}>
                      {body}
                    </Link>
                  ) : (
                    <div className={cls}>{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {items.length > shown && (
          <div className="mt-3 flex justify-center">
            <button
              type="button"
              onClick={() => setShown((n) => n + 50)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:border-slate-300 hover:text-ink"
            >
              Show more ({items.length - shown} older)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
