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
          onboarding_completed?: boolean
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_jurisdiction_id?: string | null
          full_name?: string | null
          id?: string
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
      admin_set_verification: {
        Args: {
          p_lawyer_id: string
          p_reason?: string
          p_status: Database["public"]["Enums"]["verification_status"]
        }
        Returns: undefined
      }
      is_lawyer_role: { Args: { uid: string }; Returns: boolean }
      is_platform_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_privileged_context: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      jurisdiction_scope: { Args: { jid: string }; Returns: string[] }
      lawyer_submission_gaps: {
        Args: { p_lawyer_id: string }
        Returns: string[]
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
    }
    Enums: {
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
