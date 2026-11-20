import { useQuery } from '@tanstack/react-query';
import { callApi } from './apiClient';
import type { Company, ComplianceWorkflow } from '@/types/api';

export interface CompanyAdmin {
  id: string;
  name: string;
  email: string;
  status: 'ACTIVE' | 'DISABLED';
}

export interface CompanyRow {
  id: string;
  name: string;
  slug: string;
  status: Company['status'];
  maxUsers: number;
  /** Active admins + employees: the only accounts that use seats. */
  activeUserCount: number;
  employeeCount: number;
  clientCount: number;
  worksSaturday: boolean;
  worksSunday: boolean;
  logoUrl: string | null;
  colorPrimary: string | null;
  colorSecondary: string | null;
  tasksEnabled: boolean;
  mattersEnabled: boolean;
  courtAppearancesEnabled: boolean;
  modules: ComplianceWorkflow[];
  openFilings: number;
  admins: CompanyAdmin[];
  createdAt: string;
}

export function useCompanies() {
  return useQuery({
    queryKey: ['super-admin', 'companies'],
    queryFn: () => callApi<CompanyRow[]>('super_admin_list_companies')
  });
}

/** "Mon–Sat", "Mon–Fri", "Every day" … from the two weekend flags. */
export function workWeek(c: Pick<CompanyRow, 'worksSaturday' | 'worksSunday'>): string {
  if (c.worksSaturday && c.worksSunday) return 'Every day';
  if (c.worksSaturday) return 'Mon–Sat';
  if (c.worksSunday) return 'Sun–Fri';
  return 'Mon–Fri';
}

export function seatTone(used: number, max: number): 'green' | 'amber' | 'red' {
  const pct = max ? used / max : 1;
  return pct >= 1 ? 'red' : pct >= 0.8 ? 'amber' : 'green';
}
