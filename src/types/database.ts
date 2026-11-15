// Placeholder written by hand to match supabase/migrations/0001_foundation.sql.
// Regenerate from the linked project with `npm run db:types` (this file will be overwritten).

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      jurisdictions: {
        Row: {
          code: string;
          coverage: Database["public"]["Enums"]["coverage_level"];
          created_at: string;
          has_regions: boolean;
          id: string;
          is_active: boolean;
          level: string;
          name: string;
          parent_id: string | null;
          sort_order: number;
        };
        Insert: {
          code: string;
          coverage?: Database["public"]["Enums"]["coverage_level"];
          created_at?: string;
          has_regions?: boolean;
          id?: string;
          is_active?: boolean;
          level: string;
          name: string;
          parent_id?: string | null;
          sort_order?: number;
        };
        Update: {
          code?: string;
          coverage?: Database["public"]["Enums"]["coverage_level"];
          created_at?: string;
          has_regions?: boolean;
          id?: string;
          is_active?: boolean;
          level?: string;
          name?: string;
          parent_id?: string | null;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "jurisdictions_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "jurisdictions";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          default_jurisdiction_id: string | null;
          full_name: string | null;
          id: string;
          onboarding_completed: boolean;
          role: Database["public"]["Enums"]["user_role"];
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          default_jurisdiction_id?: string | null;
          full_name?: string | null;
          id: string;
          onboarding_completed?: boolean;
          role?: Database["public"]["Enums"]["user_role"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          default_jurisdiction_id?: string | null;
          full_name?: string | null;
          id?: string;
          onboarding_completed?: boolean;
          role?: Database["public"]["Enums"]["user_role"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_default_jurisdiction_id_fkey";
            columns: ["default_jurisdiction_id"];
            isOneToOne: false;
            referencedRelation: "jurisdictions";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      coverage_level: "full" | "partial" | "coming_soon";
      user_role: "client" | "lawyer" | "firm_admin" | "platform_admin";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"];
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];
