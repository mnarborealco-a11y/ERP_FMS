// Domain types, derived from the generated Supabase schema (types/supabase.ts)
// rather than hand-maintained in parallel. Field names match the Postgres
// column names (snake_case) returned by both direct table/view reads and the
// RPC functions' to_jsonb(row) responses.

import type { Database, Tables, Enums } from './supabase';

export type Role = Enums<'role_t'>;
export type UserStatus = Enums<'user_status_t'>;

export interface EmployeeSummary {
  userId: string;
  name: string;
}

export interface PublicUser {
  userId: string;
  name: string;
  email: string;
  role: Role;
  status?: UserStatus;
  companyId: string | null;
}

export type CompanyStatus = Enums<'company_status_t'>;
export type Company = Tables<'companies'>;

export type HolidayEntry = Tables<'holidays'>;
export type TatUnit = Enums<'tat_unit_t'>;
export type TatStepKey = 'STEP1' | 'STEP2' | 'CLIENT_APPROVAL' | 'FILING';
export type MatterTatSetting = Tables<'matter_tat_settings'>;

export type MatterType = Enums<'matter_type_t'>;
export type MatterStatus = Enums<'matter_status_t'>;
export type MatterStep = Enums<'matter_step_t'>;
export type Matter = Tables<'matters'>;

export type StepType = Enums<'step_type_t'>;
export type StepStatus = Enums<'step_status_t'>;
export type MatterStepInstance = Tables<'matter_steps'>;

export type CycleType = Enums<'cycle_type_t'>;
export type CycleDecision = Enums<'cycle_decision_t'>;
export type ApprovalCycle = Tables<'approval_cycles'>;

export type RequestStatus = Enums<'request_status_t'>;
export type TransferRequest = Tables<'transfer_requests'>;

export type CourtAppearance = Tables<'court_appearances'>;

export type TaskPriority = Enums<'task_priority_t'>;
export type TaskStatus = Enums<'task_status_t'>;
export type IndependentTask = Tables<'independent_tasks'>;

export type PushRequestStatus = Enums<'push_status_t'>;
export type TaskPushRequest = Tables<'task_push_requests'>;

export type ScoreEventType = Enums<'score_event_t'>;
export type ScoreRefType = Enums<'score_ref_t'>;
export type ScoreLedgerEntry = Tables<'score_ledger'>;

export interface ScoreSummaryRow {
  employeeId: string;
  name: string;
  totalPoints: number;
  avgPointsPerTwoWeeks: number;
  byType: Partial<Record<ScoreEventType, number>>;
}

export interface MyScoreSummary {
  totalPoints: number;
  avgPointsPerTwoWeeks: number;
}

export interface AdminDashboard {
  mattersByStatus: Record<string, number>;
  pendingFounderDecisions: ApprovalCycle[];
  pendingTransfers: TransferRequest[];
  pendingTaskPushes: TaskPushRequest[];
  overdueSteps: MatterStepInstance[];
  overdueTasks: IndependentTask[];
}

export interface EmployeeDashboard {
  myMattersNeedingAction: Matter[];
  myOpenTasks: IndependentTask[];
  myPendingRequests: { transfers: TransferRequest[]; taskPushes: TaskPushRequest[] };
  myOverdueItems: { steps: MatterStepInstance[]; tasks: IndependentTask[] };
}

// RPC JSON return shapes (not auto-generated -- these are the ad hoc objects
// each RPC's `jsonb_build_object(...)` call returns).
export interface MatterMutationResponse {
  matter: Matter;
  step?: MatterStepInstance;
  cycle?: ApprovalCycle;
}
export interface MatterGetResponse {
  matter: Matter | null;
  steps: MatterStepInstance[];
  approvalCycles: ApprovalCycle[];
  transferRequests: TransferRequest[];
}
export interface TransferMutationResponse {
  transferRequest: TransferRequest;
  matter?: Matter;
}
export interface TaskMutationResponse {
  task: IndependentTask;
}
export interface TaskGetResponse {
  task: IndependentTask | null;
  pushRequests: TaskPushRequest[];
}
export interface PushRequestMutationResponse {
  pushRequest: TaskPushRequest;
  task?: IndependentTask;
}
export interface CourtAppearanceResponse {
  appearance: CourtAppearance;
}

// ---------------------------------------------------------------------------
// Compliance modules (GSTR1, GSTR3B, TDS, Advance Tax, Accounting). Steps are
// defined once in the `compliance_catalog()` Postgres function.
// ---------------------------------------------------------------------------
export type ComplianceWorkflow = Enums<'compliance_workflow_t'>;
export type GstFrequency = Enums<'gst_frequency_t'>;
export type FilingStatus = Enums<'filing_status_t'>;

export type ComplianceFiling = Tables<'compliance_filings'>;
export type ComplianceFilingStep = Tables<'compliance_filing_steps'>;
export type ComplianceCompanyModule = Tables<'compliance_company_modules'>;
export type ComplianceClientProfile = Tables<'compliance_client_profiles'>;
export type ComplianceClientWorkflow = Tables<'compliance_client_workflows'>;

// The view's computed columns are always present for a real row.
export type ComplianceFilingOverview = Omit<
  Database['public']['Views']['compliance_filings_overview']['Row'],
  'id' | 'workflow' | 'status' | 'period_label' | 'due_at' | 'client_name' | 'client_delay_days' | 'created_at' | 'is_quarter_end'
> & {
  id: string;
  workflow: ComplianceWorkflow;
  status: FilingStatus;
  period_label: string;
  due_at: string;
  client_name: string;
  client_delay_days: number;
  created_at: string;
  is_quarter_end: boolean;
};

export type CatalogStepKind = 'TASK' | 'APPROVAL' | 'CHECK' | 'CHOICE';
export type CatalogActor = 'EMPLOYEE' | 'ADMIN';
export type Milestone = 'DUE' | 'PAYMENT' | 'RETURN' | 'STEP';

export interface CatalogOption {
  value: string;
  label: string;
  hint?: string;
  skip?: string[];
  endAfter?: string;
  close?: boolean;
  noData?: boolean;
}

export interface CatalogStep {
  key: string;
  label: string;
  kind: CatalogStepKind;
  actor: CatalogActor;
  dataMarker?: boolean;
  quarterOnly?: boolean;
  conditional?: boolean;
  milestone?: Milestone;
  milestoneLabel?: string;
  rejectTo?: string;
  question?: string;
  options?: CatalogOption[];
  naLabel?: string;
  /** Months (1-12) of the period this step runs in, e.g. [3] for TDS Salaried year-end steps. */
  onlyMonths?: number[];
  /** Label for the data step's date field (defaults to "Data received from client on"). */
  dataLabel?: string;
  plan?: 'DUE' | 'DAY_OF_MONTH' | 'DATA_PLUS_2_WORKING_DAYS' | 'AFTER_PREV_DAYS' | 'AFTER_PREV_HOURS';
  planDay?: number;
  planBase?: 'DUE' | 'RETURN';
  planMonthOffset?: number;
  planShift?: 'PREV' | 'NEXT';
  planDays?: number;
  planHours?: number;
  planAfterStep?: string;
  planNoCap?: boolean;
  /** FULL_DAYS: data arriving after the deadline still gets the full working days (client's delay). */
  planLateData?: 'FULL_DAYS';
  planCapDay?: number;
  planCutoffDays?: number;
}

export interface CatalogWorkflow {
  name: string;
  description: string;
  cadence: string;
  prefix: string;
  usesGstFrequency: boolean;
  dueDayConfigurable: boolean;
  defaultDueDay?: Partial<Record<GstFrequency, number | null>>;
  statutoryDue?: string;
  dueTime?: string;
  dueOnNonWorkingDay?: 'PREVIOUS_WORKING_DAY';
  /** One entry per client per day, logged by hand (Accounting); employees may log them too. */
  daily?: boolean;
  steps: CatalogStep[];
}

export type ComplianceCatalog = Record<ComplianceWorkflow, CatalogWorkflow>;

export type { Database };
