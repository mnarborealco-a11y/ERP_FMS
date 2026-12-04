'use client';

import Link from 'next/link';
import { ReactNode, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { callApi } from '@/lib/apiClient';
import { supabase } from '@/lib/supabaseClient';
import { useCompanyBranding } from '@/lib/useCompanyBranding';
import { assessFiling, buildInsights, sortByUrgency, useComplianceCatalog, useComplianceModules, useFilings } from '@/lib/compliance';
import { Badge, Card, EmptyState, LoadingState, PageHeader, SectionTitle, StatCard, formatDate, formatDateTime } from '@/components/ui';
import { FilingRow, InsightsPanel } from '@/components/compliance';
import { Icon } from '@/components/icons';
import type { AdminDashboard, EmployeeDashboard } from '@/types/api';

function useMatterTitles(enabled: boolean) {
  const { data } = useQuery({
    queryKey: ['matters', 'titles'],
    enabled,
    queryFn: async (): Promise<Map<string, string>> => {
      const { data, error } = await supabase.from('matters').select('matter_id, title');
      if (error) throw error;
      return new Map(data.map((m) => [m.matter_id, m.title]));
    },
    staleTime: 60_000
  });
  return (matterId: string) => data?.get(matterId) ?? matterId;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function useComplianceSummary(isAdmin: boolean) {
  const { data: catalog } = useComplianceCatalog();
  const { data: filings, isLoading } = useFilings();
  return useMemo(() => {
    const rows = (filings ?? []).map((f) => ({ f, a: assessFiling(f, catalog) }));
    const active = rows.filter((x) => x.f.status === 'IN_PROGRESS');
    return {
      loading: isLoading || !catalog,
      catalog,
      active,
      urgent: sortByUrgency([...active]),
      insights: buildInsights(filings ?? [], catalog, { isAdmin }),
      count: (s: string) => active.filter((x) => x.a.state === s).length
    };
  }, [filings, catalog, isLoading, isAdmin]);
}

export default function DashboardPage() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user?.role === 'SUPER_ADMIN') router.replace('/super-admin/companies');
  }, [user, router]);

  if (!user || user.role === 'SUPER_ADMIN') return null;
  if (user.role === 'FOUNDER_ADMIN') return <AdminDashboardView />;
  if (user.role === 'CLIENT') return <ClientDashboardView />;
  return <EmployeeDashboardView />;
}

function ClientDashboardView() {
  const { user } = useAuth();
  const s = useComplianceSummary(false);
  if (s.loading) return <LoadingState />;
  return (
    <div>
      <PageHeader icon="dashboard" title={`${greeting()}, ${user?.name || 'there'}`} subtitle="Your filings with us, and where each one stands." />
      {s.urgent.length === 0 ? (
        <EmptyState message="Nothing in progress right now." />
      ) : (
        <ul className="stagger flex flex-col gap-2">
          {s.urgent.map((x, i) => (
            <FilingRow key={x.f.id} f={x.f} a={x.a} index={i} showWorkflow workflowName={s.catalog?.[x.f.workflow]?.name} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ListCard({ title, icon, count, empty, children }: { title: string; icon: Parameters<typeof SectionTitle>[0]['icon']; count: number; empty: string; children: ReactNode }) {
  return (
    <Card>
      <SectionTitle icon={icon} count={count}>
        {title}
      </SectionTitle>
      {count === 0 ? <EmptyState icon="check-circle" message={empty} /> : <ul className="flex flex-col gap-2">{children}</ul>}
    </Card>
  );
}

function ListLink({ href, children, tone = 'default' }: { href: string; children: ReactNode; tone?: 'default' | 'red' }) {
  return (
    <li>
      <Link
        href={href}
        className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
          tone === 'red' ? 'border-red-200 bg-red-50/60 hover:bg-red-50' : 'border-slate-200 hover:bg-slate-50'
        }`}
      >
        <span className="min-w-0 truncate">{children}</span>
        <Icon name="chevron-right" size={14} className="shrink-0 text-slate-300" />
      </Link>
    </li>
  );
}

function AdminDashboardView() {
  const { user } = useAuth();
  const { data: branding } = useCompanyBranding();
  const { data: modules } = useComplianceModules();
  const legacy = !!branding?.mattersEnabled || !!branding?.tasksEnabled;
  const { data, isLoading } = useQuery({ queryKey: ['dashboard', 'admin'], queryFn: () => callApi<AdminDashboard>('dashboard_admin') });
  const matterTitle = useMatterTitles(!!branding?.mattersEnabled);
  const s = useComplianceSummary(true);
  const hasCompliance = !!modules?.length;

  if (isLoading || !data || s.loading) return <LoadingState />;

  const legacyPending = data.pendingFounderDecisions.length + data.pendingTransfers.length + data.pendingTaskPushes.length;

  return (
    <div>
      <PageHeader
        icon="dashboard"
        eyebrow={new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
        title={`${greeting()}, ${user?.name?.split(' ')[0] || 'there'}`}
        subtitle="Here's what needs attention across the firm today."
      />

      {hasCompliance && (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Open filings" value={s.active.length} icon="layers" />
            <StatCard label="Overdue" value={s.count('OVERDUE')} icon="alert" tone="red" />
            <StatCard label="Waiting for client data" value={s.count('WAITING_CLIENT')} icon="hourglass" tone="amber" />
            <StatCard label="Waiting on you" value={s.count('NEEDS_APPROVAL') + legacyPending} icon="approvals" tone="purple" />
          </div>

          <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div>
              <SectionTitle icon="sparkles" count={s.urgent.length} action={<Link href="/compliance" className="text-xs font-medium text-brand hover:underline">View all</Link>}>
                Most urgent filings
              </SectionTitle>
              {s.urgent.length === 0 ? (
                <EmptyState icon="check-circle" message="No open filings." />
              ) : (
                <ul className="stagger flex flex-col gap-2">
                  {s.urgent.slice(0, 6).map((x, i) => (
                    <FilingRow key={x.f.id} f={x.f} a={x.a} index={i} showWorkflow workflowName={s.catalog?.[x.f.workflow]?.name} />
                  ))}
                </ul>
              )}
            </div>
            <InsightsPanel insights={s.insights} />
          </div>
        </>
      )}

      {legacy && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {branding?.mattersEnabled && (
            <ListCard title="Pending founder decisions" icon="briefcase" count={data.pendingFounderDecisions.length} empty="Nothing awaiting your review.">
              {data.pendingFounderDecisions.map((c) => (
                <ListLink key={c.cycle_id} href={`/matters/${c.matter_id}`}>
                  <span className="font-medium">{matterTitle(c.matter_id)}</span> · iteration {c.founder_iteration_number} · {formatDateTime(c.submitted_at)}
                </ListLink>
              ))}
            </ListCard>
          )}
          {branding?.mattersEnabled && (
            <ListCard title="Pending transfer requests" icon="users" count={data.pendingTransfers.length} empty="No pending transfers.">
              {data.pendingTransfers.map((t) => (
                <ListLink key={t.transfer_request_id} href="/admin/approvals">
                  <span className="font-medium">{matterTitle(t.matter_id)}</span>: {t.reason}
                </ListLink>
              ))}
            </ListCard>
          )}
          {branding?.tasksEnabled && (
            <ListCard title="Task due-date push requests" icon="calendar" count={data.pendingTaskPushes.length} empty="No pending push requests.">
              {data.pendingTaskPushes.map((p) => (
                <ListLink key={p.push_request_id} href="/admin/approvals">
                  Push to {formatDate(p.requested_due_at)}: {p.reason}
                </ListLink>
              ))}
            </ListCard>
          )}
          <ListCard title="Overdue matters & tasks" icon="alert" count={data.overdueSteps.length + data.overdueTasks.length} empty="Nothing overdue.">
            {data.overdueSteps.map((st) => (
              <ListLink key={st.step_instance_id} href={`/matters/${st.matter_id}`} tone="red">
                <span className="font-medium">{matterTitle(st.matter_id)}</span> · {st.step_type.replaceAll('_', ' ').toLowerCase()} <Badge tone="red">overdue</Badge>
              </ListLink>
            ))}
            {data.overdueTasks.map((t) => (
              <ListLink key={t.task_id} href={`/tasks/${t.task_id}`} tone="red">
                <span className="font-medium">{t.title}</span> <Badge tone="red">overdue</Badge>
              </ListLink>
            ))}
          </ListCard>
        </div>
      )}
    </div>
  );
}

function EmployeeDashboardView() {
  const { user } = useAuth();
  const { data: branding } = useCompanyBranding();
  const { data: modules } = useComplianceModules();
  const { data, isLoading } = useQuery({ queryKey: ['dashboard', 'employee'], queryFn: () => callApi<EmployeeDashboard>('dashboard_employee') });
  const matterTitle = useMatterTitles(!!branding?.mattersEnabled);
  const s = useComplianceSummary(false);

  if (isLoading || !data || s.loading) return <LoadingState />;

  const myTurn = s.urgent.filter((x) => x.a.currentStep?.actor === 'EMPLOYEE');
  const dueWeek = s.active.filter((x) => x.a.daysLeft !== null && x.a.daysLeft >= 0 && x.a.daysLeft <= 7).length;

  return (
    <div>
      <PageHeader
        icon="dashboard"
        eyebrow={new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
        title={`${greeting()}, ${user?.name?.split(' ')[0] || 'there'}`}
        subtitle={myTurn.length ? `You have ${myTurn.length} filing${myTurn.length === 1 ? '' : 's'} waiting on you. Most urgent first.` : 'You’re all caught up.'}
      />

      {!!modules?.length && (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Your turn" value={myTurn.length} icon="user" />
            <StatCard label="Overdue" value={s.count('OVERDUE')} icon="alert" tone="red" />
            <StatCard label="Due in 7 days" value={dueWeek} icon="clock" tone="amber" />
            <StatCard label="Waiting for client data" value={s.count('WAITING_CLIENT')} icon="hourglass" tone="slate" hint="Doesn’t count against you" />
          </div>
          <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div>
              <SectionTitle icon="sparkles" count={myTurn.length}>
                Your next actions
              </SectionTitle>
              {myTurn.length === 0 ? (
                <EmptyState icon="check-circle" message="Nothing needs you right now." />
              ) : (
                <ul className="stagger flex flex-col gap-2">
                  {myTurn.slice(0, 8).map((x, i) => (
                    <FilingRow key={x.f.id} f={x.f} a={x.a} index={i} showWorkflow workflowName={s.catalog?.[x.f.workflow]?.name} />
                  ))}
                </ul>
              )}
            </div>
            <InsightsPanel insights={s.insights} />
          </div>
        </>
      )}

      {(branding?.mattersEnabled || branding?.tasksEnabled) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {branding?.mattersEnabled && (
            <ListCard title="Matters needing action" icon="briefcase" count={data.myMattersNeedingAction.length} empty="Nothing needs your action right now.">
              {data.myMattersNeedingAction.map((m) => (
                <ListLink key={m.matter_id} href={`/matters/${m.matter_id}`}>
                  <span className="font-medium">{m.title}</span> · {m.current_step.replaceAll('_', ' ').toLowerCase()}
                </ListLink>
              ))}
            </ListCard>
          )}
          {branding?.tasksEnabled && (
            <ListCard title="Open tasks" icon="tasks" count={data.myOpenTasks.length} empty="No open tasks.">
              {data.myOpenTasks.map((t) => (
                <ListLink key={t.task_id} href={`/tasks/${t.task_id}`}>
                  <span className="font-medium">{t.title}</span> · due {formatDate(t.due_at)}
                </ListLink>
              ))}
            </ListCard>
          )}
          <ListCard
            title="Pending requests"
            icon="approvals"
            count={data.myPendingRequests.transfers.length + data.myPendingRequests.taskPushes.length}
            empty="No pending requests."
          >
            {data.myPendingRequests.transfers.map((t) => (
              <ListLink key={t.transfer_request_id} href={`/matters/${t.matter_id}`}>
                Transfer of {matterTitle(t.matter_id)} <Badge tone="amber">pending</Badge>
              </ListLink>
            ))}
            {data.myPendingRequests.taskPushes.map((p) => (
              <ListLink key={p.push_request_id} href={`/tasks/${p.task_id}`}>
                Push due date to {formatDate(p.requested_due_at)} <Badge tone="amber">pending</Badge>
              </ListLink>
            ))}
          </ListCard>
          <ListCard title="Overdue matters & tasks" icon="alert" count={data.myOverdueItems.steps.length + data.myOverdueItems.tasks.length} empty="Nothing overdue. Nice work.">
            {data.myOverdueItems.steps.map((st) => (
              <ListLink key={st.step_instance_id} href={`/matters/${st.matter_id}`} tone="red">
                <span className="font-medium">{matterTitle(st.matter_id)}</span> · {st.step_type.replaceAll('_', ' ').toLowerCase()}
              </ListLink>
            ))}
            {data.myOverdueItems.tasks.map((t) => (
              <ListLink key={t.task_id} href={`/tasks/${t.task_id}`} tone="red">
                <span className="font-medium">{t.title}</span>
              </ListLink>
            ))}
          </ListCard>
        </div>
      )}
    </div>
  );
}
