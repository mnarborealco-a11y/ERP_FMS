'use client';

import { FormEvent, KeyboardEvent, useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabaseClient';
import { Badge, Button, EmptyState, ErrorBanner, PageHeader, SectionTitle, Textarea, formatDateTime, useToast } from '@/components/ui';
import { Icon } from '@/components/icons';

interface ReportResult {
  allowed: boolean;
  report: string;
  generatedAt: string;
  openFilings: number;
}

interface ReportEntry extends ReportResult {
  prompt: string;
}

interface LogRow {
  id: string;
  prompt: string;
  allowed: boolean;
  reason: string | null;
  created_at: string;
  profiles: { name: string } | null;
}

const ADMIN_PROMPTS = [
  'Weekly status report: what is overdue and who needs help?',
  'Overdue filings by employee, worst first',
  'Which clients are holding us up with late data?',
  'TDS status this month: payments, returns and Form 16A',
  'GSTR1 and GSTR3B summary for last month',
  'Team scorecard: who improved and who slipped in the last 30 days?'
];

const EMPLOYEE_PROMPTS = [
  'What do I need to finish first this week?',
  'Which of my filings are overdue, and by how much?',
  'Summarise my score and what is pulling it down',
  'Which of my clients still owe us data?'
];

const LOADING_LINES = ['Reading open filings…', 'Checking deadlines and step targets…', 'Looking at scores and workload…', 'Writing the report…'];

async function generate(prompt: string): Promise<ReportResult> {
  const { data, error } = await supabase.functions.invoke('ai-report', { body: { prompt } });
  if (error) {
    // Non-2xx: the function's own error message is in the response body.
    const ctx = (error as { context?: Response }).context;
    const body = ctx && typeof ctx.json === 'function' ? await ctx.json().catch(() => null) : null;
    throw new Error(body?.error?.message ?? error.message ?? 'The report could not be generated.');
  }
  if (!data?.ok) throw new Error(data?.error?.message ?? 'The report could not be generated.');
  return data.data as ReportResult;
}

export default function ReportsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'FOUNDER_ADMIN';
  const toast = useToast();
  const [prompt, setPrompt] = useState('');
  const [history, setHistory] = useState<ReportEntry[]>([]);

  const run = useMutation({
    mutationFn: (p: string) => generate(p),
    onSuccess: (res, p) => setHistory((h) => [{ ...res, prompt: p }, ...h].slice(0, 10))
  });

  function submit(p = prompt) {
    const text = p.trim();
    if (text.length < 3 || run.isPending) return;
    setPrompt(text);
    run.mutate(text);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    submit();
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit();
  }

  const latest = history[0];
  const quick = isAdmin ? ADMIN_PROMPTS : EMPLOYEE_PROMPTS;

  return (
    <div>
      <PageHeader
        icon="sparkles"
        eyebrow="Assistant"
        title="AI reports"
        subtitle={
          isAdmin
            ? 'Ask for a report on the firm’s compliance work. It reads live filings, deadlines and scores and replies in plain text. Work topics only.'
            : 'Ask for a report on your own filings and score. It reads live data and replies in plain text. Work topics only.'
        }
      />

      <form onSubmit={onSubmit} className="mb-4 rounded-xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <Textarea
          rows={3}
          maxLength={1000}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={isAdmin ? 'e.g. Which TDS filings are overdue, grouped by employee?' : 'e.g. What should I finish today?'}
          className="resize-none border-0 p-0 text-sm shadow-none focus:ring-0"
        />
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <span className="text-[11px] text-slate-400">Ctrl + Enter to send · {prompt.length}/1000</span>
          <Button type="submit" icon="sparkles" loading={run.isPending} disabled={prompt.trim().length < 3} className="ml-auto">
            Generate report
          </Button>
        </div>
      </form>

      <div className="mb-6 flex flex-wrap gap-2">
        {quick.map((q) => (
          <button
            key={q}
            type="button"
            disabled={run.isPending}
            onClick={() => submit(q)}
            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 transition-all hover:-translate-y-px hover:border-brand/40 hover:text-brand-dark disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {run.isPending && <Thinking />}
      {run.isError && !run.isPending && (
        <div className="mb-5">
          <ErrorBanner message={run.error instanceof Error ? run.error.message : 'Something went wrong.'} />
        </div>
      )}

      {!run.isPending && latest && <ReportCard entry={latest} onCopy={() => toast('Report copied')} />}

      {!run.isPending && !latest && !run.isError && (
        <EmptyState icon="sparkles" message="Pick a suggestion or type your own request. Reports use only the data you can see in Praxis." />
      )}

      {history.length > 1 && (
        <div className="mt-8">
          <SectionTitle icon="layers" count={history.length - 1}>
            Earlier this session
          </SectionTitle>
          <div className="flex flex-col gap-3">
            {history.slice(1).map((h) => (
              <ReportCard key={h.generatedAt} entry={h} onCopy={() => toast('Report copied')} compact />
            ))}
          </div>
        </div>
      )}

      {isAdmin && <RequestLog />}
    </div>
  );
}

function Thinking() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % LOADING_LINES.length), 2600);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="mb-5 overflow-hidden rounded-xl border border-brand/20 bg-gradient-to-br from-brand-light/60 via-white to-white p-5 animate-fade-in">
      <div className="mb-4 flex items-center gap-2 text-sm font-medium text-brand-dark">
        <span className="h-2 w-2 rounded-full bg-brand animate-pulse-ring" />
        <span key={i} className="animate-fade-in">
          {LOADING_LINES[i]}
        </span>
      </div>
      <div className="flex flex-col gap-2.5">
        {[92, 78, 85, 60, 70].map((w, n) => (
          <div key={n} className="h-2.5 rounded-full bg-gradient-to-r from-slate-100 via-slate-200/70 to-slate-100 bg-[length:200%_100%] animate-shimmer" style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  );
}

function ReportCard({ entry, onCopy, compact = false }: { entry: ReportEntry; onCopy: () => void; compact?: boolean }) {
  const [open, setOpen] = useState(!compact);
  async function copy() {
    try {
      await navigator.clipboard.writeText(entry.report);
      onCopy();
    } catch {
      /* clipboard blocked: nothing to do */
    }
  }
  if (!entry.allowed) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 animate-fade-in">
        <Icon name="shield" size={18} className="mt-0.5 shrink-0 text-amber-600" />
        <div className="text-sm">
          <div className="font-medium text-amber-800">Not a work report</div>
          <div className="text-amber-700">{entry.report || 'I can only prepare reports on the firm’s compliance work data.'}</div>
          <div className="mt-1 text-xs text-amber-600/80">You asked: “{entry.prompt}”</div>
        </div>
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] animate-scale-in">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/60 px-4 py-2.5">
        <Icon name="sparkles" size={15} className="text-brand" />
        <button type="button" onClick={() => setOpen((o) => !o)} className="min-w-0 flex-1 truncate text-left text-sm font-medium text-ink">
          {entry.prompt}
        </button>
        <span className="text-[11px] text-slate-400">
          {formatDateTime(entry.generatedAt)} · {entry.openFilings} open filings read
        </span>
        <Button variant="secondary" icon="file-text" onClick={copy}>
          Copy
        </Button>
      </div>
      {open && <pre className="max-h-[70vh] overflow-auto px-5 py-4 font-sans text-sm leading-relaxed whitespace-pre-wrap text-slate-700">{entry.report}</pre>}
    </div>
  );
}

function RequestLog() {
  const { data } = useQuery({
    queryKey: ['ai-report-log'],
    queryFn: async (): Promise<LogRow[]> => {
      const { data, error } = await supabase
        .from('ai_report_log')
        .select('id, prompt, allowed, reason, created_at, profiles(name)')
        .order('created_at', { ascending: false })
        .limit(25);
      if (error) throw error;
      return (data ?? []) as unknown as LogRow[];
    },
    refetchInterval: 30_000
  });
  if (!data?.length) return null;
  return (
    <div className="mt-10">
      <SectionTitle icon="shield" count={data.length}>
        Recent requests (admins only)
      </SectionTitle>
      <div className="overflow-hidden rounded-xl border border-slate-200/70 bg-white">
        {data.map((r) => (
          <div key={r.id} className="flex items-center gap-3 border-b border-slate-100 px-4 py-2 text-sm last:border-0">
            <Badge tone={r.allowed ? 'green' : 'amber'} dot>
              {r.allowed ? 'Report' : 'Blocked'}
            </Badge>
            <span className="w-32 shrink-0 truncate text-slate-600">{r.profiles?.name ?? '—'}</span>
            <span className="min-w-0 flex-1 truncate text-slate-700" title={r.reason ?? undefined}>
              {r.prompt}
            </span>
            <span className="shrink-0 text-[11px] text-slate-400">{formatDateTime(r.created_at)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
