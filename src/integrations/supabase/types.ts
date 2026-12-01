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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          id: number
          payments_enabled: boolean
          require_invite_code: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          payments_enabled?: boolean
          require_invite_code?: boolean
          updated_at?: string
        }
        Update: {
          id?: number
          payments_enabled?: boolean
          require_invite_code?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      beta_invite_codes: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          max_uses: number
          revoked: boolean
          updated_at: string
          uses: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          max_uses?: number
          revoked?: boolean
          updated_at?: string
          uses?: number
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          max_uses?: number
          revoked?: boolean
          updated_at?: string
          uses?: number
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
        }
        Relationships: []
      }
      demo_feedback: {
        Row: {
          comment: string
          created_at: string
          email: string | null
          id: string
          name: string | null
          source: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          comment: string
          created_at?: string
          email?: string | null
          id?: string
          name?: string | null
          source?: string
          user_id?: string | null
        }
        Update: {
          comment?: string
          created_at?: string
          email?: string | null
          id?: string
          name?: string | null
          source?: string
          user_id?: string | null
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      fmp_eod_prices: {
        Row: {
          close: number
          high: number | null
          low: number | null
          market_date: string
          open: number | null
          symbol: string
          volume: number | null
        }
        ComputedFields: never
        Insert: {
          close: number
          high?: number | null
          low?: number | null
          market_date: string
          open?: number | null
          symbol: string
          volume?: number | null
        }
        Update: {
          close?: number
          high?: number | null
          low?: number | null
          market_date?: string
          open?: number | null
          symbol?: string
          volume?: number | null
        }
        Relationships: []
      }
      fmp_eod_snapshot: {
        Row: {
          id: string
          market_date: string | null
          next_attempt_at: string
          prices: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          market_date?: string | null
          next_attempt_at?: string
          prices?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          id?: string
          market_date?: string | null
          next_attempt_at?: string
          prices?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      free_trials: {
        Row: {
          created_at: string
          ends_at: string
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at: string
          started_at: string
          user_id: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      login_events: {
        Row: {
          id: string
          occurred_at: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          occurred_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          id?: string
          occurred_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      portfolio_snapshots: {
        Row: {
          annual_income: number | null
          id: string
          num_positions: number | null
          num_underperformers: number | null
          portfolio_value: number | null
          reason: string | null
          taken_at: string
          user_id: string
          weighted_yield: number | null
        }
        ComputedFields: never
        Insert: {
          annual_income?: number | null
          id?: string
          num_positions?: number | null
          num_underperformers?: number | null
          portfolio_value?: number | null
          reason?: string | null
          taken_at?: string
          user_id: string
          weighted_yield?: number | null
        }
        Update: {
          annual_income?: number | null
          id?: string
          num_positions?: number | null
          num_underperformers?: number | null
          portfolio_value?: number | null
          reason?: string | null
          taken_at?: string
          user_id?: string
          weighted_yield?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          age: number | null
          created_at: string
          display_name: string | null
          email_updates: boolean
          id: string
          stock_tips: boolean
          target_yield: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          created_at?: string
          display_name?: string | null
          email_updates?: boolean
          id?: string
          stock_tips?: boolean
          target_yield?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          age?: number | null
          created_at?: string
          display_name?: string | null
          email_updates?: boolean
          id?: string
          stock_tips?: boolean
          target_yield?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      replacement_events: {
        Row: {
          from_ticker: string
          id: string
          income_delta: number | null
          mode: string | null
          occurred_at: string
          shares_bought: number | null
          shares_sold: number | null
          to_ticker: string
          user_id: string
          yield_delta: number | null
        }
        ComputedFields: never
        Insert: {
          from_ticker: string
          id?: string
          income_delta?: number | null
          mode?: string | null
          occurred_at?: string
          shares_bought?: number | null
          shares_sold?: number | null
          to_ticker: string
          user_id: string
          yield_delta?: number | null
        }
        Update: {
          from_ticker?: string
          id?: string
          income_delta?: number | null
          mode?: string | null
          occurred_at?: string
          shares_bought?: number | null
          shares_sold?: number | null
          to_ticker?: string
          user_id?: string
          yield_delta?: number | null
        }
        Relationships: []
      }
      stock_cache: {
        Row: {
          cached_at: string
          dividends_cached_at: string | null
          dividends_data: Json | null
          history_cached_at: string | null
          history_data: Json | null
          quote_data: Json | null
          source: string
          ticker: string
        }
        ComputedFields: never
        Insert: {
          cached_at?: string
          dividends_cached_at?: string | null
          dividends_data?: Json | null
          history_cached_at?: string | null
          history_data?: Json | null
          quote_data?: Json | null
          source?: string
          ticker: string
        }
        Update: {
          cached_at?: string
          dividends_cached_at?: string | null
          dividends_data?: Json | null
          history_cached_at?: string | null
          history_data?: Json | null
          quote_data?: Json | null
          source?: string
          ticker?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean | null
          created_at: string | null
          current_period_end: string | null
          current_period_start: string | null
          environment: string
          id: string
          price_id: string
          product_id: string
          status: string
          stripe_customer_id: string
          stripe_subscription_id: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          price_id: string
          product_id: string
          status?: string
          stripe_customer_id: string
          stripe_subscription_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          price_id?: string
          product_id?: string
          status?: string
          stripe_customer_id?: string
          stripe_subscription_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      terms_acceptances: {
        Row: {
          accepted_at: string
          id: string
          terms_version: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          id?: string
          terms_version: string
          user_id: string
        }
        Update: {
          accepted_at?: string
          id?: string
          terms_version?: string
          user_id?: string
        }
        Relationships: []
      }
      ui_events: {
        Row: {
          category: string | null
          event: string
          id: string
          is_guest: boolean
          label: string | null
          occurred_at: string
          path: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          event: string
          id?: string
          is_guest?: boolean
          label?: string | null
          occurred_at?: string
          path?: string | null
          user_id?: string | null
        }
        Update: {
          category?: string | null
          event?: string
          id?: string
          is_guest?: boolean
          label?: string | null
          occurred_at?: string
          path?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_stocks: {
        Row: {
          added_at: string
          id: string
          purchase_price: number | null
          shares_owned: number | null
          source: string | null
          ticker: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          id?: string
          purchase_price?: number | null
          shares_owned?: number | null
          source?: string | null
          ticker: string
          user_id: string
        }
        Update: {
          added_at?: string
          id?: string
          purchase_price?: number | null
          shares_owned?: number | null
          source?: string | null
          ticker?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_terms: { Args: { p_version: string }; Returns: string }
      check_invite_code: { Args: { _code: string }; Returns: boolean }
      claim_fmp_eod_download: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      consume_invite_code: { Args: { _code: string }; Returns: boolean }
      fmp_eod_prices_for: {
        Args: { p_date: string; p_tickers: string[] }
        Returns: Json
      }
      get_admin_metrics: { Args: Record<PropertyKey, never>; Returns: Json }
      get_payments_enabled: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      get_require_invite_code: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      get_ui_event_metrics: { Args: { _days?: number }; Returns: Json }
      has_active_subscription: {
        Args: { check_env?: string; user_uuid: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      start_free_trial: { Args: { _started_at?: string }; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
