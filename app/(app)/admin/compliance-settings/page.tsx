'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { callApi } from '@/lib/apiClient';
import { isApiError } from '@/lib/auth';
import { supabase } from '@/lib/supabaseClient';
import { useClients } from '@/lib/useClients';
import { useEmployees } from '@/lib/useEmployees';
import { MODULES, moduleByWorkflow, useComplianceCatalog, useComplianceModules } from '@/lib/compliance';
import { Avatar, Badge, Button, Card, EmptyState, ErrorBanner, Input, LoadingState, PageHeader, SectionTitle, Select, useToast } from '@/components/ui';
import { Icon } from '@/components/icons';
import type {
  ComplianceCatalog,
  ComplianceClientProfile,
  ComplianceClientWorkflow,
  ComplianceCompanyModule,
  ComplianceWorkflow,
  EmployeeSummary,
  GstFrequency
} from '@/types/api';

function useClientSettings() {
  return useQuery({
    queryKey: ['compliance', 'client-settings'],
    queryFn: async () => {
      const [profiles, workflows] = await Promise.all([
        supabase.from('compliance_client_profiles').select('*'),
        supabase.from('compliance_client_workflows').select('*')
      ]);
      if (profiles.error) throw profiles.error;
      if (workflows.error) throw workflows.error;
      return { profiles: profiles.data as ComplianceClientProfile[], workflows: workflows.data as ComplianceClientWorkflow[] };
    }
  });
}

export default function ComplianceSettingsPage() {
  const { data: catalog } = useComplianceCatalog();
  const { data: modules, isLoading: modulesLoading } = useComplianceModules();
  const { data: clients, isLoading: clientsLoading } = useClients();
  const { data: employees } = useEmployees();
  const { data: settings, isLoading } = useClientSettings();
  const [query, setQuery] = useState('');
  const [openClient, setOpenClient] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const toast = useToast();

  const runNow = useMutation({
    mutationFn: () => callApi<number>('compliance_run_generator'),
    onSuccess: (n) => {
      queryClient.invalidateQueries({ queryKey: ['compliance'] });
      toast(n ? `${n} filing${n === 1 ? '' : 's'} created` : 'Everything is already up to date', n ? 'success' : 'info');
    },
    onError: (err) => toast(isApiError(err) ? err.message : 'Something went wrong.', 'error')
  });

  if (isLoading || modulesLoading || clientsLoading || !catalog) return <LoadingState />;

  const q = query.trim().toLowerCase();
  const visibleClients = (clients ?? []).filter((c) => !q || c.name.toLowerCase().includes(q));
  const enabledCount = (clientId: string) => settings?.workflows.filter((w) => w.client_id === clientId && w.enabled).length ?? 0;

  return (
    <div>
      <PageHeader
        icon="settings"
        eyebrow="Compliance"
        title="Compliance settings"
        subtitle="Choose which filings each client needs, who handles them, and their due days. Filings are created automatically from this."
        actions={
          <Button variant="secondary" icon="refresh" loading={runNow.isPending} onClick={() => runNow.mutate()}>
            Create due filings now
          </Button>
        }
      />

      <SectionTitle icon="calendar">Auto-creation day</SectionTitle>
      <p className="-mt-1 mb-3 text-xs text-slate-500">
        On this day of each month, every enabled client gets its filing for the period that&apos;s due. Filings already past their due date are never auto-created; add those
        by hand from the module page. Daily workflows (Accounting) aren&apos;t auto-created: employees log each work day from the module page.
      </p>
      <div className="stagger mb-8 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {(modules ?? []).filter((m) => !catalog?.[m.workflow]?.daily).map((m, i) => (
          <div key={m.workflow} style={{ ['--i' as string]: i }}>
            <ModuleDayCard module={m} catalog={catalog} />
          </div>
        ))}
      </div>

      <SectionTitle icon="users" count={clients?.length ?? 0}>
        Clients
      </SectionTitle>
      <div className="relative mb-3 max-w-xs">
        <Icon name="search" size={15} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-slate-400" />
        <Input placeholder="Search clients…" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-8" />
      </div>
      {visibleClients.length === 0 ? (
        <EmptyState icon="users" message={clients?.length ? 'No clients match.' : 'No clients yet. Add clients from Admin › Users.'} />
      ) : (
        <ul className="stagger flex flex-col gap-2">
          {visibleClients.map((c, i) => {
            const open = openClient === c.userId;
            const count = enabledCount(c.userId);
            const profile = settings?.profiles.find((p) => p.client_id === c.userId);
            return (
              <li key={c.userId} style={{ ['--i' as string]: i }} className={`overflow-hidden rounded-xl border bg-white transition-shadow ${open ? 'border-brand/40 shadow-[0_10px_30px_-16px_rgba(84,122,253,0.5)]' : 'border-slate-200/70'}`}>
                <button type="button" onClick={() => setOpenClient(open ? null : c.userId)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50/60">
                  <Avatar name={c.name} size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-ink">{c.name}</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {count === 0 ? (
                        <span className="text-xs text-slate-400">No filings set up</span>
                      ) : (
                        settings?.workflows
                          .filter((w) => w.client_id === c.userId && w.enabled)
                          .map((w) => (
                            <Badge key={w.workflow} tone="blue">
                              {catalog[w.workflow]?.name}
                            </Badge>
                          ))
                      )}
                      {profile && (modules ?? []).some((m) => m.workflow === 'GSTR1' || m.workflow === 'GSTR3B') && count > 0 && (
                        <Badge>{profile.gst_frequency === 'QUARTERLY' ? 'GST quarterly' : 'GST monthly'}</Badge>
                      )}
                    </div>
                  </div>
                  <Icon name="chevron-down" size={16} className={`text-slate-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
                </button>
                {open && (
                  <ClientEditor
                    key={c.userId}
                    clientId={c.userId}
                    catalog={catalog}
                    modules={modules ?? []}
                    employees={employees ?? []}
                    profile={profile}
                    rows={settings?.workflows.filter((w) => w.client_id === c.userId) ?? []}
                    onSaved={() => setOpenClient(null)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function ModuleDayCard({ module, catalog }: { module: ComplianceCompanyModule; catalog: ComplianceCatalog }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [day, setDay] = useState(String(module.create_day));
  const meta = moduleByWorkflow(module.workflow);
  const save = useMutation({
    mutationFn: () => callApi<{ generated: number }>('compliance_module_save', { p_workflow: module.workflow, p_create_day: Number(day) }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['compliance'] });
      toast(`${catalog[module.workflow]?.name} filings now created on day ${day}${res.generated ? ` · ${res.generated} created` : ''}`);
    },
    onError: (err) => toast(isApiError(err) ? err.message : 'Something went wrong.', 'error')
  });
  return (
    <Card className="!p-4" interactive>
      <div className="flex items-center gap-3">
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br ${meta.accent} text-white`}>
          <Icon name={meta.icon} size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-ink">{catalog[module.workflow]?.name}</div>
          <div className="truncate text-xs text-slate-500">{catalog[module.workflow]?.cadence}</div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Day</span>
          <Input type="number" min={1} max={28} value={day} onChange={(e) => setDay(e.target.value)} className="!w-16 text-center" />
          <Button variant="secondary" loading={save.isPending} disabled={Number(day) === module.create_day || !day} onClick={() => save.mutate()}>
            Save
          </Button>
        </div>
      </div>
    </Card>
  );
}

interface Draft {
  workflow: ComplianceWorkflow;
  enabled: boolean;
  assignedTo: string;
  dueDay: string;
  dataDueDay: string;
}

function ClientEditor({
  clientId,
  catalog,
  modules,
  employees,
  profile,
  rows,
  onSaved
}: {
  clientId: string;
  catalog: ComplianceCatalog;
  modules: ComplianceCompanyModule[];
  employees: EmployeeSummary[];
  profile: ComplianceClientProfile | undefined;
  rows: ComplianceClientWorkflow[];
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [frequency, setFrequency] = useState<GstFrequency>(profile?.gst_frequency ?? 'MONTHLY');
  const [drafts, setDrafts] = useState<Draft[]>(() =>
    MODULES.filter((m) => modules.some((x) => x.workflow === m.workflow)).map((m) => {
      const r = rows.find((x) => x.workflow === m.workflow);
      return {
        workflow: m.workflow,
        enabled: r?.enabled ?? false,
        assignedTo: r?.assigned_to ?? '',
        dueDay: r?.due_day ? String(r.due_day) : '',
        dataDueDay: r?.data_due_day ? String(r.data_due_day) : ''
      };
    })
  );
  const [error, setError] = useState<string | null>(null);
  const hasGst = drafts.some((d) => catalog[d.workflow]?.usesGstFrequency);

  const update = (w: ComplianceWorkflow, patch: Partial<Draft>) => setDrafts((ds) => ds.map((d) => (d.workflow === w ? { ...d, ...patch } : d)));

  const save = useMutation({
    mutationFn: () =>
      callApi<{ generated: number }>('compliance_client_settings_save', {
        p_client_id: clientId,
        p_gst_frequency: frequency,
        p_workflows: drafts.map((d) => ({ workflow: d.workflow, enabled: d.enabled, assignedTo: d.assignedTo || null, dueDay: d.dueDay || null, dataDueDay: d.dataDueDay || null }))
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['compliance'] });
      toast(res.generated ? `Saved · ${res.generated} filing${res.generated === 1 ? '' : 's'} created` : 'Client settings saved');
      onSaved();
    },
    onError: (err) => setError(isApiError(err) ? err.message : 'Something went wrong.')
  });

  return (
    <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-4 animate-fade-in">
      {hasGst && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium text-slate-600">GST filing frequency</span>
          <div className="inline-flex rounded-lg bg-white p-1 ring-1 ring-slate-200">
            {(['MONTHLY', 'QUARTERLY'] as GstFrequency[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFrequency(f)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-all ${frequency === f ? 'bg-brand text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                {f === 'MONTHLY' ? 'Monthly' : 'Quarterly (QRMP)'}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-slate-400">Applies to both GSTR1 and GSTR3B.</span>
        </div>
      )}

      <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_7rem_7rem] gap-3 px-1 pb-1 text-[11px] font-medium tracking-wide text-slate-400 uppercase md:grid">
        <span>Filing</span>
        <span>Assigned employee</span>
        <span>Due day</span>
        <span>Client data by</span>
      </div>
      <div className="flex flex-col gap-2">
        {drafts.map((d) => {
          const def = catalog[d.workflow];
          const meta = moduleByWorkflow(d.workflow);
          const defaultDue = def?.defaultDueDay?.[def.usesGstFrequency ? frequency : 'MONTHLY'];
          return (
            <div
              key={d.workflow}
              className={`grid grid-cols-1 items-center gap-3 rounded-lg border bg-white px-3 py-2.5 transition-opacity md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_7rem_7rem] ${
                d.enabled ? 'border-slate-200' : 'border-transparent opacity-60'
              }`}
            >
              <label className="flex cursor-pointer items-center gap-2.5">
                <Switch checked={d.enabled} onChange={(v) => update(d.workflow, { enabled: v })} />
                <Icon name={meta.icon} size={15} className="text-slate-400" />
                <span className="text-sm font-medium text-ink">{def?.name}</span>
              </label>
              <Select disabled={!d.enabled} value={d.assignedTo} onChange={(e) => update(d.workflow, { assignedTo: e.target.value })}>
                <option value="">Select employee…</option>
                {employees.map((e) => (
                  <option key={e.userId} value={e.userId}>
                    {e.name}
                  </option>
                ))}
              </Select>
              {def?.dueDayConfigurable ? (
                <Input
                  type="number"
                  min={1}
                  max={31}
                  disabled={!d.enabled}
                  placeholder={defaultDue ? `${defaultDue} (default)` : 'Required'}
                  value={d.dueDay}
                  onChange={(e) => update(d.workflow, { dueDay: e.target.value })}
                />
              ) : (
                <span className="text-[11px] leading-tight text-slate-400" title={def?.statutoryDue}>
                  Statutory
                </span>
              )}
              <Input
                type="number"
                min={1}
                max={31}
                disabled={!d.enabled}
                placeholder="e.g. 5"
                value={d.dataDueDay}
                onChange={(e) => update(d.workflow, { dataDueDay: e.target.value })}
              />
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-[11px] text-slate-400">
        Days are days of the filing month (e.g. data by the 5th, GSTR1 due the 11th). Leave &ldquo;Client data by&rdquo; empty to skip client scoring for that filing.
      </p>
      {error && (
        <div className="mt-3">
          <ErrorBanner message={error} />
        </div>
      )}
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="ghost" onClick={onSaved}>
          Close
        </Button>
        <Button icon="check" loading={save.isPending} onClick={() => save.mutate()}>
          Save client
        </Button>
      </div>
    </div>
  );
}

function Switch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={(e) => {
        e.preventDefault();
        onChange(!checked);
      }}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${checked ? 'bg-brand' : 'bg-slate-300'}`}
    >
      <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform duration-200 ${checked ? 'translate-x-4' : 'translate-x-0.5'}`} />
    </button>
  );
}
