export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      api_keys: {
        Row: {
          created_at: string
          household_id: string
          id: string
          key_hash: string
          key_prefix: string
          label: string
          last_used_at: string | null
          oauth_connection_id: string | null
          revoked_at: string | null
          scopes: string[]
          user_id: string
        }
        Insert: {
          created_at?: string
          household_id: string
          id?: string
          key_hash: string
          key_prefix: string
          label: string
          last_used_at?: string | null
          oauth_connection_id?: string | null
          revoked_at?: string | null
          scopes: string[]
          user_id: string
        }
        Update: {
          created_at?: string
          household_id?: string
          id?: string
          key_hash?: string
          key_prefix?: string
          label?: string
          last_used_at?: string | null
          oauth_connection_id?: string | null
          revoked_at?: string | null
          scopes?: string[]
          user_id?: string
        }
        Relationships: []
      }
      oauth_agent_connections: {
        Row: {
          api_key_id: string
          client_name: string
          created_at: string
          household_id: string
          id: string
          last_used_at: string | null
          oauth_client_id: string
          revoked_at: string | null
          scopes: string[]
          user_id: string
        }
        Insert: {
          api_key_id: string
          client_name: string
          created_at?: string
          household_id: string
          id?: string
          last_used_at?: string | null
          oauth_client_id: string
          revoked_at?: string | null
          scopes: string[]
          user_id: string
        }
        Update: {
          api_key_id?: string
          client_name?: string
          created_at?: string
          household_id?: string
          id?: string
          last_used_at?: string | null
          oauth_client_id?: string
          revoked_at?: string | null
          scopes?: string[]
          user_id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          color: string | null
          created_at: string
          household_id: string
          id: string
          month: number | null
          name: string | null
          sort_order: number
          updated_at: string | null
          year: number | null
        }
        Insert: {
          color?: string | null
          created_at?: string
          household_id: string
          id?: string
          month?: number | null
          name?: string | null
          sort_order?: number
          updated_at?: string | null
          year?: number | null
        }
        Update: {
          color?: string | null
          created_at?: string
          household_id?: string
          id?: string
          month?: number | null
          name?: string | null
          sort_order?: number
          updated_at?: string | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "categories_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "household"
            referencedColumns: ["id"]
          },
        ]
      }
      debts: {
        Row: {
          apr: number
          archived: boolean
          balance: number
          balance_as_of: string
          created_at: string
          due_day: number | null
          final_payment_date: string | null
          household_id: string
          id: string
          kind: string
          lender: string | null
          name: string
          notes: string | null
          original_balance: number
          planned_payment: number | null
          required_payment: number
          start_date: string | null
          term_months: number | null
          updated_at: string
        }
        Insert: {
          apr?: number
          archived?: boolean
          balance: number
          balance_as_of: string
          created_at?: string
          due_day?: number | null
          final_payment_date?: string | null
          household_id: string
          id?: string
          kind?: string
          lender?: string | null
          name: string
          notes?: string | null
          original_balance: number
          planned_payment?: number | null
          required_payment: number
          start_date?: string | null
          term_months?: number | null
          updated_at?: string
        }
        Update: {
          apr?: number
          archived?: boolean
          balance?: number
          balance_as_of?: string
          created_at?: string
          due_day?: number | null
          final_payment_date?: string | null
          household_id?: string
          id?: string
          kind?: string
          lender?: string | null
          name?: string
          notes?: string | null
          original_balance?: number
          planned_payment?: number | null
          required_payment?: number
          start_date?: string | null
          term_months?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "debts_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "household"
            referencedColumns: ["id"]
          },
        ]
      }
      household: {
        Row: {
          created_at: string
          id: string
          name: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          name?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string | null
        }
        Relationships: []
      }
      household_invitations: {
        Row: {
          created_at: string
          email: string
          household_id: string
          id: string
          invited_by: string
          status: string
        }
        Insert: {
          created_at?: string
          email: string
          household_id: string
          id?: string
          invited_by: string
          status?: string
        }
        Update: {
          created_at?: string
          email?: string
          household_id?: string
          id?: string
          invited_by?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_invitations_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "household"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "household_invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      household_activity: {
        Row: {
          action: string
          actor_api_key_id: string | null
          actor_api_key_label: string | null
          actor_type: string
          actor_user_id: string | null
          after_snapshot: Json | null
          before_snapshot: Json | null
          created_at: string
          entity_id: string
          entity_type: string
          entity_updated_at: string | null
          household_id: string
          id: string
          month_param: string | null
          revert_error: string | null
          reverted_at: string | null
          reversible: boolean
          summary: string
        }
        Insert: {
          action: string
          actor_api_key_id?: string | null
          actor_api_key_label?: string | null
          actor_type: string
          actor_user_id?: string | null
          after_snapshot?: Json | null
          before_snapshot?: Json | null
          created_at?: string
          entity_id: string
          entity_type: string
          entity_updated_at?: string | null
          household_id: string
          id?: string
          month_param?: string | null
          revert_error?: string | null
          reverted_at?: string | null
          reversible?: boolean
          summary: string
        }
        Update: {
          action?: string
          actor_api_key_id?: string | null
          actor_api_key_label?: string | null
          actor_type?: string
          actor_user_id?: string | null
          after_snapshot?: Json | null
          before_snapshot?: Json | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          entity_updated_at?: string | null
          household_id?: string
          id?: string
          month_param?: string | null
          revert_error?: string | null
          reverted_at?: string | null
          reversible?: boolean
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_activity_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "household"
            referencedColumns: ["id"]
          },
        ]
      }
      household_sync: {
        Row: {
          household_id: string
          version: number
          updated_at: string
        }
        Insert: {
          household_id: string
          version?: number
          updated_at?: string
        }
        Update: {
          household_id?: string
          version?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_sync_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: true
            referencedRelation: "household"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts: {
        Row: {
          id: string
          created_at: string
          updated_at: string | null
          household_id: string
          name: string
          institution: string | null
          account_type: string
          purpose: string
          currency: string
          current_balance: number | null
          external_id: string | null
          is_active: boolean
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string | null
          household_id: string
          name: string
          institution?: string | null
          account_type?: string
          purpose?: string
          currency?: string
          current_balance?: number | null
          external_id?: string | null
          is_active?: boolean
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string | null
          household_id?: string
          name?: string
          institution?: string | null
          account_type?: string
          purpose?: string
          currency?: string
          current_balance?: number | null
          external_id?: string | null
          is_active?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "accounts_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "household"
            referencedColumns: ["id"]
          },
        ]
      }
      spend_categories: {
        Row: {
          id: string
          created_at: string
          household_id: string
          name: string
          group_kind: string
          is_system: boolean
          sort_order: number
        }
        Insert: {
          id?: string
          created_at?: string
          household_id: string
          name: string
          group_kind?: string
          is_system?: boolean
          sort_order?: number
        }
        Update: {
          id?: string
          created_at?: string
          household_id?: string
          name?: string
          group_kind?: string
          is_system?: boolean
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "spend_categories_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "household"
            referencedColumns: ["id"]
          },
        ]
      }
      ledger_transactions: {
        Row: {
          id: string
          created_at: string
          updated_at: string | null
          household_id: string
          account_id: string
          spend_category_id: string | null
          amount: number
          posted_at: string
          description: string | null
          merchant: string | null
          source: string
          external_id: string | null
          transfer_group_id: string | null
          created_by: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string | null
          household_id: string
          account_id: string
          spend_category_id?: string | null
          amount: number
          posted_at: string
          description?: string | null
          merchant?: string | null
          source?: string
          external_id?: string | null
          transfer_group_id?: string | null
          created_by?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string | null
          household_id?: string
          account_id?: string
          spend_category_id?: string | null
          amount?: number
          posted_at?: string
          description?: string | null
          merchant?: string | null
          source?: string
          external_id?: string | null
          transfer_group_id?: string | null
          created_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ledger_transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ledger_transactions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ledger_transactions_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "household"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ledger_transactions_spend_category_id_fkey"
            columns: ["spend_category_id"]
            isOneToOne: false
            referencedRelation: "spend_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      category_rules: {
        Row: {
          id: string
          created_at: string
          household_id: string
          match_field: string
          match_type: string
          match_value: string
          spend_category_id: string
          account_id: string | null
          priority: number
        }
        Insert: {
          id?: string
          created_at?: string
          household_id: string
          match_field?: string
          match_type?: string
          match_value: string
          spend_category_id: string
          account_id?: string | null
          priority?: number
        }
        Update: {
          id?: string
          created_at?: string
          household_id?: string
          match_field?: string
          match_type?: string
          match_value?: string
          spend_category_id?: string
          account_id?: string | null
          priority?: number
        }
        Relationships: [
          {
            foreignKeyName: "category_rules_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "category_rules_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "household"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "category_rules_spend_category_id_fkey"
            columns: ["spend_category_id"]
            isOneToOne: false
            referencedRelation: "spend_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      income: {
        Row: {
          amount: number
          created_at: string
          created_by: string
          household_id: string
          id: string
          month: number | null
          name: string | null
          updated_at: string | null
          year: number | null
        }
        Insert: {
          amount: number
          created_at?: string
          created_by?: string
          household_id: string
          id?: string
          month?: number | null
          name?: string | null
          updated_at?: string | null
          year?: number | null
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string
          household_id?: string
          id?: string
          month?: number | null
          name?: string | null
          updated_at?: string | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "income_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "income_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "household"
            referencedColumns: ["id"]
          },
        ]
      }
      line_items: {
        Row: {
          category_id: string
          created_at: string
          created_by: string | null
          debt_id: string | null
          due_day: number | null
          id: string
          month: number | null
          name: string | null
          planned_amount: number | null
          updated_at: string | null
          year: number | null
        }
        Insert: {
          category_id: string
          created_at?: string
          created_by?: string | null
          debt_id?: string | null
          due_day?: number | null
          id?: string
          month?: number | null
          name?: string | null
          planned_amount?: number | null
          updated_at?: string | null
          year?: number | null
        }
        Update: {
          category_id?: string
          created_at?: string
          created_by?: string | null
          debt_id?: string | null
          due_day?: number | null
          id?: string
          month?: number | null
          name?: string | null
          planned_amount?: number | null
          updated_at?: string | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "line_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "line_items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "line_items_debt_id_fkey"
            columns: ["debt_id"]
            isOneToOne: false
            referencedRelation: "debts"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          account_id: string | null
          amount: number | null
          created_at: string
          created_by: string | null
          date: string | null
          description: string | null
          external_id: string | null
          household_id: string
          id: string
          line_item_id: string | null
          month: number | null
          type: string | null
          updated_at: string | null
          year: number | null
        }
        Insert: {
          account_id?: string | null
          amount?: number | null
          created_at?: string
          created_by?: string | null
          date?: string | null
          description?: string | null
          external_id?: string | null
          household_id: string
          id?: string
          line_item_id?: string | null
          month?: number | null
          type?: string | null
          updated_at?: string | null
          year?: number | null
        }
        Update: {
          account_id?: string | null
          amount?: number | null
          created_at?: string
          created_by?: string | null
          date?: string | null
          description?: string | null
          external_id?: string | null
          household_id?: string
          id?: string
          line_item_id?: string | null
          month?: number | null
          type?: string | null
          updated_at?: string | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "household"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_line_item_id_fkey"
            columns: ["line_item_id"]
            isOneToOne: false
            referencedRelation: "line_items"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          avatar_url: string | null
          color_theme: string | null
          created_at: string
          email: string | null
          first_name: string | null
          household_id: string
          id: string
          last_name: string | null
          onboarding_completed_at: string | null
          onboarding_skipped_connect: boolean
        }
        Insert: {
          avatar_url?: string | null
          color_theme?: string | null
          created_at?: string
          email?: string | null
          first_name?: string | null
          household_id: string
          id?: string
          last_name?: string | null
          onboarding_completed_at?: string | null
          onboarding_skipped_connect?: boolean
        }
        Update: {
          avatar_url?: string | null
          color_theme?: string | null
          created_at?: string
          email?: string | null
          first_name?: string | null
          household_id?: string
          id?: string
          last_name?: string | null
          onboarding_completed_at?: string | null
          onboarding_skipped_connect?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "users_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "household"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_household_invitation: {
        Args: { invitation_id: string }
        Returns: undefined
      }
      add_household_member_by_email: {
        Args: {
          member_email: string
        }
        Returns: string
      }
      ensure_budget_month_from_recent: {
        Args: { p_month: number; p_year: number }
        Returns: Json
      }
      find_recent_planned_budget_month: {
        Args: { p_month: number; p_year: number }
        Returns: Json
      }
      register_current_user_with_household: {
        Args: {
          household_name?: string
        }
        Returns: string
      }
      remove_household_member: {
        Args: { member_user_id: string }
        Returns: undefined
      }
      swap_category_sort_order: {
        Args: {
          category_id: string
          neighbor_id: string
        }
        Returns: undefined
      }
      update_current_household_name: {
        Args: { household_name: string }
        Returns: undefined
      }
      insert_household_activity: {
        Args: {
          p_actor_type: string
          p_action: string
          p_entity_type: string
          p_entity_id: string
          p_month_param: string | null
          p_summary: string
          p_before_snapshot: Json | null
          p_after_snapshot: Json | null
          p_entity_updated_at: string | null
          p_reversible: boolean
          p_actor_api_key_id: string | null
          p_actor_api_key_label: string | null
        }
        Returns: string
      }
      lock_household_activity_for_undo: {
        Args: { p_activity_id: string }
        Returns: Database['public']['Tables']['household_activity']['Row'][]
      }
      mark_household_activity_reverted: {
        Args: { p_activity_id: string }
        Returns: undefined
      }
      mark_household_activity_revert_failed: {
        Args: { p_activity_id: string; p_message: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DefaultSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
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
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof Database },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
