import { useQuery } from '@tanstack/react-query';
import { supabase } from './supabaseClient';
import { callApi } from './apiClient';
import { useAuth } from './auth';
import type { IconName } from '@/components/icons';
import type { BadgeTone } from '@/components/ui';
import type {
  CatalogOption,
  CatalogStep,
  ComplianceCatalog,
  ComplianceCompanyModule,
  ComplianceFilingOverview,
  ComplianceFilingStep,
  ComplianceWorkflow
} from '@/types/api';

export interface ModuleMeta {
  workflow: ComplianceWorkflow;
  slug: string;
  icon: IconName;
  accent: string;
}

// Display order + routing. Step definitions live in compliance_catalog().
export const MODULES: ModuleMeta[] = [
  {
    workflow: 'GSTR1',
    slug: 'gstr1',
    icon: 'receipt',
    accent: 'from-sky-500 to-brand'
  },
  {
    workflow: 'GSTR3B',
    slug: 'gstr3b',
    icon: 'file-text',
    accent: 'from-brand to-indigo-500'
  },
  {
    workflow: 'TDS_SALARIED',
    slug: 'tds-salaried',
    icon: 'users',
    accent: 'from-violet-500 to-fuchsia-500'
  },
  {
    workflow: 'TDS_NON_SALARIED',
    slug: 'tds-non-salaried',
    icon: 'briefcase',
    accent: 'from-fuchsia-500 to-rose-500'
  },
  {
    workflow: 'ADVANCE_TAX',
    slug: 'advance-tax',
    icon: 'landmark',
    accent: 'from-amber-500 to-orange-500'
  },
  {
    workflow: 'ACCOUNTING',
    slug: 'accounting',
    icon: 'book',
    accent: 'from-emerald-500 to-teal-500'
  }
];

export const moduleBySlug = (slug: string) => MODULES.find((m) => m.slug === slug);
export const moduleByWorkflow = (w: ComplianceWorkflow) => MODULES.find((m) => m.workflow === w)!;

export function useComplianceCatalog() {
  return useQuery({
    queryKey: ['compliance', 'catalog'],
    queryFn: () => callApi<ComplianceCatalog>('compliance_catalog'),
    staleTime: Infinity
  });
}

export function useComplianceModules() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['compliance', 'modules', user?.companyId],
    enabled: !!user?.companyId,
    queryFn: async (): Promise<ComplianceCompanyModule[]> => {
      const { data, error } = await supabase.from('compliance_company_modules').select('*').eq('enabled', true);
      if (error) throw error;
      const order = MODULES.map((m) => m.workflow);
      return (data ?? []).sort((a, b) => order.indexOf(a.workflow) - order.indexOf(b.workflow));
    },
    staleTime: 60_000
  });
}

export function useFilings(workflow?: ComplianceWorkflow) {
  return useQuery({
    queryKey: ['compliance', 'filings', workflow ?? 'all'],
    queryFn: async (): Promise<ComplianceFilingOverview[]> => {
      // PostgREST caps a response at 1000 rows and a year of filings is more, so count first and fetch the pages in parallel.
      const PAGE = 1000;
      const base = () => {
        const q = supabase.from('compliance_filings_overview');
        return workflow ? q.select('*').eq('workflow', workflow) : q.select('*');
      };
      let countQ = supabase.from('compliance_filings').select('id', { count: 'exact', head: true });
      if (workflow) countQ = countQ.eq('workflow', workflow);
      const { count, error: countError } = await countQ;
      if (countError) throw countError;
      const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
      const results = await Promise.all(
        Array.from({ length: pages }, (_, p) => base().order('due_at', { ascending: true }).order('id').range(p * PAGE, p * PAGE + PAGE - 1))
      );
      const out: ComplianceFilingOverview[] = [];
      for (const { data, error } of results) {
        if (error) throw error;
        out.push(...((data ?? []) as ComplianceFilingOverview[]));
      }
      return out;
    }
  });
}

export function useFilingSteps(filingId: string) {
  return useQuery({
    queryKey: ['compliance', 'filing-steps', filingId],
    queryFn: async (): Promise<ComplianceFilingStep[]> => {
      const { data, error } = await supabase.from('compliance_filing_steps').select('*').eq('filing_id', filingId).order('started_at');
      if (error) throw error;
      return data ?? [];
    }
  });
}

// ---- Intelligence -----------------------------------------------------------

export type FilingState =
  'OVERDUE' | 'WAITING_CLIENT' | 'NEEDS_APPROVAL' | 'AT_RISK' | 'ON_TRACK' | 'DONE_ON_TIME' | 'DONE_LATE' | 'NOT_APPLICABLE' | 'CANCELLED';

export const STATE_META: Record<FilingState, { label: string; tone: BadgeTone; icon: IconName; rank: number }> = {
  OVERDUE: { label: 'Overdue', tone: 'red', icon: 'alert', rank: 0 },
  WAITING_CLIENT: {
    label: 'Waiting for client data',
    tone: 'amber',
    icon: 'hourglass',
    rank: 1
  },
  AT_RISK: { label: 'At risk', tone: 'amber', icon: 'clock', rank: 2 },
  NEEDS_APPROVAL: {
    label: 'Waiting on admin',
    tone: 'purple',
    icon: 'shield',
    rank: 3
  },
  ON_TRACK: { label: 'On track', tone: 'green', icon: 'check-circle', rank: 4 },
  DONE_ON_TIME: {
    label: 'Filed on time',
    tone: 'green',
    icon: 'check',
    rank: 5
  },
  DONE_LATE: { label: 'Filed late', tone: 'red', icon: 'check', rank: 6 },
  NOT_APPLICABLE: {
    label: 'Not applicable',
    tone: 'slate',
    icon: 'x',
    rank: 7
  },
  CANCELLED: { label: 'Cancelled', tone: 'slate', icon: 'x', rank: 8 }
};

/** The option picked on a filing's CHOICE step (e.g. GSTR1 "Nil filing"). */
export function variantOption(steps: CatalogStep[], variant: string | null | undefined): CatalogOption | undefined {
  if (!variant) return undefined;
  return steps.find((s) => s.kind === 'CHOICE' && s.dataMarker)?.options?.find((o) => o.value === variant);
}

/** Short chip label for non-standard months; nothing for a normal month. */
export function variantChip(steps: CatalogStep[], variant: string | null | undefined): string | null {
  if (!variant || variant === 'YES') return null;
  return variantOption(steps, variant)?.label ?? null;
}

export interface FilingAssessment {
  state: FilingState;
  steps: CatalogStep[];
  stepIndex: number;
  progress: number;
  currentStep: CatalogStep | null;
  deadline: string | null;
  deadlineLabel: string;
  daysLeft: number | null;
  clientLateDays: number;
  detail: string;
}

const DAY = 86_400_000;

export interface FilingPeriod {
  is_quarter_end: boolean | null;
  period_end: string | null;
}

/** Whether a step runs in this filing's period at all (quarter-end only / specific months only). */
export function stepInPeriod(step: CatalogStep, period: FilingPeriod): boolean {
  if (step.quarterOnly && !period.is_quarter_end) return false;
  if (step.onlyMonths && !step.onlyMonths.includes(Number(period.period_end?.slice(5, 7)))) return false;
  return true;
}

/** Mirrors compliance_step_applies() in Postgres: period rules, plus the chosen option's skip/endAfter. */
export function stepApplies(steps: CatalogStep[], key: string, period: FilingPeriod, variant: string | null | undefined): boolean {
  const idx = steps.findIndex((s) => s.key === key);
  const step = steps[idx];
  if (!step || !stepInPeriod(step, period)) return false;
  const opt = variantOption(steps, variant);
  if (opt?.skip?.includes(key)) return false;
  if (opt?.endAfter && idx > steps.findIndex((s) => s.key === opt.endAfter)) return false;
  if (opt?.close && idx > steps.findIndex((s) => s.kind === 'CHOICE' && s.dataMarker)) return false;
  return true;
}

export function applicableSteps(steps: CatalogStep[], period: FilingPeriod, currentKey: string | null, variant?: string | null): CatalogStep[] {
  return steps.filter((s) => stepApplies(steps, s.key, period, variant) && (!s.conditional || s.key === currentKey));
}

const ordinal = (n: number) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Plain-English version of a step's target rule, for the "How X runs" panel. */
export function planHint(s: CatalogStep, steps: CatalogStep[] = []): string | null {
  // Accounting's data step is "work started", not client data.
  const dataWord = steps.some((x) => x.dataMarker && x.dataLabel) ? 'work starts' : 'data';
  const days = (n: number) => `${n} working day${n === 1 ? '' : 's'}`;
  switch (s.plan) {
    case 'DATA_PLUS_2_WORKING_DAYS':
      return `${days(s.planDays ?? 2)} after ${s.planAfterStep ? `${dataWord} / the previous step` : dataWord}${
        s.planNoCap ? '' : s.planLateData === 'FULL_DAYS' ? ', but no later than the filing deadline (full 2 days if data comes after it)' : ', but no later than the filing deadline'
      }`;
    case 'AFTER_PREV_DAYS':
      return `${days(s.planDays ?? 2)} after the previous step`;
    case 'AFTER_PREV_HOURS': {
      const h = s.planHours ?? 1;
      return `${h < 1 ? `${h * 60} min` : `${h} office hour${h === 1 ? '' : 's'}`} after the previous step${s.planCapDay ? `, by the ${ordinal(s.planCapDay)} at the latest` : ''}`;
    }
    case 'DAY_OF_MONTH':
      return s.planBase === 'RETURN'
        ? `${ordinal(s.planDay ?? 1)} of the ${s.planMonthOffset ? 'month after the return month' : 'return month'}`
        : `${ordinal(s.planDay ?? 1)} of the month`;
    default:
      return null;
  }
}

export function stepScopeHint(s: CatalogStep): string | null {
  if (s.onlyMonths) return `${s.onlyMonths.map((m) => MONTHS[m - 1]).join(', ')} period only`;
  if (s.quarterOnly) return 'quarter-end months';
  return null;
}

export function daysUntil(iso: string | null | undefined, now = Date.now()): number | null {
  return iso ? Math.ceil((new Date(iso).getTime() - now) / DAY) : null;
}

export function relativeDays(days: number | null): string {
  if (days === null) return 'No deadline';
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  if (days > 0) return `Due in ${days} days`;
  if (days === -1) return '1 day overdue';
  return `${-days} days overdue`;
}

export function assessFiling(f: ComplianceFilingOverview, catalog: ComplianceCatalog | undefined, now = Date.now()): FilingAssessment {
  const allSteps = catalog?.[f.workflow]?.steps ?? [];
  const steps = applicableSteps(allSteps, f, f.current_step, f.variant);
  const idx = f.current_step ? steps.findIndex((s) => s.key === f.current_step) : steps.length;
  const stepIndex = Math.max(0, idx);
  const currentStep = f.current_step ? (steps[stepIndex] ?? null) : null;
  const done = f.status === 'COMPLETED';
  const progress = done ? 100 : steps.length ? Math.round((stepIndex / steps.length) * 100) : 0;

  // The deadline that matters now is the next milestone still ahead of the
  // current step (TDS quarter-end months have two: payment, then return).
  // A step with its own target (e.g. "calc sheet within 2 working days of
  // data") takes priority; otherwise the next filing-level milestone ahead.
  const upcoming = steps.slice(stepIndex).find((s) => s.milestone && s.milestone !== 'STEP');
  const useReturn = upcoming?.milestone === 'RETURN';
  const stepTarget = !done && f.current_planned_at ? f.current_planned_at : null;
  const deadline = stepTarget ?? (useReturn ? f.effective_return_due_at : f.effective_due_at);
  const deadlineLabel = stepTarget
    ? (currentStep?.milestoneLabel ?? 'Step target')
    : ((useReturn ? 'Return' : upcoming?.milestoneLabel) ?? steps.find((s) => s.milestone)?.milestoneLabel ?? 'Deadline');
  const daysLeft = deadline ? Math.ceil((new Date(deadline).getTime() - now) / DAY) : null;
  const clientLateDays = f.client_delay_days ?? 0;
  const remaining = steps.length - stepIndex;

  let state: FilingState;
  let detail: string;
  if (f.status === 'CANCELLED') {
    state = 'CANCELLED';
    detail = 'Cancelled';
  } else if (done && variantOption(allSteps, f.variant)?.close) {
    state = 'NOT_APPLICABLE';
    detail = 'Nothing to file this period';
  } else if (done) {
    // Workflows with only step targets (Accounting) have no filing-level deadline to be late against.
    const filingDeadlineApplies = !variantOption(allSteps, f.variant)?.endAfter && allSteps.some((s) => s.milestone && s.milestone !== 'STEP');
    const late = filingDeadlineApplies && f.effective_due_at && f.completed_at && new Date(f.completed_at) > new Date(f.effective_due_at);
    state = late ? 'DONE_LATE' : 'DONE_ON_TIME';
    detail = `Completed ${new Date(f.completed_at ?? f.updated_at ?? f.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}`;
  } else if (currentStep?.dataMarker && currentStep.actor === 'ADMIN' && !f.data_received_at) {
    // The admin-only "data received?" step: it's held up by the client, and an admin ticks it once the data arrives.
    // Comes before Overdue: the employee's deadline moves out with the client's delay.
    state = 'WAITING_CLIENT';
    detail =
      clientLateDays > 0
        ? `Client is ${clientLateDays} working day${clientLateDays === 1 ? '' : 's'} late with data. An admin marks it received; the deadline shifts with it.`
        : 'Waiting for the client’s data. An admin marks it received.';
  } else if (daysLeft !== null && daysLeft < 0) {
    state = 'OVERDUE';
    detail = `${deadlineLabel} ${relativeDays(daysLeft).toLowerCase()}`;
  } else if (currentStep?.actor === 'ADMIN') {
    state = 'NEEDS_APPROVAL';
    detail = `Waiting on admin: ${currentStep.label.toLowerCase()}`;
  } else if (daysLeft !== null && (stepTarget ? daysLeft <= 0 : daysLeft <= 2 || daysLeft < remaining / 2)) {
    state = 'AT_RISK';
    detail = stepTarget ? `${deadlineLabel} target is today` : `${remaining} step${remaining === 1 ? '' : 's'} left, ${relativeDays(daysLeft).toLowerCase()}`;
  } else {
    state = 'ON_TRACK';
    detail = relativeDays(daysLeft);
  }

  return {
    state,
    steps,
    stepIndex,
    progress,
    currentStep,
    deadline,
    deadlineLabel,
    daysLeft,
    clientLateDays,
    detail
  };
}

export interface Insight {
  tone: 'red' | 'amber' | 'purple' | 'green' | 'blue';
  icon: IconName;
  text: string;
  href?: string;
}

export function buildInsights(filings: ComplianceFilingOverview[], catalog: ComplianceCatalog | undefined, opts: { isAdmin: boolean }): Insight[] {
  const active = filings.filter((f) => f.status === 'IN_PROGRESS').map((f) => ({ f, a: assessFiling(f, catalog) }));
  const out: Insight[] = [];
  const name = (w: ComplianceWorkflow) => catalog?.[w]?.name ?? w;
  const link = (f: ComplianceFilingOverview) => `/compliance/filing/${encodeURIComponent(f.id)}`;

  const overdue = active.filter((x) => x.a.state === 'OVERDUE').sort((x, y) => (x.a.daysLeft ?? 0) - (y.a.daysLeft ?? 0));
  if (overdue.length) {
    const worst = overdue[0];
    out.push({
      tone: 'red',
      icon: 'alert',
      text: `${overdue.length} filing${overdue.length === 1 ? ' is' : 's are'} overdue. Oldest: ${worst.f.client_name} · ${name(worst.f.workflow)} (${relativeDays(worst.a.daysLeft).toLowerCase()}).`,
      href: link(worst.f)
    });
  }

  const soon = active.filter((x) => x.a.daysLeft !== null && x.a.daysLeft >= 0 && x.a.daysLeft <= 3 && x.a.state !== 'WAITING_CLIENT');
  if (soon.length) {
    out.push({
      tone: 'amber',
      icon: 'clock',
      text: `${soon.length} filing${soon.length === 1 ? '' : 's'} due in the next 3 days. Prioritise these today.`
    });
  }

  const waiting = active.filter((x) => x.a.state === 'WAITING_CLIENT').sort((x, y) => y.a.clientLateDays - x.a.clientLateDays);
  if (waiting.length) {
    const w = waiting[0];
    out.push({
      tone: 'amber',
      icon: 'hourglass',
      text: w.a.clientLateDays > 0
        ? `${waiting.length} filing${waiting.length === 1 ? ' is' : 's are'} waiting for client data. ${w.f.client_name} is ${w.a.clientLateDays} working days late, and it counts against them, not your team.`
        : `${waiting.length} filing${waiting.length === 1 ? ' is' : 's are'} waiting for client data. An admin marks each one received from Approvals.`,
      href: link(w.f)
    });
  }

  const approvals = active.filter((x) => x.a.currentStep?.actor === 'ADMIN' && !x.a.currentStep.dataMarker);
  if (approvals.length && opts.isAdmin) {
    out.push({
      tone: 'purple',
      icon: 'approvals',
      text: `${approvals.length} filing${approvals.length === 1 ? ' is' : 's are'} waiting on an admin step (e.g. a rectification check).`,
      href: '/admin/approvals'
    });
  }

  if (opts.isAdmin && active.length >= 3) {
    const byPerson = new Map<string, number>();
    active.forEach((x) => x.f.assignee_name && byPerson.set(x.f.assignee_name, (byPerson.get(x.f.assignee_name) ?? 0) + 1));
    const sorted = [...byPerson.entries()].sort((a, b) => b[1] - a[1]);
    if (sorted.length > 1 && sorted[0][1] >= 2 * sorted[sorted.length - 1][1] && sorted[0][1] >= 3) {
      out.push({
        tone: 'blue',
        icon: 'users',
        text: `${sorted[0][0]} carries ${sorted[0][1]} open filings, the heaviest load on the team. Consider rebalancing.`
      });
    }
  }

  const done = filings.filter((f) => f.status === 'COMPLETED');
  if (done.length >= 2) {
    const onTime = done.filter((f) => assessFiling(f, catalog).state === 'DONE_ON_TIME').length;
    const pct = Math.round((onTime / done.length) * 100);
    out.push({
      tone: pct >= 80 ? 'green' : 'amber',
      icon: 'trophy',
      text: `${pct}% of completed filings were on time (${onTime} of ${done.length}).`
    });
  }

  if (!out.length) {
    out.push({
      tone: 'green',
      icon: 'sparkles',
      text: active.length ? 'Everything is on track. Nothing needs attention right now.' : 'No open filings right now.'
    });
  }
  return out;
}

export function sortByUrgency(rows: { f: ComplianceFilingOverview; a: FilingAssessment }[]) {
  return rows.sort((x, y) => STATE_META[x.a.state].rank - STATE_META[y.a.state].rank || (x.a.daysLeft ?? 9999) - (y.a.daysLeft ?? 9999));
}

export function filingHref(id: string) {
  return `/compliance/filing/${encodeURIComponent(id)}`;
}
