export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ai_report_log: {
        Row: {
          allowed: boolean
          company_id: string
          created_at: string
          id: string
          prompt: string
          reason: string | null
          tokens: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          allowed: boolean
          company_id: string
          created_at?: string
          id?: string
          prompt: string
          reason?: string | null
          tokens?: number | null
          user_id: string
        }
        Update: {
          allowed?: boolean
          company_id?: string
          created_at?: string
          id?: string
          prompt?: string
          reason?: string | null
          tokens?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_report_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_report_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_report_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_report_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      approval_cycles: {
        Row: {
          client_round_number: number
          company_id: string
          created_at: string
          cycle_id: string
          cycle_type: Database["public"]["Enums"]["cycle_type_t"]
          decided_at: string | null
          decided_by: string | null
          decision: Database["public"]["Enums"]["cycle_decision_t"]
          decision_notes: string | null
          founder_iteration_number: number | null
          matter_id: string
          scored_point: boolean
          submitted_at: string
          submitted_by: string | null
        }
        ComputedFields: never
        Insert: {
          client_round_number?: number
          company_id: string
          created_at?: string
          cycle_id?: string
          cycle_type: Database["public"]["Enums"]["cycle_type_t"]
          decided_at?: string | null
          decided_by?: string | null
          decision?: Database["public"]["Enums"]["cycle_decision_t"]
          decision_notes?: string | null
          founder_iteration_number?: number | null
          matter_id: string
          scored_point?: boolean
          submitted_at: string
          submitted_by?: string | null
        }
        Update: {
          client_round_number?: number
          company_id?: string
          created_at?: string
          cycle_id?: string
          cycle_type?: Database["public"]["Enums"]["cycle_type_t"]
          decided_at?: string | null
          decided_by?: string | null
          decision?: Database["public"]["Enums"]["cycle_decision_t"]
          decision_notes?: string | null
          founder_iteration_number?: number | null
          matter_id?: string
          scored_point?: boolean
          submitted_at?: string
          submitted_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "approval_cycles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_cycles_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_cycles_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_cycles_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_cycles_matter_id_fkey"
            columns: ["matter_id"]
            isOneToOne: false
            referencedRelation: "matters"
            referencedColumns: ["matter_id"]
          },
          {
            foreignKeyName: "approval_cycles_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_cycles_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_cycles_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          color_primary: string | null
          color_secondary: string | null
          court_appearances_enabled: boolean
          created_at: string
          id: string
          logo_url: string | null
          matters_enabled: boolean
          max_users: number
          name: string
          slug: string
          status: Database["public"]["Enums"]["company_status_t"]
          tasks_enabled: boolean
          updated_at: string
          works_saturday: boolean
          works_sunday: boolean
        }
        ComputedFields: never
        Insert: {
          color_primary?: string | null
          color_secondary?: string | null
          court_appearances_enabled?: boolean
          created_at?: string
          id?: string
          logo_url?: string | null
          matters_enabled?: boolean
          max_users?: number
          name: string
          slug: string
          status?: Database["public"]["Enums"]["company_status_t"]
          tasks_enabled?: boolean
          updated_at?: string
          works_saturday?: boolean
          works_sunday?: boolean
        }
        Update: {
          color_primary?: string | null
          color_secondary?: string | null
          court_appearances_enabled?: boolean
          created_at?: string
          id?: string
          logo_url?: string | null
          matters_enabled?: boolean
          max_users?: number
          name?: string
          slug?: string
          status?: Database["public"]["Enums"]["company_status_t"]
          tasks_enabled?: boolean
          updated_at?: string
          works_saturday?: boolean
          works_sunday?: boolean
        }
        Relationships: []
      }
      compliance_client_profiles: {
        Row: {
          client_id: string
          company_id: string
          gst_frequency: Database["public"]["Enums"]["gst_frequency_t"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          company_id: string
          gst_frequency?: Database["public"]["Enums"]["gst_frequency_t"]
          updated_at?: string
        }
        Update: {
          client_id?: string
          company_id?: string
          gst_frequency?: Database["public"]["Enums"]["gst_frequency_t"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "compliance_client_profiles_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_client_profiles_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_client_profiles_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_client_profiles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_client_workflows: {
        Row: {
          assigned_to: string | null
          client_id: string
          company_id: string
          data_due_day: number | null
          due_day: number | null
          enabled: boolean
          updated_at: string
          workflow: Database["public"]["Enums"]["compliance_workflow_t"]
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          client_id: string
          company_id: string
          data_due_day?: number | null
          due_day?: number | null
          enabled?: boolean
          updated_at?: string
          workflow: Database["public"]["Enums"]["compliance_workflow_t"]
        }
        Update: {
          assigned_to?: string | null
          client_id?: string
          company_id?: string
          data_due_day?: number | null
          due_day?: number | null
          enabled?: boolean
          updated_at?: string
          workflow?: Database["public"]["Enums"]["compliance_workflow_t"]
        }
        Relationships: [
          {
            foreignKeyName: "compliance_client_workflows_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_client_workflows_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_client_workflows_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_client_workflows_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_client_workflows_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_client_workflows_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_client_workflows_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_company_modules: {
        Row: {
          company_id: string
          create_day: number
          created_at: string
          enabled: boolean
          updated_at: string
          workflow: Database["public"]["Enums"]["compliance_workflow_t"]
        }
        ComputedFields: never
        Insert: {
          company_id: string
          create_day?: number
          created_at?: string
          enabled?: boolean
          updated_at?: string
          workflow: Database["public"]["Enums"]["compliance_workflow_t"]
        }
        Update: {
          company_id?: string
          create_day?: number
          created_at?: string
          enabled?: boolean
          updated_at?: string
          workflow?: Database["public"]["Enums"]["compliance_workflow_t"]
        }
        Relationships: [
          {
            foreignKeyName: "compliance_company_modules_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_filing_steps: {
        Row: {
          assigned_employee_id: string | null
          company_id: string
          completed_at: string | null
          completed_by: string | null
          entry_number: number
          filing_id: string
          id: string
          notes: string | null
          outcome: string | null
          planned_at: string | null
          started_at: string
          step_key: string
        }
        ComputedFields: never
        Insert: {
          assigned_employee_id?: string | null
          company_id: string
          completed_at?: string | null
          completed_by?: string | null
          entry_number?: number
          filing_id: string
          id?: string
          notes?: string | null
          outcome?: string | null
          planned_at?: string | null
          started_at?: string
          step_key: string
        }
        Update: {
          assigned_employee_id?: string | null
          company_id?: string
          completed_at?: string | null
          completed_by?: string | null
          entry_number?: number
          filing_id?: string
          id?: string
          notes?: string | null
          outcome?: string | null
          planned_at?: string | null
          started_at?: string
          step_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "compliance_filing_steps_filing_id_fkey"
            columns: ["filing_id"]
            isOneToOne: false
            referencedRelation: "compliance_filings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_filing_steps_filing_id_fkey"
            columns: ["filing_id"]
            isOneToOne: false
            referencedRelation: "compliance_filings_overview"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_filings: {
        Row: {
          assigned_to: string | null
          client_id: string
          company_id: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          current_step: string | null
          data_due_at: string | null
          data_received_at: string | null
          due_at: string
          id: string
          is_quarter_end: boolean
          period_end: string
          period_label: string
          period_start: string
          return_due_at: string | null
          score_from: string | null
          status: Database["public"]["Enums"]["filing_status_t"]
          updated_at: string
          variant: string | null
          workflow: Database["public"]["Enums"]["compliance_workflow_t"]
          compliance_variant_option: Json | null
        }
        ComputedFields: "compliance_variant_option"
        Insert: {
          assigned_to?: string | null
          client_id: string
          company_id: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          current_step?: string | null
          data_due_at?: string | null
          data_received_at?: string | null
          due_at: string
          id: string
          is_quarter_end?: boolean
          period_end: string
          period_label: string
          period_start: string
          return_due_at?: string | null
          score_from?: string | null
          status?: Database["public"]["Enums"]["filing_status_t"]
          updated_at?: string
          variant?: string | null
          workflow: Database["public"]["Enums"]["compliance_workflow_t"]
        }
        Update: {
          assigned_to?: string | null
          client_id?: string
          company_id?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          current_step?: string | null
          data_due_at?: string | null
          data_received_at?: string | null
          due_at?: string
          id?: string
          is_quarter_end?: boolean
          period_end?: string
          period_label?: string
          period_start?: string
          return_due_at?: string | null
          score_from?: string | null
          status?: Database["public"]["Enums"]["filing_status_t"]
          updated_at?: string
          variant?: string | null
          workflow?: Database["public"]["Enums"]["compliance_workflow_t"]
        }
        Relationships: [
          {
            foreignKeyName: "compliance_filings_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_filings_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_filings_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_filings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_filings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_filings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_filings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      court_appearances: {
        Row: {
          appearance_date: string
          appearance_id: string
          company_id: string
          court_name: string
          created_at: string
          employee_id: string
          matter_id: string
          note: string | null
        }
        ComputedFields: never
        Insert: {
          appearance_date: string
          appearance_id?: string
          company_id: string
          court_name: string
          created_at?: string
          employee_id: string
          matter_id: string
          note?: string | null
        }
        Update: {
          appearance_date?: string
          appearance_id?: string
          company_id?: string
          court_name?: string
          created_at?: string
          employee_id?: string
          matter_id?: string
          note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "court_appearances_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "court_appearances_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "court_appearances_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "court_appearances_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "court_appearances_matter_id_fkey"
            columns: ["matter_id"]
            isOneToOne: false
            referencedRelation: "matters"
            referencedColumns: ["matter_id"]
          },
        ]
      }
      holidays: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          date: string
          holiday_id: string
          label: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          date: string
          holiday_id?: string
          label?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          date?: string
          holiday_id?: string
          label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "holidays_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "holidays_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "holidays_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "holidays_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      independent_tasks: {
        Row: {
          assigned_by: string
          assigned_to: string
          company_id: string
          completed_at: string | null
          created_at: string
          description: string | null
          due_at: string
          original_due_at: string
          priority: Database["public"]["Enums"]["task_priority_t"]
          status: Database["public"]["Enums"]["task_status_t"]
          task_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_by: string
          assigned_to: string
          company_id: string
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_at: string
          original_due_at: string
          priority: Database["public"]["Enums"]["task_priority_t"]
          status?: Database["public"]["Enums"]["task_status_t"]
          task_id: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_by?: string
          assigned_to?: string
          company_id?: string
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_at?: string
          original_due_at?: string
          priority?: Database["public"]["Enums"]["task_priority_t"]
          status?: Database["public"]["Enums"]["task_status_t"]
          task_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "independent_tasks_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "independent_tasks_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "independent_tasks_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "independent_tasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "independent_tasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "independent_tasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "independent_tasks_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      matter_steps: {
        Row: {
          assigned_employee_id: string | null
          client_round_number: number
          company_id: string
          completed_at: string | null
          created_at: string
          due_at: string | null
          matter_id: string
          started_at: string
          status: Database["public"]["Enums"]["step_status_t"]
          step_instance_id: string
          step_type: Database["public"]["Enums"]["step_type_t"]
          tat_unit: Database["public"]["Enums"]["tat_unit_t"] | null
          tat_value: number | null
        }
        ComputedFields: never
        Insert: {
          assigned_employee_id?: string | null
          client_round_number?: number
          company_id: string
          completed_at?: string | null
          created_at?: string
          due_at?: string | null
          matter_id: string
          started_at: string
          status?: Database["public"]["Enums"]["step_status_t"]
          step_instance_id?: string
          step_type: Database["public"]["Enums"]["step_type_t"]
          tat_unit?: Database["public"]["Enums"]["tat_unit_t"] | null
          tat_value?: number | null
        }
        Update: {
          assigned_employee_id?: string | null
          client_round_number?: number
          company_id?: string
          completed_at?: string | null
          created_at?: string
          due_at?: string | null
          matter_id?: string
          started_at?: string
          status?: Database["public"]["Enums"]["step_status_t"]
          step_instance_id?: string
          step_type?: Database["public"]["Enums"]["step_type_t"]
          tat_unit?: Database["public"]["Enums"]["tat_unit_t"] | null
          tat_value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "matter_steps_assigned_employee_id_fkey"
            columns: ["assigned_employee_id"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matter_steps_assigned_employee_id_fkey"
            columns: ["assigned_employee_id"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matter_steps_assigned_employee_id_fkey"
            columns: ["assigned_employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matter_steps_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matter_steps_matter_id_fkey"
            columns: ["matter_id"]
            isOneToOne: false
            referencedRelation: "matters"
            referencedColumns: ["matter_id"]
          },
        ]
      }
      matter_tat_settings: {
        Row: {
          company_id: string
          created_at: string
          matter_id: string
          step_key: string
          unit: Database["public"]["Enums"]["tat_unit_t"]
          value: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          matter_id: string
          step_key: string
          unit: Database["public"]["Enums"]["tat_unit_t"]
          value: number
        }
        Update: {
          company_id?: string
          created_at?: string
          matter_id?: string
          step_key?: string
          unit?: Database["public"]["Enums"]["tat_unit_t"]
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "matter_tat_settings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matter_tat_settings_matter_id_fkey"
            columns: ["matter_id"]
            isOneToOne: false
            referencedRelation: "matters"
            referencedColumns: ["matter_id"]
          },
        ]
      }
      matters: {
        Row: {
          client_approved_in_current_round: boolean
          client_name: string | null
          client_round_counter: number
          company_id: string
          created_at: string
          created_by: string | null
          current_step: Database["public"]["Enums"]["matter_step_t"]
          employee_id: string
          founder_approved_in_current_round: boolean
          founder_id: string
          founder_iteration_counter: number
          matter_id: string
          status: Database["public"]["Enums"]["matter_status_t"]
          title: string
          type: Database["public"]["Enums"]["matter_type_t"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_approved_in_current_round?: boolean
          client_name?: string | null
          client_round_counter?: number
          company_id: string
          created_at?: string
          created_by?: string | null
          current_step?: Database["public"]["Enums"]["matter_step_t"]
          employee_id: string
          founder_approved_in_current_round?: boolean
          founder_id: string
          founder_iteration_counter?: number
          matter_id: string
          status?: Database["public"]["Enums"]["matter_status_t"]
          title: string
          type: Database["public"]["Enums"]["matter_type_t"]
          updated_at?: string
        }
        Update: {
          client_approved_in_current_round?: boolean
          client_name?: string | null
          client_round_counter?: number
          company_id?: string
          created_at?: string
          created_by?: string | null
          current_step?: Database["public"]["Enums"]["matter_step_t"]
          employee_id?: string
          founder_approved_in_current_round?: boolean
          founder_id?: string
          founder_iteration_counter?: number
          matter_id?: string
          status?: Database["public"]["Enums"]["matter_status_t"]
          title?: string
          type?: Database["public"]["Enums"]["matter_type_t"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "matters_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matters_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matters_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matters_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matters_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matters_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matters_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matters_founder_id_fkey"
            columns: ["founder_id"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matters_founder_id_fkey"
            columns: ["founder_id"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matters_founder_id_fkey"
            columns: ["founder_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          company_id: string | null
          created_at: string
          id: string
          last_login_at: string | null
          name: string
          role: Database["public"]["Enums"]["role_t"]
          status: Database["public"]["Enums"]["user_status_t"]
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          id: string
          last_login_at?: string | null
          name: string
          role: Database["public"]["Enums"]["role_t"]
          status?: Database["public"]["Enums"]["user_status_t"]
        }
        Update: {
          company_id?: string | null
          created_at?: string
          id?: string
          last_login_at?: string | null
          name?: string
          role?: Database["public"]["Enums"]["role_t"]
          status?: Database["public"]["Enums"]["user_status_t"]
        }
        Relationships: [
          {
            foreignKeyName: "profiles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      score_ledger: {
        Row: {
          company_id: string
          created_at: string
          created_by: string
          description: string | null
          employee_id: string
          event_type: Database["public"]["Enums"]["score_event_t"]
          ledger_id: string
          points: number
          ref_id: string
          ref_type: Database["public"]["Enums"]["score_ref_t"]
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string
          description?: string | null
          employee_id: string
          event_type: Database["public"]["Enums"]["score_event_t"]
          ledger_id?: string
          points?: number
          ref_id: string
          ref_type: Database["public"]["Enums"]["score_ref_t"]
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string
          description?: string | null
          employee_id?: string
          event_type?: Database["public"]["Enums"]["score_event_t"]
          ledger_id?: string
          points?: number
          ref_id?: string
          ref_type?: Database["public"]["Enums"]["score_ref_t"]
        }
        Relationships: [
          {
            foreignKeyName: "score_ledger_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "score_ledger_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "score_ledger_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "score_ledger_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      task_push_requests: {
        Row: {
          company_id: string
          current_due_at: string
          decided_at: string | null
          decided_by: string | null
          decision_notes: string | null
          initiated_by_role: Database["public"]["Enums"]["initiated_by_t"]
          push_request_id: string
          reason: string | null
          requested_at: string
          requested_by: string | null
          requested_due_at: string
          status: Database["public"]["Enums"]["push_status_t"]
          task_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          current_due_at: string
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          initiated_by_role: Database["public"]["Enums"]["initiated_by_t"]
          push_request_id?: string
          reason?: string | null
          requested_at?: string
          requested_by?: string | null
          requested_due_at: string
          status?: Database["public"]["Enums"]["push_status_t"]
          task_id: string
        }
        Update: {
          company_id?: string
          current_due_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          initiated_by_role?: Database["public"]["Enums"]["initiated_by_t"]
          push_request_id?: string
          reason?: string | null
          requested_at?: string
          requested_by?: string | null
          requested_due_at?: string
          status?: Database["public"]["Enums"]["push_status_t"]
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_push_requests_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_push_requests_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_push_requests_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_push_requests_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_push_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_push_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_push_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_push_requests_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "independent_tasks"
            referencedColumns: ["task_id"]
          },
        ]
      }
      transfer_requests: {
        Row: {
          company_id: string
          decided_at: string | null
          decided_by: string | null
          decision_notes: string | null
          from_employee_id: string
          matter_id: string
          reason: string
          requested_at: string
          requested_by: string
          status: Database["public"]["Enums"]["request_status_t"]
          to_employee_id: string
          transfer_request_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          from_employee_id: string
          matter_id: string
          reason: string
          requested_at?: string
          requested_by: string
          status?: Database["public"]["Enums"]["request_status_t"]
          to_employee_id: string
          transfer_request_id?: string
        }
        Update: {
          company_id?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          from_employee_id?: string
          matter_id?: string
          reason?: string
          requested_at?: string
          requested_by?: string
          status?: Database["public"]["Enums"]["request_status_t"]
          to_employee_id?: string
          transfer_request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transfer_requests_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_from_employee_id_fkey"
            columns: ["from_employee_id"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_from_employee_id_fkey"
            columns: ["from_employee_id"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_from_employee_id_fkey"
            columns: ["from_employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_matter_id_fkey"
            columns: ["matter_id"]
            isOneToOne: false
            referencedRelation: "matters"
            referencedColumns: ["matter_id"]
          },
          {
            foreignKeyName: "transfer_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_to_employee_id_fkey"
            columns: ["to_employee_id"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_to_employee_id_fkey"
            columns: ["to_employee_id"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_to_employee_id_fkey"
            columns: ["to_employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      active_clients: {
        Row: {
          id: string | null
          name: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string | null
          name?: string | null
        }
        Update: {
          id?: string | null
          name?: string | null
        }
        Relationships: []
      }
      active_employees: {
        Row: {
          id: string | null
          name: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string | null
          name?: string | null
        }
        Update: {
          id?: string | null
          name?: string | null
        }
        Relationships: []
      }
      compliance_filings_overview: {
        Row: {
          assigned_to: string | null
          assignee_name: string | null
          client_delay_days: number | null
          client_id: string | null
          client_name: string | null
          company_id: string | null
          completed_at: string | null
          created_at: string | null
          created_by: string | null
          current_planned_at: string | null
          current_step: string | null
          data_due_at: string | null
          data_received_at: string | null
          due_at: string | null
          effective_due_at: string | null
          effective_return_due_at: string | null
          id: string | null
          is_quarter_end: boolean | null
          period_end: string | null
          period_label: string | null
          period_start: string | null
          return_due_at: string | null
          score_from: string | null
          status: Database["public"]["Enums"]["filing_status_t"] | null
          updated_at: string | null
          variant: string | null
          workflow: Database["public"]["Enums"]["compliance_workflow_t"] | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "compliance_filings_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_filings_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_filings_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_filings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "active_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_filings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "active_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_filings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_filings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      add_calendar_interval: {
        Args: {
          p_date: string
          p_n: number
          p_unit: Database["public"]["Enums"]["recurrence_unit_t"]
        }
        Returns: string
      }
      add_working_days: {
        Args: { days: number; p_company_id: string; start_at: string }
        Returns: string
      }
      add_working_hours: {
        Args: { hours: number; p_company_id: string; start_at: string }
        Returns: string
      }
      admin_list_users: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_set_user_email: {
        Args: { p_email: string; p_user_id: string }
        Returns: Json
      }
      admin_update_user: {
        Args: {
          p_name?: string
          p_role?: Database["public"]["Enums"]["role_t"]
          p_status?: Database["public"]["Enums"]["user_status_t"]
          p_user_id: string
        }
        Returns: Json
      }
      complete_matter_step: {
        Args: {
          p_company_id: string
          p_matter_id: string
          p_reference_at?: string
          p_step_type: Database["public"]["Enums"]["step_type_t"]
        }
        Returns: {
          assigned_employee_id: string | null
          client_round_number: number
          company_id: string
          completed_at: string | null
          created_at: string
          due_at: string | null
          matter_id: string
          started_at: string
          status: Database["public"]["Enums"]["step_status_t"]
          step_instance_id: string
          step_type: Database["public"]["Enums"]["step_type_t"]
          tat_unit: Database["public"]["Enums"]["tat_unit_t"] | null
          tat_value: number | null
        }
        SetofOptions: {
          from: "*"
          to: "matter_steps"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      compliance_catalog: { Args: Record<PropertyKey, never>; Returns: Json }
      compliance_client_settings_save: {
        Args: {
          p_client_id: string
          p_gst_frequency: Database["public"]["Enums"]["gst_frequency_t"]
          p_workflows: Json
        }
        Returns: Json
      }
      compliance_create_filing_internal: {
        Args: {
          p_actor: string
          p_assigned_to: string
          p_client_id: string
          p_company_id: string
          p_only_if_on_time: boolean
          p_period_start: string
          p_workflow: Database["public"]["Enums"]["compliance_workflow_t"]
        }
        Returns: {
          assigned_to: string | null
          client_id: string
          company_id: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          current_step: string | null
          data_due_at: string | null
          data_received_at: string | null
          due_at: string
          id: string
          is_quarter_end: boolean
          period_end: string
          period_label: string
          period_start: string
          return_due_at: string | null
          score_from: string | null
          status: Database["public"]["Enums"]["filing_status_t"]
          updated_at: string
          variant: string | null
          workflow: Database["public"]["Enums"]["compliance_workflow_t"]
        }
        SetofOptions: {
          from: "*"
          to: "compliance_filings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      compliance_day_in_month: {
        Args: { p_day: number; p_month_start: string }
        Returns: string
      }
      compliance_deadline: {
        Args: {
          f: Omit<
            Database["public"]["Tables"]["compliance_filings"]["Row"],
            Database["public"]["Tables"]["compliance_filings"]["ComputedFields"]
          >
          p_at: string
          p_milestone: string
        }
        Returns: string
      }
      compliance_due_ts: {
        Args: {
          p_date: string
          p_workflow: Database["public"]["Enums"]["compliance_workflow_t"]
        }
        Returns: string
      }
      compliance_effective_due: {
        Args: {
          f: Omit<
            Database["public"]["Tables"]["compliance_filings"]["Row"],
            Database["public"]["Tables"]["compliance_filings"]["ComputedFields"]
          >
          p_at: string
          p_milestone: string
        }
        Returns: string
      }
      compliance_eod: { Args: { p_date: string }; Returns: string }
      compliance_filing_advance: {
        Args: {
          p_filing_id: string
          p_notes?: string
          p_outcome?: string
          p_received_on?: string
          p_step_key: string
        }
        Returns: Json
      }
      compliance_filing_cancel: { Args: { p_filing_id: string }; Returns: Json }
      compliance_filing_create: {
        Args: {
          p_assigned_to?: string
          p_client_id: string
          p_period_start: string
          p_workflow: Database["public"]["Enums"]["compliance_workflow_t"]
        }
        Returns: Json
      }
      compliance_filing_reassign: {
        Args: { p_employee_id: string; p_filing_id: string }
        Returns: Json
      }
      compliance_generate_due: {
        Args: { p_company_id?: string }
        Returns: number
      }
      compliance_grace_days: {
        Args: {
          f: Omit<
            Database["public"]["Tables"]["compliance_filings"]["Row"],
            Database["public"]["Tables"]["compliance_filings"]["ComputedFields"]
          >
          p_at: string
        }
        Returns: number
      }
      compliance_module_save: {
        Args: {
          p_create_day: number
          p_workflow: Database["public"]["Enums"]["compliance_workflow_t"]
        }
        Returns: Json
      }
      compliance_next_step: {
        Args: {
          p_after: string
          p_include_conditional?: boolean
          p_is_quarter_end: boolean
          p_workflow: Database["public"]["Enums"]["compliance_workflow_t"]
        }
        Returns: string
      }
      compliance_path_next: {
        Args: {
          f: Omit<
            Database["public"]["Tables"]["compliance_filings"]["Row"],
            Database["public"]["Tables"]["compliance_filings"]["ComputedFields"]
          >
          p_after: string
          p_include_conditional: boolean
        }
        Returns: string
      }
      compliance_period: {
        Args: {
          p_data_due_day: number
          p_due_day: number
          p_gst_frequency: Database["public"]["Enums"]["gst_frequency_t"]
          p_period_start: string
          p_workflow: Database["public"]["Enums"]["compliance_workflow_t"]
        }
        Returns: {
          data_due_at: string
          due_at: string
          filing_month: string
          is_quarter_end: boolean
          period_end: string
          period_label: string
          period_start: string
          return_due_at: string
        }[]
      }
      compliance_planned_at: {
        Args: {
          f: Omit<
            Database["public"]["Tables"]["compliance_filings"]["Row"],
            Database["public"]["Tables"]["compliance_filings"]["ComputedFields"]
          >
          p_key: string
        }
        Returns: string
      }
      compliance_run_generator: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      compliance_score_filing: {
        Args: { p_at: string; p_filing_id: string }
        Returns: number
      }
      compliance_step_applies: {
        Args: {
          f: Omit<
            Database["public"]["Tables"]["compliance_filings"]["Row"],
            Database["public"]["Tables"]["compliance_filings"]["ComputedFields"]
          >
          p_key: string
        }
        Returns: boolean
      }
      compliance_step_def: {
        Args: {
          p_step_key: string
          p_workflow: Database["public"]["Enums"]["compliance_workflow_t"]
        }
        Returns: Json
      }
      compliance_step_set_planned: {
        Args: { p_filing_id: string; p_planned_at: string }
        Returns: Json
      }
      compliance_step_undo: {
        Args: { p_filing_id: string; p_reason?: string }
        Returns: Json
      }
      compliance_variant_option: {
        Args: {
          f: Omit<
            Database["public"]["Tables"]["compliance_filings"]["Row"],
            Database["public"]["Tables"]["compliance_filings"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      compute_due_at: {
        Args: {
          p_company_id: string
          start_at: string
          tat_unit: Database["public"]["Enums"]["tat_unit_t"]
          tat_value: number
        }
        Returns: string
      }
      court_appearances_create: {
        Args: {
          p_appearance_date: string
          p_court_name: string
          p_matter_id: string
          p_note?: string
        }
        Returns: Json
      }
      current_company_claim: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      current_role_claim: { Args: Record<PropertyKey, never>; Returns: string }
      dashboard_admin: { Args: Record<PropertyKey, never>; Returns: Json }
      dashboard_employee: { Args: Record<PropertyKey, never>; Returns: Json }
      is_active_caller: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_admin_caller: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_non_working_day: {
        Args: { p_company_id: string; ts: string }
        Returns: boolean
      }
      is_super_admin_caller: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      local_midnight: { Args: { ts: string }; Returns: string }
      matter_detail: { Args: { p_matter_id: string }; Returns: Json }
      matters_admin_delete: { Args: { p_matter_id: string }; Returns: Json }
      matters_admin_update: {
        Args: { p_client_name: string; p_matter_id: string; p_title: string }
        Returns: Json
      }
      matters_complete_filing: { Args: { p_matter_id: string }; Returns: Json }
      matters_complete_step1: { Args: { p_matter_id: string }; Returns: Json }
      matters_complete_step2_and_submit: {
        Args: { p_matter_id: string; p_notes?: string }
        Returns: Json
      }
      matters_create: {
        Args: {
          p_client_name: string
          p_employee_id: string
          p_tat?: Json
          p_title: string
          p_type: Database["public"]["Enums"]["matter_type_t"]
        }
        Returns: Json
      }
      matters_decide_transfer: {
        Args: {
          p_decision: Database["public"]["Enums"]["request_status_t"]
          p_notes?: string
          p_transfer_request_id: string
        }
        Returns: Json
      }
      matters_founder_decision: {
        Args: {
          p_cycle_id: string
          p_decision: Database["public"]["Enums"]["cycle_decision_t"]
          p_matter_id: string
          p_notes?: string
        }
        Returns: Json
      }
      matters_record_client_decision: {
        Args: {
          p_cycle_id: string
          p_decision: Database["public"]["Enums"]["cycle_decision_t"]
          p_matter_id: string
          p_notes?: string
        }
        Returns: Json
      }
      matters_request_transfer: {
        Args: {
          p_matter_id: string
          p_reason: string
          p_to_employee_id: string
        }
        Returns: Json
      }
      matters_send_for_client_approval: {
        Args: { p_matter_id: string }
        Returns: Json
      }
      matters_send_for_filing: { Args: { p_matter_id: string }; Returns: Json }
      matters_submit_to_founder: {
        Args: { p_matter_id: string; p_notes?: string }
        Returns: Json
      }
      open_matter_step: {
        Args: {
          p_assigned_employee_id: string
          p_client_round_number: number
          p_company_id: string
          p_matter_id: string
          p_started_at?: string
          p_step_type: Database["public"]["Enums"]["step_type_t"]
        }
        Returns: {
          assigned_employee_id: string | null
          client_round_number: number
          company_id: string
          completed_at: string | null
          created_at: string
          due_at: string | null
          matter_id: string
          started_at: string
          status: Database["public"]["Enums"]["step_status_t"]
          step_instance_id: string
          step_type: Database["public"]["Enums"]["step_type_t"]
          tat_unit: Database["public"]["Enums"]["tat_unit_t"] | null
          tat_value: number | null
        }
        SetofOptions: {
          from: "*"
          to: "matter_steps"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      require_any_matter: {
        Args: { p_company_id: string; p_matter_id: string }
        Returns: {
          client_approved_in_current_round: boolean
          client_name: string | null
          client_round_counter: number
          company_id: string
          created_at: string
          created_by: string | null
          current_step: Database["public"]["Enums"]["matter_step_t"]
          employee_id: string
          founder_approved_in_current_round: boolean
          founder_id: string
          founder_iteration_counter: number
          matter_id: string
          status: Database["public"]["Enums"]["matter_status_t"]
          title: string
          type: Database["public"]["Enums"]["matter_type_t"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "matters"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      require_auth: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["CompositeTypes"]["auth_ctx"]
        SetofOptions: {
          from: "*"
          to: "auth_ctx"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      require_owned_matter: {
        Args: { p_company_id: string; p_matter_id: string; p_user_id: string }
        Returns: {
          client_approved_in_current_round: boolean
          client_name: string | null
          client_round_counter: number
          company_id: string
          created_at: string
          created_by: string | null
          current_step: Database["public"]["Enums"]["matter_step_t"]
          employee_id: string
          founder_approved_in_current_round: boolean
          founder_id: string
          founder_iteration_counter: number
          matter_id: string
          status: Database["public"]["Enums"]["matter_status_t"]
          title: string
          type: Database["public"]["Enums"]["matter_type_t"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "matters"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      resolve_step_tat: {
        Args: {
          p_company_id: string
          p_matter_id: string
          p_start_at: string
          p_step_type: Database["public"]["Enums"]["step_type_t"]
        }
        Returns: Record<string, unknown>
      }
      run_overdue_scan: { Args: Record<PropertyKey, never>; Returns: number }
      score_overdue_for_ref: {
        Args: {
          p_company_id: string
          p_description: string
          p_due_at: string
          p_employee_id: string
          p_event_type: Database["public"]["Enums"]["score_event_t"]
          p_ref_id: string
          p_ref_type: Database["public"]["Enums"]["score_ref_t"]
          p_reference_at: string
        }
        Returns: number
      }
      scoring_get_my_summary: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      scoring_get_summary: {
        Args: { p_role?: Database["public"]["Enums"]["role_t"] }
        Returns: Json
      }
      scoring_overview: {
        Args: {
          p_days?: number
          p_role?: Database["public"]["Enums"]["role_t"]
        }
        Returns: Json
      }
      scoring_person: {
        Args: { p_days?: number; p_person_id?: string }
        Returns: Json
      }
      scoring_recompute_overdue_now: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      scoring_source: {
        Args: {
          p_ref_id: string
          p_ref_type: Database["public"]["Enums"]["score_ref_t"]
        }
        Returns: string
      }
      start_of_next_day: { Args: { ts: string }; Returns: string }
      super_admin_create_company: {
        Args: {
          p_color_primary?: string
          p_color_secondary?: string
          p_logo_url?: string
          p_max_users?: number
          p_name: string
          p_works_saturday?: boolean
          p_works_sunday?: boolean
        }
        Returns: Json
      }
      super_admin_get_compliance_modules: {
        Args: { p_company_id: string }
        Returns: Json
      }
      super_admin_list_companies: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      super_admin_set_compliance_modules: {
        Args: {
          p_company_id: string
          p_workflows: Database["public"]["Enums"]["compliance_workflow_t"][]
        }
        Returns: Json
      }
      super_admin_update_company: {
        Args: {
          p_color_primary?: string
          p_color_secondary?: string
          p_company_id: string
          p_court_appearances_enabled?: boolean
          p_logo_url?: string
          p_matters_enabled?: boolean
          p_max_users?: number
          p_name?: string
          p_status?: Database["public"]["Enums"]["company_status_t"]
          p_tasks_enabled?: boolean
          p_works_saturday?: boolean
          p_works_sunday?: boolean
        }
        Returns: Json
      }
      task_detail: { Args: { p_task_id: string }; Returns: Json }
      tasks_admin_delete: { Args: { p_task_id: string }; Returns: Json }
      tasks_admin_push_due_date: {
        Args: { p_new_due_at: string; p_notes?: string; p_task_id: string }
        Returns: Json
      }
      tasks_admin_update: {
        Args: {
          p_description: string
          p_priority: Database["public"]["Enums"]["task_priority_t"]
          p_task_id: string
          p_title: string
        }
        Returns: Json
      }
      tasks_create: {
        Args: {
          p_assigned_to: string
          p_description: string
          p_due_at: string
          p_priority: Database["public"]["Enums"]["task_priority_t"]
          p_title: string
        }
        Returns: Json
      }
      tasks_decide_push_request: {
        Args: {
          p_decision: Database["public"]["Enums"]["request_status_t"]
          p_notes?: string
          p_push_request_id: string
        }
        Returns: Json
      }
      tasks_request_push_due_date: {
        Args: {
          p_reason: string
          p_requested_due_at: string
          p_task_id: string
        }
        Returns: Json
      }
      tasks_update_status: {
        Args: {
          p_status: Database["public"]["Enums"]["task_status_t"]
          p_task_id: string
        }
        Returns: Json
      }
      working_days_late: {
        Args: { due_at: string; p_company_id: string; reference_at: string }
        Returns: number
      }
    }
    Enums: {
      company_status_t: "ACTIVE" | "SUSPENDED"
      compliance_workflow_t:
        | "GSTR1"
        | "GSTR3B"
        | "TDS_SALARIED"
        | "TDS_NON_SALARIED"
        | "ADVANCE_TAX"
        | "ACCOUNTING"
      cycle_decision_t: "PENDING" | "APPROVED" | "CHANGES_REQUESTED"
      cycle_type_t: "FOUNDER_REVIEW" | "CLIENT_REVIEW"
      filing_status_t: "IN_PROGRESS" | "COMPLETED" | "CANCELLED"
      gst_frequency_t: "MONTHLY" | "QUARTERLY"
      initiated_by_t: "ADMIN" | "EMPLOYEE"
      matter_status_t: "IN_PROGRESS" | "COMPLETED" | "CANCELLED"
      matter_step_t:
        | "DRAFTING_STEP1"
        | "DRAFTING_STEP2"
        | "AWAITING_FOUNDER_REVIEW"
        | "REVISING_AFTER_FOUNDER_NOTES"
        | "READY_FOR_CLIENT_SEND"
        | "AWAITING_CLIENT_REVIEW"
        | "REVISING_AFTER_CLIENT_CHANGES"
        | "READY_FOR_FILING"
        | "AWAITING_FILING_COMPLETION"
        | "COMPLETED"
      matter_type_t: "LITIGATION" | "NON_LITIGATION"
      push_status_t: "PENDING" | "APPROVED" | "REJECTED" | "AUTO_APPROVED"
      recurrence_unit_t: "DAYS" | "WEEKS" | "MONTHS"
      request_status_t: "PENDING" | "APPROVED" | "REJECTED"
      role_t: "FOUNDER_ADMIN" | "EMPLOYEE" | "SUPER_ADMIN" | "CLIENT"
      score_event_t:
        | "FOUNDER_RESUBMISSION"
        | "OVERDUE_STEP"
        | "OVERDUE_TASK"
        | "ADMIN_ADJUSTMENT"
        | "CLIENT_DATA_NOT_PROVIDED"
      score_ref_t:
        | "MATTER_APPROVAL"
        | "MATTER_STEP"
        | "TASK"
        | "WORKFLOW_INSTANCE_STEP"
        | "WORKFLOW_INSTANCE_DECISION"
        | "COMPLIANCE_FILING"
      step_status_t:
        | "IN_PROGRESS"
        | "PENDING"
        | "BREACHED_OPEN"
        | "DONE"
        | "BREACHED_DONE"
      step_type_t:
        | "STEP1_DATES_NOTES"
        | "STEP2_BRIEF"
        | "CLIENT_APPROVAL_SEND"
        | "FILING"
      task_priority_t: "LOW" | "MEDIUM" | "HIGH" | "URGENT"
      task_status_t: "OPEN" | "IN_PROGRESS" | "DONE" | "CANCELLED"
      tat_unit_t: "DAYS" | "HOURS"
      user_status_t: "ACTIVE" | "DISABLED"
    }
    CompositeTypes: {
      auth_ctx: {
        user_id: string | null
        role: string | null
        company_id: string | null
      }
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      company_status_t: ["ACTIVE", "SUSPENDED"],
      compliance_workflow_t: [
        "GSTR1",
        "GSTR3B",
        "TDS_SALARIED",
        "TDS_NON_SALARIED",
        "ADVANCE_TAX",
        "ACCOUNTING",
      ],
      cycle_decision_t: ["PENDING", "APPROVED", "CHANGES_REQUESTED"],
      cycle_type_t: ["FOUNDER_REVIEW", "CLIENT_REVIEW"],
      filing_status_t: ["IN_PROGRESS", "COMPLETED", "CANCELLED"],
      gst_frequency_t: ["MONTHLY", "QUARTERLY"],
      initiated_by_t: ["ADMIN", "EMPLOYEE"],
      matter_status_t: ["IN_PROGRESS", "COMPLETED", "CANCELLED"],
      matter_step_t: [
        "DRAFTING_STEP1",
        "DRAFTING_STEP2",
        "AWAITING_FOUNDER_REVIEW",
        "REVISING_AFTER_FOUNDER_NOTES",
        "READY_FOR_CLIENT_SEND",
        "AWAITING_CLIENT_REVIEW",
        "REVISING_AFTER_CLIENT_CHANGES",
        "READY_FOR_FILING",
        "AWAITING_FILING_COMPLETION",
        "COMPLETED",
      ],
      matter_type_t: ["LITIGATION", "NON_LITIGATION"],
      push_status_t: ["PENDING", "APPROVED", "REJECTED", "AUTO_APPROVED"],
      recurrence_unit_t: ["DAYS", "WEEKS", "MONTHS"],
      request_status_t: ["PENDING", "APPROVED", "REJECTED"],
      role_t: ["FOUNDER_ADMIN", "EMPLOYEE", "SUPER_ADMIN", "CLIENT"],
      score_event_t: [
        "FOUNDER_RESUBMISSION",
        "OVERDUE_STEP",
        "OVERDUE_TASK",
        "ADMIN_ADJUSTMENT",
        "CLIENT_DATA_NOT_PROVIDED",
      ],
      score_ref_t: [
        "MATTER_APPROVAL",
        "MATTER_STEP",
        "TASK",
        "WORKFLOW_INSTANCE_STEP",
        "WORKFLOW_INSTANCE_DECISION",
        "COMPLIANCE_FILING",
      ],
      step_status_t: [
        "IN_PROGRESS",
        "PENDING",
        "BREACHED_OPEN",
        "DONE",
        "BREACHED_DONE",
      ],
      step_type_t: [
        "STEP1_DATES_NOTES",
        "STEP2_BRIEF",
        "CLIENT_APPROVAL_SEND",
        "FILING",
      ],
      task_priority_t: ["LOW", "MEDIUM", "HIGH", "URGENT"],
      task_status_t: ["OPEN", "IN_PROGRESS", "DONE", "CANCELLED"],
      tat_unit_t: ["DAYS", "HOURS"],
      user_status_t: ["ACTIVE", "DISABLED"],
    },
  },
} as const
