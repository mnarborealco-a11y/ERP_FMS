import { useQuery } from '@tanstack/react-query';
import { callApi } from './apiClient';
import type { ComplianceCatalog, ComplianceWorkflow, Role } from '@/types/api';

export interface ScorePerson {
  id: string;
  name: string;
  total: number;
  period: number;
  previous: number;
  weekly: number[];
  bySource: Record<string, number>;
  doneWithTarget: number;
  onTime: number;
  lateNow: number;
}

export interface ScoreOverview {
  days: number;
  weekStart: string;
  people: ScorePerson[];
}

export interface ScoreItem {
  refType: string;
  refId: string;
  filingId: string | null;
  source: string;
  eventType: string;
  description: string | null;
  points: number;
  first: string;
  last: string;
}

export interface LateNowItem {
  filingId: string;
  workflow: ComplianceWorkflow;
  client: string;
  period: string;
  step: string;
  plannedAt: string;
}

export interface ScoreDetail {
  id: string;
  name: string;
  role: Role;
  status: string;
  days: number;
  weekStart: string;
  total: number;
  period: number;
  previous: number;
  weekly: number[];
  bySource: Record<string, number>;
  onTime: { done: number; onTime: number };
  lateNow: LateNowItem[];
  items: ScoreItem[];
}

/** Scores are stored as positive penalty counts but shown negative: each late working day costs a point. */
export function fmtScore(points: number): string {
  return points ? `-${points}` : '0';
}

export const SCORE_WINDOWS = [
  { value: 7, label: '1 week' },
  { value: 14, label: '2 weeks' },
  { value: 30, label: '30 days' },
  { value: 90, label: '90 days' },
  { value: 0, label: 'This FY' }
] as const;

/** Days since 1 April (Indian financial year start), for the "This FY" window. */
export function fyDays(now: Date): number {
  const fyStartYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return Math.max(1, Math.ceil((now.getTime() - new Date(fyStartYear, 3, 1).getTime()) / 86_400_000));
}

export function useScoreOverview(role: Role, days: number) {
  return useQuery({
    queryKey: ['scoring', 'overview', role, days],
    queryFn: () => callApi<ScoreOverview>('scoring_overview', { p_role: role, p_days: days })
  });
}

export function useScorePerson(personId: string | null, days: number) {
  return useQuery({
    queryKey: ['scoring', 'person', personId ?? 'me', days],
    queryFn: () => callApi<ScoreDetail>('scoring_person', { p_person_id: personId, p_days: days })
  });
}

export const SOURCE_COLORS: Record<string, string> = {
  GSTR1: '#0ea5e9',
  GSTR3B: '#6366f1',
  TDS_SALARIED: '#8b5cf6',
  TDS_NON_SALARIED: '#d946ef',
  ADVANCE_TAX: '#f59e0b',
  ACCOUNTING: '#10b981',
  MATTERS: '#64748b',
  TASKS: '#94a3b8',
  OTHER: '#cbd5e1'
};

export function sourceLabel(source: string, catalog: ComplianceCatalog | undefined): string {
  if (source === 'MATTERS') return 'Matters';
  if (source === 'TASKS') return 'Tasks';
  if (source === 'OTHER' || source === 'COMPLIANCE') return 'Other';
  return catalog?.[source as ComplianceWorkflow]?.name ?? source;
}

/** Share of steps with a target that were finished on or before it; null when there's nothing to judge. */
export function onTimeRate(done: number, onTime: number): number | null {
  return done > 0 ? Math.round((onTime / done) * 100) : null;
}

export type TrendDirection = 'better' | 'worse' | 'same' | 'new';

/** Penalty points: fewer than the previous window is better. */
export function trend(period: number, previous: number): { direction: TrendDirection; pct: number | null } {
  if (period === previous) return { direction: 'same', pct: 0 };
  if (previous === 0) return { direction: 'new', pct: null };
  const pct = Math.round(((period - previous) / previous) * 100);
  return { direction: period < previous ? 'better' : 'worse', pct: Math.abs(pct) };
}
