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
      ingestion_runs: {
        Row: {
          chunks_written: number
          documents_processed: number
          documents_skipped: number
          errors: Json
          finished_at: string | null
          id: string
          notes: string | null
          started_at: string
          status: string
          tokens_embedded: number
        }
        Insert: {
          chunks_written?: number
          documents_processed?: number
          documents_skipped?: number
          errors?: Json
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
          errors?: Json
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
        Insert: {
          chunk_index: number
          content: string
          context: string
          created_at?: string
          doc_type: Database["public"]["Enums"]["legal_doc_type"]
          document_id: string
          embedding?: string | null
          embedding_model?: string | null
          fts?: unknown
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
          fts?: unknown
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
          metadata: Json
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
          metadata?: Json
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
          metadata?: Json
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_platform_admin: { Args: never; Returns: boolean }
      jurisdiction_scope: { Args: { jid: string }; Returns: string[] }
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
    },
  },
} as const
