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
      items: {
        Row: {
          brand: string | null
          category: string
          created_at: string
          id: string
          layer_type: string | null
          manufacture_date: string | null
          model: string | null
          name: string
          notes: string | null
          per_day: boolean
          photo_path: string | null
          purchase_date: string | null
          quantity: number
          retirement_date: string | null
          sports: string[]
          status: string
          storage_location: string | null
          temp_max: number | null
          temp_min: number | null
          user_id: string
          waterproof: boolean
          weight_g: number | null
          windproof: boolean
        }
        Insert: {
          brand?: string | null
          category?: string
          created_at?: string
          id?: string
          layer_type?: string | null
          manufacture_date?: string | null
          model?: string | null
          name: string
          notes?: string | null
          per_day?: boolean
          photo_path?: string | null
          purchase_date?: string | null
          quantity?: number
          retirement_date?: string | null
          sports?: string[]
          status?: string
          storage_location?: string | null
          temp_max?: number | null
          temp_min?: number | null
          user_id?: string
          waterproof?: boolean
          weight_g?: number | null
          windproof?: boolean
        }
        Update: {
          brand?: string | null
          category?: string
          created_at?: string
          id?: string
          layer_type?: string | null
          manufacture_date?: string | null
          model?: string | null
          name?: string
          notes?: string | null
          per_day?: boolean
          photo_path?: string | null
          purchase_date?: string | null
          quantity?: number
          retirement_date?: string | null
          sports?: string[]
          status?: string
          storage_location?: string | null
          temp_max?: number | null
          temp_min?: number | null
          user_id?: string
          waterproof?: boolean
          weight_g?: number | null
          windproof?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_path: string | null
          display_name: string
          id: string
        }
        Insert: {
          avatar_path?: string | null
          display_name?: string
          id: string
        }
        Update: {
          avatar_path?: string | null
          display_name?: string
          id?: string
        }
        Relationships: []
      }
      template_items: {
        Row: {
          id: string
          item_id: string
          mode: string
          template_id: string
          user_id: string
        }
        Insert: {
          id?: string
          item_id: string
          mode?: string
          template_id: string
          user_id?: string
        }
        Update: {
          id?: string
          item_id?: string
          mode?: string
          template_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "template_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "template_items_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "trip_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_items: {
        Row: {
          id: string
          item_id: string
          packed: boolean
          quantity: number
          reason: string | null
          source: string
          suggestion_status: string | null
          trip_id: string
          usage: string | null
          user_id: string
        }
        Insert: {
          id?: string
          item_id: string
          packed?: boolean
          quantity?: number
          reason?: string | null
          source?: string
          suggestion_status?: string | null
          trip_id: string
          usage?: string | null
          user_id?: string
        }
        Update: {
          id?: string
          item_id?: string
          packed?: boolean
          quantity?: number
          reason?: string | null
          source?: string
          suggestion_status?: string | null
          trip_id?: string
          usage?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trip_items_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_templates: {
        Row: {
          created_at: string
          id: string
          name: string
          sport: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          sport?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          sport?: string
          user_id?: string
        }
        Relationships: []
      }
      trips: {
        Row: {
          calendar_event_id: string | null
          created_at: string
          end_date: string
          id: string
          itinerary: Json
          name: string
          needs_review: boolean
          notes: string | null
          report_done: boolean
          report_notes: string | null
          sport: string | null
          start_date: string
          status: string
          template_id: string | null
          user_id: string
          weather: Json | null
          weather_fetched_at: string | null
        }
        Insert: {
          calendar_event_id?: string | null
          created_at?: string
          end_date: string
          id?: string
          itinerary?: Json
          name: string
          needs_review?: boolean
          notes?: string | null
          report_done?: boolean
          report_notes?: string | null
          sport?: string | null
          start_date: string
          status?: string
          template_id?: string | null
          user_id?: string
          weather?: Json | null
          weather_fetched_at?: string | null
        }
        Update: {
          calendar_event_id?: string | null
          created_at?: string
          end_date?: string
          id?: string
          itinerary?: Json
          name?: string
          needs_review?: boolean
          notes?: string | null
          report_done?: boolean
          report_notes?: string | null
          sport?: string | null
          start_date?: string
          status?: string
          template_id?: string | null
          user_id?: string
          weather?: Json | null
          weather_fetched_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trips_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "trip_templates"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
