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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      admin_actions: {
        Row: {
          action: string
          admin_id: string | null
          created_at: string
          id: string
          reason: string | null
          target_id: string | null
          target_table: string
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          target_id?: string | null
          target_table: string
        }
        Update: {
          action?: string
          admin_id?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          target_id?: string | null
          target_table?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_actions_admin_id_fkey"
            columns: ["admin_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage: {
        Row: {
          called_llm: boolean
          created_at: string
          id: string
          input_tokens: number
          kind: string
          output_tokens: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          called_llm?: boolean
          created_at?: string
          id?: string
          input_tokens?: number
          kind: string
          output_tokens?: number
          user_id: string
        }
        Update: {
          called_llm?: boolean
          created_at?: string
          id?: string
          input_tokens?: number
          kind?: string
          output_tokens?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      case_summaries: {
        Row: {
          created_at: string
          document_id: string | null
          id: string
          jurisdiction_id: string
          source_note: string
          summary: NonNullable<Json>
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document_id?: string | null
          id?: string
          jurisdiction_id: string
          source_note: string
          summary: NonNullable<Json>
          title: string
          user_id?: string
        }
        Update: {
          created_at?: string
          document_id?: string | null
          id?: string
          jurisdiction_id?: string
          source_note?: string
          summary?: NonNullable<Json>
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_summaries_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "legal_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_summaries_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_summaries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          chat_id: string
          citations: NonNullable<Json>
          content: string
          created_at: string
          id: string
          role: Database["public"]["Enums"]["chat_role"]
          status: Database["public"]["Enums"]["chat_message_status"]
        }
        ComputedFields: never
        Insert: {
          chat_id: string
          citations?: NonNullable<Json>
          content: string
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["chat_role"]
          status?: Database["public"]["Enums"]["chat_message_status"]
        }
        Update: {
          chat_id?: string
          citations?: NonNullable<Json>
          content?: string
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["chat_role"]
          status?: Database["public"]["Enums"]["chat_message_status"]
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "chats"
            referencedColumns: ["id"]
          },
        ]
      }
      chats: {
        Row: {
          created_at: string
          id: string
          jurisdiction_id: string
          mode: Database["public"]["Enums"]["chat_mode"]
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          jurisdiction_id: string
          mode: Database["public"]["Enums"]["chat_mode"]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          jurisdiction_id?: string
          mode?: Database["public"]["Enums"]["chat_mode"]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chats_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chats_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      connections: {
        Row: {
          client_id: string | null
          closed_at: string | null
          closed_by: string | null
          created_at: string
          id: string
          jurisdiction_id: string | null
          lawyer_id: string | null
          practice_area_id: string | null
          request_id: string | null
          status: Database["public"]["Enums"]["connection_status"]
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          closed_at?: string | null
          closed_by?: string | null
          created_at?: string
          id?: string
          jurisdiction_id?: string | null
          lawyer_id?: string | null
          practice_area_id?: string | null
          request_id?: string | null
          status?: Database["public"]["Enums"]["connection_status"]
        }
        Update: {
          client_id?: string | null
          closed_at?: string | null
          closed_by?: string | null
          created_at?: string
          id?: string
          jurisdiction_id?: string | null
          lawyer_id?: string | null
          practice_area_id?: string | null
          request_id?: string | null
          status?: Database["public"]["Enums"]["connection_status"]
        }
        Relationships: [
          {
            foreignKeyName: "connections_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "connections_closed_by_fkey"
            columns: ["closed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "connections_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "connections_lawyer_id_fkey"
            columns: ["lawyer_id"]
            isOneToOne: false
            referencedRelation: "lawyer_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "connections_practice_area_id_fkey"
            columns: ["practice_area_id"]
            isOneToOne: false
            referencedRelation: "practice_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "connections_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "matter_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      consent_evidence: {
        Row: {
          archived_on: string
          granted_on: string
          id: string
          scope: Database["public"]["Enums"]["consent_scope"]
          withdrawn_on: string | null
          wording_version: string
        }
        ComputedFields: never
        Insert: {
          archived_on?: string
          granted_on: string
          id?: string
          scope: Database["public"]["Enums"]["consent_scope"]
          withdrawn_on?: string | null
          wording_version: string
        }
        Update: {
          archived_on?: string
          granted_on?: string
          id?: string
          scope?: Database["public"]["Enums"]["consent_scope"]
          withdrawn_on?: string | null
          wording_version?: string
        }
        Relationships: []
      }
      consents: {
        Row: {
          client_id: string
          granted_at: string
          id: string
          lawyer_id: string
          request_id: string
          scope: Database["public"]["Enums"]["consent_scope"]
          withdrawn_at: string | null
          wording_version: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          granted_at?: string
          id?: string
          lawyer_id: string
          request_id: string
          scope: Database["public"]["Enums"]["consent_scope"]
          withdrawn_at?: string | null
          wording_version: string
        }
        Update: {
          client_id?: string
          granted_at?: string
          id?: string
          lawyer_id?: string
          request_id?: string
          scope?: Database["public"]["Enums"]["consent_scope"]
          withdrawn_at?: string | null
          wording_version?: string
        }
        Relationships: [
          {
            foreignKeyName: "consents_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consents_lawyer_id_fkey"
            columns: ["lawyer_id"]
            isOneToOne: false
            referencedRelation: "lawyer_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consents_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "matter_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      drafts: {
        Row: {
          content: string
          created_at: string
          id: string
          jurisdiction_id: string
          template_id: string
          updated_at: string
          user_id: string
          values: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          jurisdiction_id: string
          template_id: string
          updated_at?: string
          user_id?: string
          values: NonNullable<Json>
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          jurisdiction_id?: string
          template_id?: string
          updated_at?: string
          user_id?: string
          values?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "drafts_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drafts_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drafts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      email_log: {
        Row: {
          created_at: string
          error: string | null
          id: string
          kind: string
          ref_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          id?: string
          kind: string
          ref_id: string
          status: string
          user_id: string
        }
        Update: {
          created_at?: string
          error?: string | null
          id?: string
          kind?: string
          ref_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ingestion_runs: {
        Row: {
          chunks_written: number
          documents_processed: number
          documents_skipped: number
          errors: NonNullable<Json>
          finished_at: string | null
          id: string
          notes: string | null
          started_at: string
          status: string
          tokens_embedded: number
        }
        ComputedFields: never
        Insert: {
          chunks_written?: number
          documents_processed?: number
          documents_skipped?: number
          errors?: NonNullable<Json>
          finished_at?: string | null
          id?: string
          notes?: string | null
          started_at?: string
          status?: string
          tokens_embedded?: number
        }
        Update: {
          chunks_written?: number
          documents_processed?: number
          documents_skipped?: number
          errors?: NonNullable<Json>
          finished_at?: string | null
          id?: string
          notes?: string | null
          started_at?: string
          status?: string
          tokens_embedded?: number
        }
        Relationships: []
      }
      jurisdictions: {
        Row: {
          code: string
          coverage: Database["public"]["Enums"]["coverage_level"]
          created_at: string
          has_regions: boolean
          id: string
          is_active: boolean
          level: string
          name: string
          parent_id: string | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          code: string
          coverage?: Database["public"]["Enums"]["coverage_level"]
          created_at?: string
          has_regions?: boolean
          id?: string
          is_active?: boolean
          level: string
          name: string
          parent_id?: string | null
          sort_order?: number
        }
        Update: {
          code?: string
          coverage?: Database["public"]["Enums"]["coverage_level"]
          created_at?: string
          has_regions?: boolean
          id?: string
          is_active?: boolean
          level?: string
          name?: string
          parent_id?: string | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "jurisdictions_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
        ]
      }
      lawyer_jurisdictions: {
        Row: {
          jurisdiction_id: string
          lawyer_id: string
        }
        ComputedFields: never
        Insert: {
          jurisdiction_id: string
          lawyer_id: string
        }
        Update: {
          jurisdiction_id?: string
          lawyer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lawyer_jurisdictions_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lawyer_jurisdictions_lawyer_id_fkey"
            columns: ["lawyer_id"]
            isOneToOne: false
            referencedRelation: "lawyer_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lawyer_practice_areas: {
        Row: {
          lawyer_id: string
          practice_area_id: string
        }
        ComputedFields: never
        Insert: {
          lawyer_id: string
          practice_area_id: string
        }
        Update: {
          lawyer_id?: string
          practice_area_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lawyer_practice_areas_lawyer_id_fkey"
            columns: ["lawyer_id"]
            isOneToOne: false
            referencedRelation: "lawyer_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lawyer_practice_areas_practice_area_id_fkey"
            columns: ["practice_area_id"]
            isOneToOne: false
            referencedRelation: "practice_areas"
            referencedColumns: ["id"]
          },
        ]
      }
      lawyer_profiles: {
        Row: {
          accepting_clients: boolean
          bio: string | null
          consultation_note: string | null
          contact_email: string | null
          created_at: string
          enrolment_number: string | null
          firm_name: string | null
          headline: string | null
          id: string
          languages: string[]
          nba_branch: string | null
          office_city: string | null
          phone: string | null
          photo_path: string | null
          rejection_reason: string | null
          submitted_at: string | null
          updated_at: string
          verification_expires_at: string | null
          verification_status: Database["public"]["Enums"]["verification_status"]
          verified_at: string | null
          verified_by: string | null
          year_of_call: number | null
        }
        ComputedFields: never
        Insert: {
          accepting_clients?: boolean
          bio?: string | null
          consultation_note?: string | null
          contact_email?: string | null
          created_at?: string
          enrolment_number?: string | null
          firm_name?: string | null
          headline?: string | null
          id: string
          languages?: string[]
          nba_branch?: string | null
          office_city?: string | null
          phone?: string | null
          photo_path?: string | null
          rejection_reason?: string | null
          submitted_at?: string | null
          updated_at?: string
          verification_expires_at?: string | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
          verified_at?: string | null
          verified_by?: string | null
          year_of_call?: number | null
        }
        Update: {
          accepting_clients?: boolean
          bio?: string | null
          consultation_note?: string | null
          contact_email?: string | null
          created_at?: string
          enrolment_number?: string | null
          firm_name?: string | null
          headline?: string | null
          id?: string
          languages?: string[]
          nba_branch?: string | null
          office_city?: string | null
          phone?: string | null
          photo_path?: string | null
          rejection_reason?: string | null
          submitted_at?: string | null
          updated_at?: string
          verification_expires_at?: string | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
          verified_at?: string | null
          verified_by?: string | null
          year_of_call?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "lawyer_profiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lawyer_profiles_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      legal_chunks: {
        Row: {
          chunk_index: number
          content: string
          context: string
          created_at: string
          doc_type: Database["public"]["Enums"]["legal_doc_type"]
          document_id: string
          embedding: string | null
          embedding_model: string | null
          fts: unknown
          id: string
          jurisdiction_id: string
          kind: Database["public"]["Enums"]["legal_chunk_kind"]
          label: string | null
          token_count: number | null
        }
        ComputedFields: never
        Insert: {
          chunk_index: number
          content: string
          context: string
          created_at?: string
          doc_type: Database["public"]["Enums"]["legal_doc_type"]
          document_id: string
          embedding?: string | null
          embedding_model?: string | null
          fts?: never
          id?: string
          jurisdiction_id: string
          kind: Database["public"]["Enums"]["legal_chunk_kind"]
          label?: string | null
          token_count?: number | null
        }
        Update: {
          chunk_index?: number
          content?: string
          context?: string
          created_at?: string
          doc_type?: Database["public"]["Enums"]["legal_doc_type"]
          document_id?: string
          embedding?: string | null
          embedding_model?: string | null
          fts?: never
          id?: string
          jurisdiction_id?: string
          kind?: Database["public"]["Enums"]["legal_chunk_kind"]
          label?: string | null
          token_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "legal_chunks_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "legal_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "legal_chunks_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
        ]
      }
      legal_documents: {
        Row: {
          checksum: string
          citation: string | null
          court: string | null
          created_at: string
          decision_date: string | null
          doc_type: Database["public"]["Enums"]["legal_doc_type"]
          full_text: string
          id: string
          judges: string[] | null
          jurisdiction_id: string
          licence: string
          metadata: NonNullable<Json>
          short_title: string | null
          slug: string
          source_name: string
          source_url: string | null
          status: Database["public"]["Enums"]["legal_doc_status"]
          suit_number: string | null
          title: string
          updated_at: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          checksum: string
          citation?: string | null
          court?: string | null
          created_at?: string
          decision_date?: string | null
          doc_type: Database["public"]["Enums"]["legal_doc_type"]
          full_text: string
          id?: string
          judges?: string[] | null
          jurisdiction_id: string
          licence: string
          metadata?: NonNullable<Json>
          short_title?: string | null
          slug: string
          source_name: string
          source_url?: string | null
          status?: Database["public"]["Enums"]["legal_doc_status"]
          suit_number?: string | null
          title: string
          updated_at?: string
          year?: number | null
        }
        Update: {
          checksum?: string
          citation?: string | null
          court?: string | null
          created_at?: string
          decision_date?: string | null
          doc_type?: Database["public"]["Enums"]["legal_doc_type"]
          full_text?: string
          id?: string
          judges?: string[] | null
          jurisdiction_id?: string
          licence?: string
          metadata?: NonNullable<Json>
          short_title?: string | null
          slug?: string
          source_name?: string
          source_url?: string | null
          status?: Database["public"]["Enums"]["legal_doc_status"]
          suit_number?: string | null
          title?: string
          updated_at?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "legal_documents_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
        ]
      }
      matter_requests: {
        Row: {
          budget_range: string | null
          client_id: string
          created_at: string
          expires_at: string
          id: string
          jurisdiction_id: string
          practice_area_id: string
          source_chat_id: string | null
          status: Database["public"]["Enums"]["request_status"]
          summary: string
          updated_at: string
          urgency: Database["public"]["Enums"]["request_urgency"]
        }
        ComputedFields: never
        Insert: {
          budget_range?: string | null
          client_id: string
          created_at?: string
          expires_at?: string
          id?: string
          jurisdiction_id: string
          practice_area_id: string
          source_chat_id?: string | null
          status?: Database["public"]["Enums"]["request_status"]
          summary: string
          updated_at?: string
          urgency?: Database["public"]["Enums"]["request_urgency"]
        }
        Update: {
          budget_range?: string | null
          client_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          jurisdiction_id?: string
          practice_area_id?: string
          source_chat_id?: string | null
          status?: Database["public"]["Enums"]["request_status"]
          summary?: string
          updated_at?: string
          urgency?: Database["public"]["Enums"]["request_urgency"]
        }
        Relationships: [
          {
            foreignKeyName: "matter_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matter_requests_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matter_requests_practice_area_id_fkey"
            columns: ["practice_area_id"]
            isOneToOne: false
            referencedRelation: "practice_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matter_requests_source_chat_fk"
            columns: ["source_chat_id"]
            isOneToOne: false
            referencedRelation: "chats"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          attachment_name: string | null
          attachment_path: string | null
          body: string
          connection_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_name?: string | null
          attachment_path?: string | null
          body?: string
          connection_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
        }
        Update: {
          attachment_name?: string | null
          attachment_path?: string | null
          body?: string
          connection_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          email_connections: boolean
          email_messages: boolean
          email_requests: boolean
          email_verification: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          email_connections?: boolean
          email_messages?: boolean
          email_requests?: boolean
          email_verification?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          email_connections?: boolean
          email_messages?: boolean
          email_requests?: boolean
          email_verification?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          payload: NonNullable<Json>
          read_at: string | null
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          read_at?: string | null
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          read_at?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      practice_areas: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          default_jurisdiction_id: string | null
          full_name: string | null
          id: string
          is_blocked: boolean
          onboarding_completed: boolean
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_jurisdiction_id?: string | null
          full_name?: string | null
          id: string
          is_blocked?: boolean
          onboarding_completed?: boolean
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_jurisdiction_id?: string | null
          full_name?: string | null
          id?: string
          is_blocked?: boolean
          onboarding_completed?: boolean
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_default_jurisdiction_id_fkey"
            columns: ["default_jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limit_buckets: {
        Row: {
          hits: number
          key: string
          resets_at: string
        }
        ComputedFields: never
        Insert: {
          hits: number
          key: string
          resets_at: string
        }
        Update: {
          hits?: number
          key?: string
          resets_at?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          id: string
          reason: string
          reporter_id: string | null
          resolved_at: string | null
          status: string
          target_message_id: string | null
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason: string
          reporter_id?: string | null
          resolved_at?: string | null
          status?: string
          target_message_id?: string | null
          target_user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          reporter_id?: string | null
          resolved_at?: string | null
          status?: string
          target_message_id?: string | null
          target_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_target_message_id_fkey"
            columns: ["target_message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      request_recipients: {
        Row: {
          created_at: string
          decline_reason: string | null
          id: string
          lawyer_id: string
          request_id: string
          responded_at: string | null
          status: Database["public"]["Enums"]["recipient_status"]
          viewed_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decline_reason?: string | null
          id?: string
          lawyer_id: string
          request_id: string
          responded_at?: string | null
          status?: Database["public"]["Enums"]["recipient_status"]
          viewed_at?: string | null
        }
        Update: {
          created_at?: string
          decline_reason?: string | null
          id?: string
          lawyer_id?: string
          request_id?: string
          responded_at?: string | null
          status?: Database["public"]["Enums"]["recipient_status"]
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "request_recipients_lawyer_id_fkey"
            columns: ["lawyer_id"]
            isOneToOne: false
            referencedRelation: "lawyer_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_recipients_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "matter_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      templates: {
        Row: {
          body: string
          created_at: string
          description: string
          fields: NonNullable<Json>
          id: string
          is_active: boolean
          jurisdiction_id: string
          practice_area_id: string
          slug: string
          source_note: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          description?: string
          fields?: NonNullable<Json>
          id?: string
          is_active?: boolean
          jurisdiction_id: string
          practice_area_id: string
          slug: string
          source_note: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          description?: string
          fields?: NonNullable<Json>
          id?: string
          is_active?: boolean
          jurisdiction_id?: string
          practice_area_id?: string
          slug?: string
          source_note?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "templates_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "templates_practice_area_id_fkey"
            columns: ["practice_area_id"]
            isOneToOne: false
            referencedRelation: "practice_areas"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_documents: {
        Row: {
          file_name: string
          id: string
          kind: Database["public"]["Enums"]["verification_doc_kind"]
          lawyer_id: string
          storage_path: string
          uploaded_at: string
        }
        ComputedFields: never
        Insert: {
          file_name: string
          id?: string
          kind: Database["public"]["Enums"]["verification_doc_kind"]
          lawyer_id: string
          storage_path: string
          uploaded_at?: string
        }
        Update: {
          file_name?: string
          id?: string
          kind?: Database["public"]["Enums"]["verification_doc_kind"]
          lawyer_id?: string
          storage_path?: string
          uploaded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_documents_lawyer_id_fkey"
            columns: ["lawyer_id"]
            isOneToOne: false
            referencedRelation: "lawyer_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _notify: {
        Args: { p_payload: Json; p_type: string; p_user_id: string }
        Returns: undefined
      }
      _send_to_lawyers: {
        Args: {
          p_lawyer_ids: string[]
          p_request_id: string
          p_wording_version: string
        }
        Returns: number
      }
      account_available: { Args: { p_id: string }; Returns: boolean }
      admin_set_verification: {
        Args: {
          p_lawyer_id: string
          p_reason?: string
          p_status: Database["public"]["Enums"]["verification_status"]
        }
        Returns: undefined
      }
      attach_chat_to_request: {
        Args: {
          p_chat_id: string
          p_request_id: string
          p_wording_version: string
        }
        Returns: undefined
      }
      can_read_connection: {
        Args: { p_connection_id: string }
        Returns: boolean
      }
      can_read_shared_chat: { Args: { p_chat_id: string }; Returns: boolean }
      can_write_connection: {
        Args: { p_connection_id: string }
        Returns: boolean
      }
      chat_usage_today: { Args: Record<PropertyKey, never>; Returns: number }
      close_connection: {
        Args: { p_connection_id: string }
        Returns: undefined
      }
      confirm_connection: {
        Args: { p_recipient_id: string; p_wording_version: string }
        Returns: string
      }
      connection_contacts: {
        Args: { p_connection_id: string }
        Returns: {
          email: string
          firm_name: string
          full_name: string
          office_city: string
          phone: string
        }[]
      }
      create_matter_request: {
        Args: {
          p_budget_range: string
          p_jurisdiction_id: string
          p_lawyer_ids: string[]
          p_practice_area_id: string
          p_summary: string
          p_urgency: Database["public"]["Enums"]["request_urgency"]
          p_wording_version: string
        }
        Returns: string
      }
      erase_account_data: { Args: { p_user: string }; Returns: undefined }
      expire_requests: { Args: Record<PropertyKey, never>; Returns: number }
      has_active_consent: {
        Args: {
          p_lawyer_id: string
          p_request_id: string
          p_scope: Database["public"]["Enums"]["consent_scope"]
        }
        Returns: boolean
      }
      is_lawyer_role: { Args: { uid: string }; Returns: boolean }
      is_platform_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_privileged_context: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      jurisdiction_scope: { Args: { jid: string }; Returns: string[] }
      lawyer_cards: {
        Args: { p_ids: string[] }
        Returns: {
          full_name: string
          headline: string
          id: string
          office_city: string
          photo_path: string
        }[]
      }
      lawyer_request_inbox: {
        Args: Record<PropertyKey, never>
        Returns: {
          budget_range: string
          connection_id: string
          decline_reason: string
          expires_at: string
          jurisdiction_id: string
          practice_area_id: string
          recipient_id: string
          request_id: string
          request_status: Database["public"]["Enums"]["request_status"]
          responded_at: string
          sent_at: string
          status: Database["public"]["Enums"]["recipient_status"]
          summary: string
          urgency: Database["public"]["Enums"]["request_urgency"]
          viewed_at: string
        }[]
      }
      lawyer_response_rate: { Args: { p_lawyer_id: string }; Returns: number }
      lawyer_submission_gaps: {
        Args: { p_lawyer_id: string }
        Returns: string[]
      }
      mark_messages_read: { Args: { p_connection_id: string }; Returns: number }
      mark_notifications_read: { Args: { p_ids?: string[] }; Returns: number }
      mark_request_viewed: {
        Args: { p_recipient_id: string }
        Returns: undefined
      }
      match_lawyers: {
        Args: {
          p_jurisdiction_id: string
          p_language?: string
          p_limit?: number
          p_practice_area_id?: string
        }
        Returns: {
          firm_name: string
          full_name: string
          headline: string
          id: string
          languages: string[]
          match_jurisdiction_id: string
          office_city: string
          photo_path: string
          practice_areas: string[]
          response_rate: number
          scope_rank: number
          speaks_language: boolean
          verified_at: string
          year_of_call: number
        }[]
      }
      moderate_report: {
        Args: {
          p_block: boolean
          p_reason: string
          p_report: string
          p_status: string
        }
        Returns: undefined
      }
      my_connections: {
        Args: Record<PropertyKey, never>
        Returns: {
          closed_at: string
          created_at: string
          id: string
          jurisdiction_id: string
          other_party_id: string
          other_party_name: string
          other_party_photo_path: string
          other_party_role: string
          practice_area_id: string
          request_id: string
          status: Database["public"]["Enums"]["connection_status"]
          summary: string
        }[]
      }
      public_lawyer_profile: {
        Args: { p_id: string }
        Returns: {
          accepting_clients: boolean
          bio: string
          consultation_note: string
          firm_name: string
          full_name: string
          headline: string
          id: string
          jurisdiction_ids: string[]
          languages: string[]
          office_city: string
          photo_path: string
          practice_area_ids: string[]
          verified_at: string
          year_of_call: number
        }[]
      }
      reserve_ai_turn: {
        Args: { p_kind: string; p_limit: number; p_user: string }
        Returns: string
      }
      respond_to_request: {
        Args: { p_accept: boolean; p_reason?: string; p_recipient_id: string }
        Returns: undefined
      }
      retain_requests: { Args: Record<PropertyKey, never>; Returns: number }
      search_legal_chunks: {
        Args: {
          doc_types?: Database["public"]["Enums"]["legal_doc_type"][]
          jurisdiction_id: string
          match_count?: number
          query_embedding: string
          query_text: string
          rrf_k?: number
        }
        Returns: {
          chunk_id: string
          chunk_label: string
          citation: string
          content: string
          context: string
          court: string
          decision_date: string
          doc_type: Database["public"]["Enums"]["legal_doc_type"]
          document_id: string
          document_slug: string
          fts_rank: number
          jurisdiction_label: string
          licence: string
          score: number
          semantic_similarity: number
          short_title: string
          source_name: string
          source_url: string
          status: Database["public"]["Enums"]["legal_doc_status"]
          title: string
          year: number
        }[]
      }
      send_request: {
        Args: {
          p_lawyer_ids: string[]
          p_request_id: string
          p_wording_version: string
        }
        Returns: number
      }
      shared_chat_for_recipient: {
        Args: { p_recipient_id: string }
        Returns: {
          content: string
          created_at: string
          role: Database["public"]["Enums"]["chat_role"]
        }[]
      }
      submit_report: {
        Args: { p_message?: string; p_reason?: string; p_target_user?: string }
        Returns: string
      }
      take_rate_limit: {
        Args: { p_key: string; p_limit: number; p_seconds: number }
        Returns: boolean
      }
      withdraw_consent: { Args: { p_consent_id: string }; Returns: undefined }
      withdraw_request: { Args: { p_request_id: string }; Returns: undefined }
    }
    Enums: {
      chat_message_status: "ok" | "no_sources" | "error"
      chat_mode: "research" | "client_qa"
      chat_role: "user" | "assistant"
      connection_status: "active" | "closed"
      consent_scope: "summary" | "contact_details" | "chat_history"
      coverage_level: "full" | "partial" | "coming_soon"
      legal_chunk_kind:
        | "header"
        | "section"
        | "paragraphs"
        | "schedule"
        | "other"
      legal_doc_status:
        | "in_force"
        | "amended"
        | "repealed"
        | "overruled"
        | "unknown"
      legal_doc_type: "constitution" | "statute" | "regulation" | "case"
      recipient_status:
        | "sent"
        | "viewed"
        | "accepted"
        | "declined"
        | "expired"
        | "withdrawn"
      request_status: "open" | "matched" | "closed" | "withdrawn" | "expired"
      request_urgency: "low" | "normal" | "urgent"
      user_role: "client" | "lawyer" | "firm_admin" | "platform_admin"
      verification_doc_kind:
        | "call_certificate"
        | "practising_fee_receipt"
        | "id_document"
      verification_status:
        | "draft"
        | "pending"
        | "verified"
        | "rejected"
        | "suspended"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      chat_message_status: ["ok", "no_sources", "error"],
      chat_mode: ["research", "client_qa"],
      chat_role: ["user", "assistant"],
      connection_status: ["active", "closed"],
      consent_scope: ["summary", "contact_details", "chat_history"],
      coverage_level: ["full", "partial", "coming_soon"],
      legal_chunk_kind: [
        "header",
        "section",
        "paragraphs",
        "schedule",
        "other",
      ],
      legal_doc_status: [
        "in_force",
        "amended",
        "repealed",
        "overruled",
        "unknown",
      ],
      legal_doc_type: ["constitution", "statute", "regulation", "case"],
      recipient_status: [
        "sent",
        "viewed",
        "accepted",
        "declined",
        "expired",
        "withdrawn",
      ],
      request_status: ["open", "matched", "closed", "withdrawn", "expired"],
      request_urgency: ["low", "normal", "urgent"],
      user_role: ["client", "lawyer", "firm_admin", "platform_admin"],
      verification_doc_kind: [
        "call_certificate",
        "practising_fee_receipt",
        "id_document",
      ],
      verification_status: [
        "draft",
        "pending",
        "verified",
        "rejected",
        "suspended",
      ],
    },
  },
} as const
