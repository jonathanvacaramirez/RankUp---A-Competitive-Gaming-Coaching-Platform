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
      [_ in never]: never;
    };
    Views: {
      listing_review: {
        Row: {
          approach: string;
          coach_id: string;
          feedback: string | null;
          game: string;
          hourly_rate_minor: number;
          id: string;
          levels: string[];
          name: string;
          rank: string;
          region_code: string;
          specialties: string[];
          status: string;
          submitted_at: string;
          zone: string;
        };
        ComputedFields: never;
        Insert: {
          approach?: string | null;
          coach_id?: string | null;
          feedback?: string | null;
          game?: string | null;
          hourly_rate_minor?: number | null;
          id?: string | null;
          levels?: string[] | null;
          name?: string | null;
          rank?: string | null;
          region_code?: string | null;
          specialties?: string[] | null;
          status?: string | null;
          submitted_at?: string | null;
          zone?: string | null;
        };
        Update: {
          approach?: string | null;
          coach_id?: string | null;
          feedback?: string | null;
          game?: string | null;
          hourly_rate_minor?: number | null;
          id?: string | null;
          levels?: string[] | null;
          name?: string | null;
          rank?: string | null;
          region_code?: string | null;
          specialties?: string[] | null;
          status?: string | null;
          submitted_at?: string | null;
          zone?: string | null;
        };
        Relationships: [];
      };
      my_account: {
        Row: {
          coach_id: string | null;
          role: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      my_coach_application: {
        Row: {
          approach: string;
          experience: string;
          feedback: string | null;
          game: string;
          hourly_rate_minor: number;
          id: string;
          name: string;
          profile_links: string[];
          rank: string;
          region_code: string;
          status: string;
          submitted_at: string;
          zone: string;
        };
        ComputedFields: never;
        Insert: {
          approach?: string | null;
          experience?: string | null;
          feedback?: string | null;
          game?: string | null;
          hourly_rate_minor?: number | null;
          id?: string | null;
          name?: string | null;
          profile_links?: string[] | null;
          rank?: string | null;
          region_code?: string | null;
          status?: string | null;
          submitted_at?: string | null;
          zone?: string | null;
        };
        Update: {
          approach?: string | null;
          experience?: string | null;
          feedback?: string | null;
          game?: string | null;
          hourly_rate_minor?: number | null;
          id?: string | null;
          name?: string | null;
          profile_links?: string[] | null;
          rank?: string | null;
          region_code?: string | null;
          status?: string | null;
          submitted_at?: string | null;
          zone?: string | null;
        };
        Relationships: [];
      };
      public_listings: {
        Row: {
          approach: string;
          coach_id: string;
          currency: string;
          display_order: number;
          game: string;
          hourly_rate_minor: number;
          id: number;
          is_demo: boolean;
          levels: string[];
          name: string;
          next_at: string | null;
          portrait_url: string | null;
          rank: string;
          region_code: string;
          review: Json | null;
          specialties: string[];
          zone: string;
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      add_session: { Args: { start_time: string }; Returns: string };
      apply_to_coach: {
        Args: {
          background_text: string;
          description: string;
          display_name: string;
          links: string[];
          player_rank: string;
          previous_id: string;
          rate_minor: number;
          region: string;
          selected_game: string;
          time_zone: string;
        };
        Returns: string;
      };
      available_sessions: {
        Args: Record<PropertyKey, never>;
        Returns: {
          listing_id: number;
          slot_id: string;
          starts_at: string;
        }[];
      };
      bind_checkout: {
        Args: { attempt: string; session_key: string };
        Returns: undefined;
      };
      checkout_order: {
        Args: {
          agreed: Json;
          booking: string;
          gateway: string;
          player: string;
        };
        Returns: Json;
      };
      my_payments: {
        Args: Record<PropertyKey, never>;
        Returns: {
          booking: string;
          payment_status: string;
          provider: string;
          snapshot: Json;
        }[];
      };
      my_requests: {
        Args: Record<PropertyKey, never>;
        Returns: {
          as_coach: boolean;
          coach_name: string;
          deadline: string;
          ends_at: string;
          request_id: string;
          starts_at: string;
          status: string;
        }[];
      };
      my_schedule: {
        Args: Record<PropertyKey, never>;
        Returns: {
          slot_id: string;
          starts_at: string;
        }[];
      };
      payment_event: {
        Args: {
          amount_minor: number;
          booking: string;
          currency_code: string;
          event_key: string;
          gateway: string;
          outcome: string;
          payment_key: string;
          session_key: string;
        };
        Returns: string;
      };
      record_refund: {
        Args: { complete: boolean; payment_key: string; refund_key: string };
        Returns: undefined;
      };
      request_session: { Args: { slot: string }; Returns: string };
      respond_session: {
        Args: { accept: boolean; request: string };
        Returns: undefined;
      };
      review_listing: {
        Args: { approve: boolean; note: string; revision_id: string };
        Returns: undefined;
      };
      submit_listing: {
        Args: {
          coach_rank: string;
          description: string;
          display_name: string;
          goals: string[];
          previous_id: string;
          price_minor: number;
          region: string;
          selected_game: string;
          taught_levels: string[];
          time_zone: string;
        };
        Returns: string;
      };
      withdraw_session: { Args: { slot: string }; Returns: undefined };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
