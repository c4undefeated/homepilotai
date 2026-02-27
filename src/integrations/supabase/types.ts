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
      applications: {
        Row: {
          address: string | null
          applied_date: string | null
          created_at: string
          home_title: string
          id: string
          notes: string | null
          price: number | null
          status: Database["public"]["Enums"]["application_status"]
          tour_date: string | null
          tour_notes: string | null
          tour_reminder: boolean | null
          updated_at: string
          user_id: string
        }
        Insert: {
          address?: string | null
          applied_date?: string | null
          created_at?: string
          home_title: string
          id?: string
          notes?: string | null
          price?: number | null
          status?: Database["public"]["Enums"]["application_status"]
          tour_date?: string | null
          tour_notes?: string | null
          tour_reminder?: boolean | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          applied_date?: string | null
          created_at?: string
          home_title?: string
          id?: string
          notes?: string | null
          price?: number | null
          status?: Database["public"]["Enums"]["application_status"]
          tour_date?: string | null
          tour_notes?: string | null
          tour_reminder?: boolean | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      billing_events: {
        Row: {
          created_at: string
          customer_id: string | null
          event_type: string
          id: string
          payload: Json
          processed: boolean
          subscription_id: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          customer_id?: string | null
          event_type: string
          id?: string
          payload?: Json
          processed?: boolean
          subscription_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          event_type?: string
          id?: string
          payload?: Json
          processed?: boolean
          subscription_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      bills: {
        Row: {
          amount: number
          created_at: string
          due_date: string | null
          id: string
          is_paid: boolean | null
          month: string
          name: string
          type: Database["public"]["Enums"]["bill_type"]
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          due_date?: string | null
          id?: string
          is_paid?: boolean | null
          month: string
          name: string
          type: Database["public"]["Enums"]["bill_type"]
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          due_date?: string | null
          id?: string
          is_paid?: boolean | null
          month?: string
          name?: string
          type?: Database["public"]["Enums"]["bill_type"]
          user_id?: string
        }
        Relationships: []
      }
      inquiries: {
        Row: {
          admin_notes: string | null
          contact_email_used: string | null
          contact_status: string
          created_at: string
          id: string
          inquiry_type: string
          message_content: string | null
          property_address: string | null
          property_contact_id: string | null
          property_name: string
          status: string
          tour_date: string | null
          tour_time: string | null
          tour_type: string | null
          user_id: string
        }
        Insert: {
          admin_notes?: string | null
          contact_email_used?: string | null
          contact_status?: string
          created_at?: string
          id?: string
          inquiry_type?: string
          message_content?: string | null
          property_address?: string | null
          property_contact_id?: string | null
          property_name: string
          status?: string
          tour_date?: string | null
          tour_time?: string | null
          tour_type?: string | null
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          contact_email_used?: string | null
          contact_status?: string
          created_at?: string
          id?: string
          inquiry_type?: string
          message_content?: string | null
          property_address?: string | null
          property_contact_id?: string | null
          property_name?: string
          status?: string
          tour_date?: string | null
          tour_time?: string | null
          tour_type?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inquiries_property_contact_id_fkey"
            columns: ["property_contact_id"]
            isOneToOne: false
            referencedRelation: "property_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      leases: {
        Row: {
          address: string
          created_at: string
          end_date: string
          id: string
          landlord_email: string | null
          landlord_name: string | null
          landlord_phone: string | null
          monthly_rent: number
          notes: string | null
          start_date: string
          updated_at: string
          user_id: string
        }
        Insert: {
          address: string
          created_at?: string
          end_date: string
          id?: string
          landlord_email?: string | null
          landlord_name?: string | null
          landlord_phone?: string | null
          monthly_rent: number
          notes?: string | null
          start_date: string
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string
          created_at?: string
          end_date?: string
          id?: string
          landlord_email?: string | null
          landlord_name?: string | null
          landlord_phone?: string | null
          monthly_rent?: number
          notes?: string | null
          start_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      moving_tasks: {
        Row: {
          category: string
          created_at: string
          due_date: string | null
          id: string
          is_completed: boolean | null
          sort_order: number | null
          title: string
          user_id: string
        }
        Insert: {
          category?: string
          created_at?: string
          due_date?: string | null
          id?: string
          is_completed?: boolean | null
          sort_order?: number | null
          title: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          due_date?: string | null
          id?: string
          is_completed?: boolean | null
          sort_order?: number | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          beds_preference: string | null
          budget_max: number | null
          car_insurance: number | null
          car_payment: number | null
          created_at: string
          current_period_end: string | null
          display_name: string | null
          id: string
          is_disabled: boolean
          journey_stage: string | null
          lifestyle_preferences: string[] | null
          monthly_bills: number | null
          net_income: number | null
          onboarding_completed: boolean
          preferred_location: string | null
          pro_since: string | null
          property_type_preferences: string[] | null
          recommended_max_rent: number | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          subscription_plan: string
          subscription_renewal_date: string | null
          subscription_status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          beds_preference?: string | null
          budget_max?: number | null
          car_insurance?: number | null
          car_payment?: number | null
          created_at?: string
          current_period_end?: string | null
          display_name?: string | null
          id?: string
          is_disabled?: boolean
          journey_stage?: string | null
          lifestyle_preferences?: string[] | null
          monthly_bills?: number | null
          net_income?: number | null
          onboarding_completed?: boolean
          preferred_location?: string | null
          pro_since?: string | null
          property_type_preferences?: string[] | null
          recommended_max_rent?: number | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscription_plan?: string
          subscription_renewal_date?: string | null
          subscription_status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          beds_preference?: string | null
          budget_max?: number | null
          car_insurance?: number | null
          car_payment?: number | null
          created_at?: string
          current_period_end?: string | null
          display_name?: string | null
          id?: string
          is_disabled?: boolean
          journey_stage?: string | null
          lifestyle_preferences?: string[] | null
          monthly_bills?: number | null
          net_income?: number | null
          onboarding_completed?: boolean
          preferred_location?: string | null
          pro_since?: string | null
          property_type_preferences?: string[] | null
          recommended_max_rent?: number | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscription_plan?: string
          subscription_renewal_date?: string | null
          subscription_status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      properties_enriched: {
        Row: {
          contact_name: string | null
          contact_notes: string | null
          contact_phone_override: string | null
          created_at: string
          id: string
          internal_tags: string[] | null
          leasing_email: string | null
          place_id: string
          safety_label: string | null
          safety_last_updated: string | null
          safety_override: boolean
          safety_override_value: number | null
          safety_score: number | null
          secondary_email: string | null
          updated_at: string
          verified_email: boolean
        }
        Insert: {
          contact_name?: string | null
          contact_notes?: string | null
          contact_phone_override?: string | null
          created_at?: string
          id?: string
          internal_tags?: string[] | null
          leasing_email?: string | null
          place_id: string
          safety_label?: string | null
          safety_last_updated?: string | null
          safety_override?: boolean
          safety_override_value?: number | null
          safety_score?: number | null
          secondary_email?: string | null
          updated_at?: string
          verified_email?: boolean
        }
        Update: {
          contact_name?: string | null
          contact_notes?: string | null
          contact_phone_override?: string | null
          created_at?: string
          id?: string
          internal_tags?: string[] | null
          leasing_email?: string | null
          place_id?: string
          safety_label?: string | null
          safety_last_updated?: string | null
          safety_override?: boolean
          safety_override_value?: number | null
          safety_score?: number | null
          secondary_email?: string | null
          updated_at?: string
          verified_email?: boolean
        }
        Relationships: []
      }
      property_contacts: {
        Row: {
          contact_email: string | null
          contact_form_url: string | null
          contact_phone: string | null
          created_at: string
          id: string
          last_updated: string
          place_id: string | null
          property_address: string | null
          property_city: string | null
          property_name: string
          property_state: string | null
          property_website: string | null
          source: string
          verified: boolean
        }
        Insert: {
          contact_email?: string | null
          contact_form_url?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          last_updated?: string
          place_id?: string | null
          property_address?: string | null
          property_city?: string | null
          property_name: string
          property_state?: string | null
          property_website?: string | null
          source?: string
          verified?: boolean
        }
        Update: {
          contact_email?: string | null
          contact_form_url?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          last_updated?: string
          place_id?: string | null
          property_address?: string | null
          property_city?: string | null
          property_name?: string
          property_state?: string | null
          property_website?: string | null
          source?: string
          verified?: boolean
        }
        Relationships: []
      }
      property_floorplans: {
        Row: {
          baths: number | null
          beds: number | null
          created_at: string
          id: string
          is_active: boolean
          is_all_floorplans: boolean
          label: string
          place_id: string
          rent_max: number | null
          rent_min: number | null
          sort_order: number
          sqft_max: number | null
          sqft_min: number | null
          url: string
        }
        Insert: {
          baths?: number | null
          beds?: number | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_all_floorplans?: boolean
          label: string
          place_id: string
          rent_max?: number | null
          rent_min?: number | null
          sort_order?: number
          sqft_max?: number | null
          sqft_min?: number | null
          url: string
        }
        Update: {
          baths?: number | null
          beds?: number | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_all_floorplans?: boolean
          label?: string
          place_id?: string
          rent_max?: number | null
          rent_min?: number | null
          sort_order?: number
          sqft_max?: number | null
          sqft_min?: number | null
          url?: string
        }
        Relationships: []
      }
      rent_payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          is_paid: boolean | null
          month: string
          notes: string | null
          paid_date: string | null
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          is_paid?: boolean | null
          month: string
          notes?: string | null
          paid_date?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          is_paid?: boolean | null
          month?: string
          notes?: string | null
          paid_date?: string | null
          user_id?: string
        }
        Relationships: []
      }
      roommates: {
        Row: {
          created_at: string
          email: string | null
          id: string
          name: string
          share_percentage: number | null
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          name: string
          share_percentage?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          share_percentage?: number | null
          user_id?: string
        }
        Relationships: []
      }
      saved_homes: {
        Row: {
          address: string | null
          bathrooms: number | null
          bedrooms: number | null
          compare_selected: boolean | null
          cons: string[] | null
          created_at: string
          id: string
          image_url: string | null
          is_hidden_deal: boolean | null
          listing_url: string | null
          neighborhood_score: number | null
          notes: string | null
          personal_notes: string | null
          price: number | null
          price_score: number | null
          pros: string[] | null
          rating: number | null
          sqft: number | null
          title: string
          user_id: string
        }
        Insert: {
          address?: string | null
          bathrooms?: number | null
          bedrooms?: number | null
          compare_selected?: boolean | null
          cons?: string[] | null
          created_at?: string
          id?: string
          image_url?: string | null
          is_hidden_deal?: boolean | null
          listing_url?: string | null
          neighborhood_score?: number | null
          notes?: string | null
          personal_notes?: string | null
          price?: number | null
          price_score?: number | null
          pros?: string[] | null
          rating?: number | null
          sqft?: number | null
          title: string
          user_id: string
        }
        Update: {
          address?: string | null
          bathrooms?: number | null
          bedrooms?: number | null
          compare_selected?: boolean | null
          cons?: string[] | null
          created_at?: string
          id?: string
          image_url?: string | null
          is_hidden_deal?: boolean | null
          listing_url?: string | null
          neighborhood_score?: number | null
          notes?: string | null
          personal_notes?: string | null
          price?: number | null
          price_score?: number | null
          pros?: string[] | null
          rating?: number | null
          sqft?: number | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      rental_profiles: {
        Row: {
          user_id: string
          full_name: string | null
          phone: string | null
          email: string | null
          date_of_birth: string | null
          employer_name: string | null
          job_title: string | null
          monthly_income: number | null
          employment_type: string | null
          employer_phone: string | null
          employer_address: string | null
          current_address: string | null
          current_landlord_name: string | null
          current_landlord_phone: string | null
          current_landlord_email: string | null
          monthly_rent: number | null
          move_in_date: string | null
          reason_for_leaving: string | null
          previous_address: string | null
          previous_landlord_name: string | null
          previous_landlord_phone: string | null
          reference1_name: string | null
          reference1_phone: string | null
          reference1_email: string | null
          reference1_relationship: string | null
          reference2_name: string | null
          reference2_phone: string | null
          reference2_email: string | null
          reference2_relationship: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          user_id: string
          full_name?: string | null
          phone?: string | null
          email?: string | null
          date_of_birth?: string | null
          employer_name?: string | null
          job_title?: string | null
          monthly_income?: number | null
          employment_type?: string | null
          employer_phone?: string | null
          employer_address?: string | null
          current_address?: string | null
          current_landlord_name?: string | null
          current_landlord_phone?: string | null
          current_landlord_email?: string | null
          monthly_rent?: number | null
          move_in_date?: string | null
          reason_for_leaving?: string | null
          previous_address?: string | null
          previous_landlord_name?: string | null
          previous_landlord_phone?: string | null
          reference1_name?: string | null
          reference1_phone?: string | null
          reference1_email?: string | null
          reference1_relationship?: string | null
          reference2_name?: string | null
          reference2_phone?: string | null
          reference2_email?: string | null
          reference2_relationship?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          user_id?: string
          full_name?: string | null
          phone?: string | null
          email?: string | null
          date_of_birth?: string | null
          employer_name?: string | null
          job_title?: string | null
          monthly_income?: number | null
          employment_type?: string | null
          employer_phone?: string | null
          employer_address?: string | null
          current_address?: string | null
          current_landlord_name?: string | null
          current_landlord_phone?: string | null
          current_landlord_email?: string | null
          monthly_rent?: number | null
          move_in_date?: string | null
          reason_for_leaving?: string | null
          previous_address?: string | null
          previous_landlord_name?: string | null
          previous_landlord_phone?: string | null
          reference1_name?: string | null
          reference1_phone?: string | null
          reference1_email?: string | null
          reference1_relationship?: string | null
          reference2_name?: string | null
          reference2_phone?: string | null
          reference2_email?: string | null
          reference2_relationship?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user" | "support"
      application_status:
        | "saved"
        | "applied"
        | "tour_scheduled"
        | "approved"
        | "rejected"
        | "signed_lease"
        | "contacted"
        | "tour_requested"
      bill_type: "electric" | "water" | "internet" | "gas" | "trash" | "other"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user", "support"],
      application_status: [
        "saved",
        "applied",
        "tour_scheduled",
        "approved",
        "rejected",
        "signed_lease",
        "contacted",
        "tour_requested",
      ],
      bill_type: ["electric", "water", "internet", "gas", "trash", "other"],
    },
  },
} as const
