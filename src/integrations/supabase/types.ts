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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      active_timers: {
        Row: {
          id: string
          project_id: string
          started_at: string
          task_id: string
          user_id: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          project_id: string
          started_at?: string
          task_id: string
          user_id: string
          user_name?: string
        }
        Update: {
          id?: string
          project_id?: string
          started_at?: string
          task_id?: string
          user_id?: string
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "active_timers_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "active_timers_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_followups: {
        Row: {
          approval_last_reminder_at: string | null
          approval_reminders: number
          asked_at: string
          coordenador_id: string | null
          coordinator_decided_at: string | null
          coordinator_decided_by: string | null
          coordinator_decision: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision: string | null
          id: string
          is_test: boolean
          last_reminder_at: string | null
          old_end_date: string | null
          planning_decided_at: string | null
          planning_decided_by: string | null
          planning_decision: string | null
          projetista_id: string
          proposed_end_date: string | null
          reason_category: string | null
          reason_summary: string | null
          reminders: number
          replied_at: string | null
          reply_text: string | null
          status: string
          task_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approval_last_reminder_at?: string | null
          approval_reminders?: number
          asked_at?: string
          coordenador_id?: string | null
          coordinator_decided_at?: string | null
          coordinator_decided_by?: string | null
          coordinator_decision?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision?: string | null
          id?: string
          is_test?: boolean
          last_reminder_at?: string | null
          old_end_date?: string | null
          planning_decided_at?: string | null
          planning_decided_by?: string | null
          planning_decision?: string | null
          projetista_id: string
          proposed_end_date?: string | null
          reason_category?: string | null
          reason_summary?: string | null
          reminders?: number
          replied_at?: string | null
          reply_text?: string | null
          status?: string
          task_id: string
          updated_at?: string
        }
        Update: {
          approval_last_reminder_at?: string | null
          approval_reminders?: number
          asked_at?: string
          coordenador_id?: string | null
          coordinator_decided_at?: string | null
          coordinator_decided_by?: string | null
          coordinator_decision?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision?: string | null
          id?: string
          is_test?: boolean
          last_reminder_at?: string | null
          old_end_date?: string | null
          planning_decided_at?: string | null
          planning_decided_by?: string | null
          planning_decision?: string | null
          projetista_id?: string
          proposed_end_date?: string | null
          reason_category?: string | null
          reason_summary?: string | null
          reminders?: number
          replied_at?: string | null
          reply_text?: string | null
          status?: string
          task_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_followups_coordenador_id_fkey"
            columns: ["coordenador_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_followups_coordinator_decided_by_fkey"
            columns: ["coordinator_decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_followups_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_followups_planning_decided_by_fkey"
            columns: ["planning_decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_followups_projetista_id_fkey"
            columns: ["projetista_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_followups_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_secrets: {
        Row: {
          cron_token: string
          id: number
        }
        ComputedFields: never
        Insert: {
          cron_token: string
          id?: number
        }
        Update: {
          cron_token?: string
          id?: number
        }
        Relationships: []
      }
      agent_settings: {
        Row: {
          auto_limit_business_days: number
          id: number
          last_run_date: string | null
          max_reminders: number
          mode: string
          pdf_cleanup_enabled: boolean
          planning_approver_id: string | null
          run_hour: number
          run_weekdays: number[]
          test_recipient_id: string | null
          updated_at: string
          validation_followups_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          auto_limit_business_days?: number
          id?: number
          last_run_date?: string | null
          max_reminders?: number
          mode?: string
          pdf_cleanup_enabled?: boolean
          planning_approver_id?: string | null
          run_hour?: number
          run_weekdays?: number[]
          test_recipient_id?: string | null
          updated_at?: string
          validation_followups_enabled?: boolean
        }
        Update: {
          auto_limit_business_days?: number
          id?: number
          last_run_date?: string | null
          max_reminders?: number
          mode?: string
          pdf_cleanup_enabled?: boolean
          planning_approver_id?: string | null
          run_hour?: number
          run_weekdays?: number[]
          test_recipient_id?: string | null
          updated_at?: string
          validation_followups_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "agent_settings_planning_approver_id_fkey"
            columns: ["planning_approver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_settings_test_recipient_id_fkey"
            columns: ["test_recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_validation_followups: {
        Row: {
          body: string
          coordinator_id: string | null
          created_at: string
          id: string
          is_test: boolean
          message_id: string | null
          missing_coordinator: boolean
          recipient_id: string
          run_date: string
          sent: boolean
          tasks: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          body: string
          coordinator_id?: string | null
          created_at?: string
          id?: string
          is_test?: boolean
          message_id?: string | null
          missing_coordinator?: boolean
          recipient_id: string
          run_date: string
          sent?: boolean
          tasks?: NonNullable<Json>
        }
        Update: {
          body?: string
          coordinator_id?: string | null
          created_at?: string
          id?: string
          is_test?: boolean
          message_id?: string | null
          missing_coordinator?: boolean
          recipient_id?: string
          run_date?: string
          sent?: boolean
          tasks?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "agent_validation_followups_coordinator_id_fkey"
            columns: ["coordinator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_validation_followups_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          changed_at: string
          changed_by: string | null
          changed_by_name: string | null
          changed_fields: string[] | null
          id: number
          new_data: Json | null
          old_data: Json | null
          record_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          changed_at?: string
          changed_by?: string | null
          changed_by_name?: string | null
          changed_fields?: string[] | null
          id?: number
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          changed_at?: string
          changed_by?: string | null
          changed_by_name?: string | null
          changed_fields?: string[] | null
          id?: number
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      bonus_config: {
        Row: {
          created_at: string
          end_date: string
          id: string
          start_date: string
          target_days: number
          updated_at: string
          working_days_after_discounts: number
          working_days_total: number
          year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          start_date: string
          target_days: number
          updated_at?: string
          working_days_after_discounts: number
          working_days_total: number
          year: number
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          start_date?: string
          target_days?: number
          updated_at?: string
          working_days_after_discounts?: number
          working_days_total?: number
          year?: number
        }
        Relationships: []
      }
      bonus_salary: {
        Row: {
          created_at: string
          gross_salary: number
          id: string
          updated_at: string
          user_id: string
          year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gross_salary?: number
          id?: string
          updated_at?: string
          user_id: string
          year: number
        }
        Update: {
          created_at?: string
          gross_salary?: number
          id?: string
          updated_at?: string
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          action_taken: string | null
          actions: Json | null
          body: string
          created_at: string
          demand_id: string | null
          followup_id: string | null
          id: string
          kind: string
          processed_at: string | null
          read_at: string | null
          sender: string
          task_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_taken?: string | null
          actions?: Json | null
          body: string
          created_at?: string
          demand_id?: string | null
          followup_id?: string | null
          id?: string
          kind?: string
          processed_at?: string | null
          read_at?: string | null
          sender: string
          task_id?: string | null
          user_id: string
        }
        Update: {
          action_taken?: string | null
          actions?: Json | null
          body?: string
          created_at?: string
          demand_id?: string | null
          followup_id?: string | null
          id?: string
          kind?: string
          processed_at?: string | null
          read_at?: string | null
          sender?: string
          task_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_demand_id_fkey"
            columns: ["demand_id"]
            isOneToOne: false
            referencedRelation: "demands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_followup_id_fkey"
            columns: ["followup_id"]
            isOneToOne: false
            referencedRelation: "agent_followups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      commercial_clients: {
        Row: {
          city: string | null
          contact_name: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
        }
        Update: {
          city?: string | null
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
        }
        Relationships: []
      }
      commercial_proposals: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          area_m2: number
          arquivo_ref_1: string | null
          arquivo_ref_2: string | null
          billing_mode: string
          client_id: string
          created_at: string
          disciplines: NonNullable<Json>
          discounts: NonNullable<Json>
          final_disciplines: NonNullable<Json>
          final_total_value: number
          id: string
          installment_count: number | null
          installment_start_month: number | null
          installment_start_year: number | null
          linked_project_id: string | null
          notes: string | null
          price_per_m2: NonNullable<Json>
          project_name: string
          proposal_date: string
          responsible_id: string
          scope: string
          status: string
          total_value: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          area_m2: number
          arquivo_ref_1?: string | null
          arquivo_ref_2?: string | null
          billing_mode?: string
          client_id: string
          created_at?: string
          disciplines?: NonNullable<Json>
          discounts?: NonNullable<Json>
          final_disciplines?: NonNullable<Json>
          final_total_value?: number
          id?: string
          installment_count?: number | null
          installment_start_month?: number | null
          installment_start_year?: number | null
          linked_project_id?: string | null
          notes?: string | null
          price_per_m2?: NonNullable<Json>
          project_name: string
          proposal_date?: string
          responsible_id: string
          scope?: string
          status?: string
          total_value?: number
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          area_m2?: number
          arquivo_ref_1?: string | null
          arquivo_ref_2?: string | null
          billing_mode?: string
          client_id?: string
          created_at?: string
          disciplines?: NonNullable<Json>
          discounts?: NonNullable<Json>
          final_disciplines?: NonNullable<Json>
          final_total_value?: number
          id?: string
          installment_count?: number | null
          installment_start_month?: number | null
          installment_start_year?: number | null
          linked_project_id?: string | null
          notes?: string | null
          price_per_m2?: NonNullable<Json>
          project_name?: string
          proposal_date?: string
          responsible_id?: string
          scope?: string
          status?: string
          total_value?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commercial_proposals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "commercial_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_proposals_linked_project_id_fkey"
            columns: ["linked_project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      coordenador_projetistas: {
        Row: {
          coordenador_id: string
          created_at: string
          id: string
          projetista_id: string | null
          projetista_nome: string
        }
        ComputedFields: never
        Insert: {
          coordenador_id: string
          created_at?: string
          id?: string
          projetista_id?: string | null
          projetista_nome: string
        }
        Update: {
          coordenador_id?: string
          created_at?: string
          id?: string
          projetista_id?: string | null
          projetista_nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "coordenador_projetistas_coordenador_id_fkey"
            columns: ["coordenador_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coordenador_projetistas_projetista_id_fkey"
            columns: ["projetista_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      demand_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          demand_id: string
          id: string
          kind: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          demand_id: string
          id?: string
          kind?: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          demand_id?: string
          id?: string
          kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "demand_comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demand_comments_demand_id_fkey"
            columns: ["demand_id"]
            isOneToOne: false
            referencedRelation: "demands"
            referencedColumns: ["id"]
          },
        ]
      }
      demands: {
        Row: {
          assigned_to: string | null
          coordenador_id: string | null
          created_at: string
          created_by: string
          demand_type: Database["public"]["Enums"]["demand_type"]
          description: string
          done_at: string | null
          id: string
          is_done: boolean
          kanban_assignee_id: string | null
          kanban_assignee_nome: string | null
          priority: number | null
          project_id: string
          source: string
          source_message_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          coordenador_id?: string | null
          created_at?: string
          created_by: string
          demand_type: Database["public"]["Enums"]["demand_type"]
          description: string
          done_at?: string | null
          id?: string
          is_done?: boolean
          kanban_assignee_id?: string | null
          kanban_assignee_nome?: string | null
          priority?: number | null
          project_id: string
          source?: string
          source_message_id?: string | null
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          coordenador_id?: string | null
          created_at?: string
          created_by?: string
          demand_type?: Database["public"]["Enums"]["demand_type"]
          description?: string
          done_at?: string | null
          id?: string
          is_done?: boolean
          kanban_assignee_id?: string | null
          kanban_assignee_nome?: string | null
          priority?: number | null
          project_id?: string
          source?: string
          source_message_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "demands_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demands_coordenador_id_fkey"
            columns: ["coordenador_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demands_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demands_kanban_assignee_id_fkey"
            columns: ["kanban_assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demands_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      meetings: {
        Row: {
          audio_path: string | null
          created_at: string
          created_by: string
          date: string
          end_time: string | null
          id: string
          minutes_text: string | null
          name: string
          pdf_path: string | null
          processing_status: string
          project_id: string
          speaker_map: Json | null
          start_time: string
          transcription: string | null
        }
        ComputedFields: never
        Insert: {
          audio_path?: string | null
          created_at?: string
          created_by: string
          date?: string
          end_time?: string | null
          id?: string
          minutes_text?: string | null
          name: string
          pdf_path?: string | null
          processing_status?: string
          project_id: string
          speaker_map?: Json | null
          start_time: string
          transcription?: string | null
        }
        Update: {
          audio_path?: string | null
          created_at?: string
          created_by?: string
          date?: string
          end_time?: string | null
          id?: string
          minutes_text?: string | null
          name?: string
          pdf_path?: string | null
          processing_status?: string
          project_id?: string
          speaker_map?: Json | null
          start_time?: string
          transcription?: string | null
        }
        Relationships: []
      }
      payables: {
        Row: {
          amount: number
          category: string
          created_at: string
          created_by: string
          description: string
          due_date: string
          id: string
          notes: string | null
          paid_date: string | null
          recurrent: boolean
          recurrent_day: number | null
          status: string
          supplier: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number
          category?: string
          created_at?: string
          created_by: string
          description: string
          due_date: string
          id?: string
          notes?: string | null
          paid_date?: string | null
          recurrent?: boolean
          recurrent_day?: number | null
          status?: string
          supplier?: string | null
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          created_by?: string
          description?: string
          due_date?: string
          id?: string
          notes?: string | null
          paid_date?: string | null
          recurrent?: boolean
          recurrent_day?: number | null
          status?: string
          supplier?: string | null
        }
        Relationships: []
      }
      pdf_annotations: {
        Row: {
          annotation_data: NonNullable<Json>
          attachment_id: string
          created_at: string
          id: string
          task_id: string
          updated_at: string
          user_id: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          annotation_data?: NonNullable<Json>
          attachment_id: string
          created_at?: string
          id?: string
          task_id: string
          updated_at?: string
          user_id: string
          user_name?: string
        }
        Update: {
          annotation_data?: NonNullable<Json>
          attachment_id?: string
          created_at?: string
          id?: string
          task_id?: string
          updated_at?: string
          user_id?: string
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "pdf_annotations_attachment_id_fkey"
            columns: ["attachment_id"]
            isOneToOne: false
            referencedRelation: "task_attachments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pdf_annotations_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      pdf_cleanup_runs: {
        Row: {
          by_bucket: NonNullable<Json>
          enabled: boolean
          error: string | null
          files_count: number
          id: number
          rows_deleted: number
          run_at: string
          total_bytes: number
          triggered_by: string
        }
        ComputedFields: never
        Insert: {
          by_bucket?: NonNullable<Json>
          enabled: boolean
          error?: string | null
          files_count?: number
          id?: number
          rows_deleted?: number
          run_at?: string
          total_bytes?: number
          triggered_by?: string
        }
        Update: {
          by_bucket?: NonNullable<Json>
          enabled?: boolean
          error?: string | null
          files_count?: number
          id?: number
          rows_deleted?: number
          run_at?: string
          total_bytes?: number
          triggered_by?: string
        }
        Relationships: []
      }
      profile_costs: {
        Row: {
          cost_per_hour: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cost_per_hour?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          cost_per_hour?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_costs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_name_aliases: {
        Row: {
          alias_norm: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alias_norm: string
          user_id: string
        }
        Update: {
          alias_norm?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_name_aliases_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          cost_per_hour: number | null
          created_at: string | null
          discipline: string | null
          email: string
          id: string
          is_coordenador: boolean
          monthly_capacity_hours: number | null
          name: string
          status: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          cost_per_hour?: number | null
          created_at?: string | null
          discipline?: string | null
          email?: string
          id: string
          is_coordenador?: boolean
          monthly_capacity_hours?: number | null
          name?: string
          status?: string
        }
        Update: {
          avatar_url?: string | null
          cost_per_hour?: number | null
          created_at?: string | null
          discipline?: string | null
          email?: string
          id?: string
          is_coordenador?: boolean
          monthly_capacity_hours?: number | null
          name?: string
          status?: string
        }
        Relationships: []
      }
      project_billing_schedule: {
        Row: {
          amount: number
          billing_month: number | null
          billing_year: number | null
          created_at: string
          created_by: string | null
          execution_month: number | null
          execution_year: number | null
          id: string
          project_id: string
          stage_key: string
          stage_label: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          billing_month?: number | null
          billing_year?: number | null
          created_at?: string
          created_by?: string | null
          execution_month?: number | null
          execution_year?: number | null
          id?: string
          project_id: string
          stage_key: string
          stage_label: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          billing_month?: number | null
          billing_year?: number | null
          created_at?: string
          created_by?: string | null
          execution_month?: number | null
          execution_year?: number | null
          id?: string
          project_id?: string
          stage_key?: string
          stage_label?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_billing_schedule_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_deliveries: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          project_id: string
          revision: string
          sent_by: string
          sent_date: string
          sheets: string | null
          stage_name: string
          task_ids: string[]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          project_id: string
          revision: string
          sent_by?: string
          sent_date?: string
          sheets?: string | null
          stage_name: string
          task_ids?: string[]
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          project_id?: string
          revision?: string
          sent_by?: string
          sent_date?: string
          sheets?: string | null
          stage_name?: string
          task_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "project_deliveries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_deliveries_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      project_financials: {
        Row: {
          created_at: string
          hours_sold: number
          project_id: string
          sale_value: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hours_sold?: number
          project_id: string
          sale_value?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          hours_sold?: number
          project_id?: string
          sale_value?: number
          updated_at?: string
        }
        Relationships: []
      }
      project_receipts: {
        Row: {
          contact: string | null
          created_at: string
          created_by: string | null
          description: string
          due_date: string | null
          gross_amount: number
          has_invoice: boolean
          id: string
          invoice_group: string | null
          invoice_number: string | null
          issue_date: string | null
          needs_review: boolean
          net_amount: number | null
          paid_date: string | null
          payment_method: string | null
          project_id: string
          review_note: string | null
          source: string
          source_ref: string | null
          split_pct: number | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact?: string | null
          created_at?: string
          created_by?: string | null
          description: string
          due_date?: string | null
          gross_amount: number
          has_invoice?: boolean
          id?: string
          invoice_group?: string | null
          invoice_number?: string | null
          issue_date?: string | null
          needs_review?: boolean
          net_amount?: number | null
          paid_date?: string | null
          payment_method?: string | null
          project_id: string
          review_note?: string | null
          source?: string
          source_ref?: string | null
          split_pct?: number | null
          status: string
          updated_at?: string
        }
        Update: {
          contact?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          due_date?: string | null
          gross_amount?: number
          has_invoice?: boolean
          id?: string
          invoice_group?: string | null
          invoice_number?: string | null
          issue_date?: string | null
          needs_review?: boolean
          net_amount?: number | null
          paid_date?: string | null
          payment_method?: string | null
          project_id?: string
          review_note?: string | null
          source?: string
          source_ref?: string | null
          split_pct?: number | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_receipts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          client: string
          client_id: string | null
          created_at: string
          deadline: string
          discipline: string
          hours_worked: number
          id: string
          name: string
          responsible: string
          revisions: NonNullable<Json>
          stages: NonNullable<Json>
          start_date: string
          status: string
          team: string[]
        }
        ComputedFields: never
        Insert: {
          client: string
          client_id?: string | null
          created_at?: string
          deadline: string
          discipline: string
          hours_worked?: number
          id?: string
          name: string
          responsible: string
          revisions?: NonNullable<Json>
          stages?: NonNullable<Json>
          start_date: string
          status?: string
          team?: string[]
        }
        Update: {
          client?: string
          client_id?: string | null
          created_at?: string
          deadline?: string
          discipline?: string
          hours_worked?: number
          id?: string
          name?: string
          responsible?: string
          revisions?: NonNullable<Json>
          stages?: NonNullable<Json>
          start_date?: string
          status?: string
          team?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "commercial_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      proposal_billing_schedule: {
        Row: {
          amount: number
          billing_month: number
          billing_year: number
          created_at: string
          created_by: string | null
          discipline_key: string
          discipline_label: string
          execution_month: number | null
          execution_year: number | null
          id: string
          installment_count: number | null
          is_installment: boolean
          percentage: number
          proposal_id: string
          stage_key: string
          stage_label: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          billing_month: number
          billing_year: number
          created_at?: string
          created_by?: string | null
          discipline_key?: string
          discipline_label?: string
          execution_month?: number | null
          execution_year?: number | null
          id?: string
          installment_count?: number | null
          is_installment?: boolean
          percentage?: number
          proposal_id: string
          stage_key: string
          stage_label: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          billing_month?: number
          billing_year?: number
          created_at?: string
          created_by?: string | null
          discipline_key?: string
          discipline_label?: string
          execution_month?: number | null
          execution_year?: number | null
          id?: string
          installment_count?: number | null
          is_installment?: boolean
          percentage?: number
          proposal_id?: string
          stage_key?: string
          stage_label?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "proposal_billing_schedule_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposal_billing_schedule_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "commercial_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      receivables: {
        Row: {
          amount: number
          category: string
          client_name: string
          competence_date: string | null
          created_at: string
          created_by: string
          description: string
          due_date: string
          id: string
          installment_number: string | null
          nf_number: string | null
          notes: string | null
          project_id: string | null
          proposal_id: string | null
          received_date: string | null
          status: string
          tax_percentage: number | null
        }
        ComputedFields: never
        Insert: {
          amount?: number
          category?: string
          client_name: string
          competence_date?: string | null
          created_at?: string
          created_by: string
          description: string
          due_date: string
          id?: string
          installment_number?: string | null
          nf_number?: string | null
          notes?: string | null
          project_id?: string | null
          proposal_id?: string | null
          received_date?: string | null
          status?: string
          tax_percentage?: number | null
        }
        Update: {
          amount?: number
          category?: string
          client_name?: string
          competence_date?: string | null
          created_at?: string
          created_by?: string
          description?: string
          due_date?: string
          id?: string
          installment_number?: string | null
          nf_number?: string | null
          notes?: string | null
          project_id?: string | null
          proposal_id?: string | null
          received_date?: string | null
          status?: string
          tax_percentage?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "receivables_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receivables_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "commercial_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      removed_task_files: {
        Row: {
          bucket: string
          file_name: string | null
          file_path: string
          id: string
          removed_at: string
          task_id: string | null
        }
        ComputedFields: never
        Insert: {
          bucket: string
          file_name?: string | null
          file_path: string
          id?: string
          removed_at?: string
          task_id?: string | null
        }
        Update: {
          bucket?: string
          file_name?: string | null
          file_path?: string
          id?: string
          removed_at?: string
          task_id?: string | null
        }
        Relationships: []
      }
      schedule_allocations: {
        Row: {
          coordenador_id: string
          created_at: string
          created_by: string
          date: string
          entry_type: string
          id: string
          label: string | null
          notes: string | null
          project_id: string | null
          projetista_id: string | null
          projetista_nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coordenador_id: string
          created_at?: string
          created_by: string
          date: string
          entry_type?: string
          id?: string
          label?: string | null
          notes?: string | null
          project_id?: string | null
          projetista_id?: string | null
          projetista_nome: string
          updated_at?: string
        }
        Update: {
          coordenador_id?: string
          created_at?: string
          created_by?: string
          date?: string
          entry_type?: string
          id?: string
          label?: string | null
          notes?: string | null
          project_id?: string | null
          projetista_id?: string | null
          projetista_nome?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_allocations_coordenador_id_fkey"
            columns: ["coordenador_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_allocations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_allocations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_allocations_projetista_id_fkey"
            columns: ["projetista_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      task_attachments: {
        Row: {
          created_at: string
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          sheet_title: string
          task_id: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_path: string
          file_size?: number | null
          id?: string
          sheet_title?: string
          task_id: string
          uploaded_by: string
        }
        Update: {
          created_at?: string
          file_name?: string
          file_path?: string
          file_size?: number | null
          id?: string
          sheet_title?: string
          task_id?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_attachments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string | null
          id: string
          parent_id: string | null
          task_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string | null
          id?: string
          parent_id?: string | null
          task_id: string
          title: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string | null
          id?: string
          parent_id?: string | null
          task_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "task_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_comments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_review_comments: {
        Row: {
          comment: string
          created_at: string
          id: string
          page: number | null
          task_id: string
          user_id: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          comment: string
          created_at?: string
          id?: string
          page?: number | null
          task_id: string
          user_id: string
          user_name?: string
        }
        Update: {
          comment?: string
          created_at?: string
          id?: string
          page?: number | null
          task_id?: string
          user_id?: string
          user_name?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          created_at: string
          discipline: string
          end_date: string | null
          estimated_hours: number
          hours_worked: number
          id: string
          name: string
          parent_task_id: string | null
          project_id: string
          rejection_reason: string | null
          responsible: string | null
          sent_revision: string | null
          sent_to_client_at: string | null
          sent_to_client_by: string | null
          stage_name: string
          start_date: string | null
          status: string
          status_changed_at: string | null
          validation_due_date: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discipline: string
          end_date?: string | null
          estimated_hours?: number
          hours_worked?: number
          id?: string
          name: string
          parent_task_id?: string | null
          project_id: string
          rejection_reason?: string | null
          responsible?: string | null
          sent_revision?: string | null
          sent_to_client_at?: string | null
          sent_to_client_by?: string | null
          stage_name: string
          start_date?: string | null
          status?: string
          status_changed_at?: string | null
          validation_due_date?: string | null
        }
        Update: {
          created_at?: string
          discipline?: string
          end_date?: string | null
          estimated_hours?: number
          hours_worked?: number
          id?: string
          name?: string
          parent_task_id?: string | null
          project_id?: string
          rejection_reason?: string | null
          responsible?: string | null
          sent_revision?: string | null
          sent_to_client_at?: string | null
          sent_to_client_by?: string | null
          stage_name?: string
          start_date?: string | null
          status?: string
          status_changed_at?: string | null
          validation_due_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tasks_parent_task_id_fkey"
            columns: ["parent_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_sent_to_client_by_fkey"
            columns: ["sent_to_client_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      time_entries: {
        Row: {
          created_at: string
          date: string
          duration_minutes: number
          end_time: string
          id: string
          project_id: string
          start_time: string
          task_id: string
          user_id: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date?: string
          duration_minutes?: number
          end_time: string
          id?: string
          project_id: string
          start_time: string
          task_id: string
          user_id: string
          user_name: string
        }
        Update: {
          created_at?: string
          date?: string
          duration_minutes?: number
          end_time?: string
          id?: string
          project_id?: string
          start_time?: string
          task_id?: string
          user_id?: string
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      project_receipt_totals: {
        Row: {
          em_aberto: number | null
          previsto: number | null
          project_id: string | null
          recebido_bruto: number | null
          recebido_liquido: number | null
          saldo_a_receber: number | null
          sale_value: number | null
          sem_valor_venda: boolean | null
          vencido: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      agent_planning_approver: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      fn_agent_cobranca_tick: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      fn_finish_chat_pedido: {
        Args: { _actor: string; _demand_id: string; _kind: string }
        Returns: boolean
      }
      fn_limpeza_pdfs_tick: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      fn_next_business_day: { Args: { _d: string }; Returns: string }
      fn_norm_nome: { Args: { t: string }; Returns: string }
      fn_pdf_cleanup_candidates: {
        Args: { _days?: number }
        Returns: {
          bucket_id: string
          created_at: string
          name: string
          size: number
        }[]
      }
      fn_resolve_profile: { Args: { nome: string }; Returns: string }
      fn_respond_chat_pedido: {
        Args: { _actor: string; _body: string; _demand_id: string }
        Returns: string
      }
      fn_send_tasks_to_client: {
        Args: { _revision?: string; _task_ids: string[] }
        Returns: number
      }
      fn_start_timer: {
        Args: { _project_id: string; _task_id: string }
        Returns: undefined
      }
      fn_stop_timer: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_stop_timer_for_user: { Args: { _user_id: string }; Returns: undefined }
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_aal2: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_active_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_fin_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: {
      app_role:
        | "admin_geral"
        | "admin"
        | "planejamento"
        | "coordenador"
        | "projetista"
      demand_type:
        | "estrutura"
        | "alvenaria_estrutural"
        | "hidraulica"
        | "eletrica"
    }
    CompositeTypes: {
      [_ in never]: never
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
      app_role: [
        "admin_geral",
        "admin",
        "planejamento",
        "coordenador",
        "projetista",
      ],
      demand_type: [
        "estrutura",
        "alvenaria_estrutural",
        "hidraulica",
        "eletrica",
      ],
    },
  },
} as const
