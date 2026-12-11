// Generated from the live schema with the Supabase type generator (public schema).
// Regenerate after each migration (see README); keep the short aliases at the end.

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
      bids: {
        Row: {
          amount: number
          bidder_id: string
          created_at: string
          id: number
          listing_id: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          bidder_id: string
          created_at?: string
          id?: never
          listing_id: number
        }
        Update: {
          amount?: number
          bidder_id?: string
          created_at?: string
          id?: never
          listing_id?: number
        }
        Relationships: []
      }
      messages: {
        Row: {
          body: string
          created_at: string
          id: number
          read_at: string | null
          request_id: number
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: never
          read_at?: string | null
          request_id: number
          sender_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: never
          read_at?: string | null
          request_id?: number
          sender_id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          id: number
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: never
          name?: string
          slug?: string
        }
        Relationships: []
      }
      listings: {
        Row: {
          category_id: number
          condition: Database["public"]["Enums"]["item_condition"]
          created_at: string
          description: string
          id: number
          included_parts: string | null
          known_defects: string
          model_or_edition: string | null
          photo_path: string | null
          price: number
          program: string
          seller_id: string
          status: Database["public"]["Enums"]["listing_status"]
          title: string
          updated_at: string
          sale_mode: Database["public"]["Enums"]["sale_mode"]
          starting_bid: number | null
          min_increment: number
          bid_ends_at: string | null
          current_bid: number | null
          bid_count: number
          high_bidder_id: string | null
        }
        ComputedFields: never
        Insert: {
          category_id: number
          condition: Database["public"]["Enums"]["item_condition"]
          created_at?: string
          description: string
          id?: never
          included_parts?: string | null
          known_defects: string
          model_or_edition?: string | null
          photo_path?: string | null
          price: number
          program: string
          seller_id?: string
          status?: Database["public"]["Enums"]["listing_status"]
          title: string
          updated_at?: string
          sale_mode?: Database["public"]["Enums"]["sale_mode"]
          starting_bid?: number | null
          min_increment?: number
          bid_ends_at?: string | null
        }
        Update: {
          category_id?: number
          condition?: Database["public"]["Enums"]["item_condition"]
          created_at?: string
          description?: string
          id?: never
          included_parts?: string | null
          known_defects?: string
          model_or_edition?: string | null
          photo_path?: string | null
          price?: number
          program?: string
          seller_id?: string
          status?: Database["public"]["Enums"]["listing_status"]
          title?: string
          updated_at?: string
          sale_mode?: Database["public"]["Enums"]["sale_mode"]
          starting_bid?: number | null
          min_increment?: number
          bid_ends_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "listings_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listings_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      meetup_places: {
        Row: {
          id: number
          is_active: boolean
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          id?: never
          is_active?: boolean
          name: string
          sort_order?: number
        }
        Update: {
          id?: never
          is_active?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          approval_status: Database["public"]["Enums"]["approval_status"]
          created_at: string
          full_name: string
          id: string
          is_admin: boolean
          program: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          updated_at: string
          year_level: number
        }
        ComputedFields: never
        Insert: {
          approval_status?: Database["public"]["Enums"]["approval_status"]
          created_at?: string
          full_name: string
          id: string
          is_admin?: boolean
          program: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          updated_at?: string
          year_level: number
        }
        Update: {
          approval_status?: Database["public"]["Enums"]["approval_status"]
          created_at?: string
          full_name?: string
          id?: string
          is_admin?: boolean
          program?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          updated_at?: string
          year_level?: number
        }
        Relationships: [
          {
            foreignKeyName: "profiles_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_requests: {
        Row: {
          accepted_at: string | null
          buyer_id: string
          closed_at: string | null
          closed_reason: string | null
          completed_at: string | null
          created_at: string
          id: number
          listing_id: number
          meetup_at: string
          meetup_place: string
          note: string | null
          price_seen: number
          status: Database["public"]["Enums"]["request_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          buyer_id?: string
          closed_at?: string | null
          closed_reason?: string | null
          completed_at?: string | null
          created_at?: string
          id?: never
          listing_id: number
          meetup_at: string
          meetup_place: string
          note?: string | null
          price_seen: number
          status?: Database["public"]["Enums"]["request_status"]
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          buyer_id?: string
          closed_at?: string | null
          closed_reason?: string | null
          completed_at?: string | null
          created_at?: string
          id?: never
          listing_id?: number
          meetup_at?: string
          meetup_place?: string
          note?: string | null
          price_seen?: number
          status?: Database["public"]["Enums"]["request_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_requests_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_requests_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      send_message: {
        Args: { target_request_id: number; message_body: string }
        Returns: {
          body: string
          created_at: string
          id: number
          read_at: string | null
          request_id: number
          sender_id: string
        }
        SetofOptions: {
          from: "*"
          to: "messages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mark_messages_read: {
        Args: { target_request_id: number }
        Returns: number
      }
      unread_message_counts: {
        Args: Record<PropertyKey, never>
        Returns: { request_id: number; unread: number; as_buyer: boolean }[]
      }
      is_request_party: {
        Args: { target_request_id: number }
        Returns: boolean
      }
      place_bid: {
        Args: { target_listing_id: number; bid_amount: number }
        Returns: {
          amount: number
          bidder_id: string
          created_at: string
          id: number
          listing_id: number
        }
        SetofOptions: {
          from: "*"
          to: "bids"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      accept_winning_bid: {
        Args: { target_listing_id: number; place: string; meetup_time: string }
        Returns: {
          accepted_at: string | null
          buyer_id: string
          closed_at: string | null
          closed_reason: string | null
          completed_at: string | null
          created_at: string
          id: number
          listing_id: number
          meetup_at: string
          meetup_place: string
          note: string | null
          price_seen: number
          status: Database["public"]["Enums"]["request_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "purchase_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      accept_purchase_request: {
        Args: { target_request_id: number }
        Returns: {
          accepted_at: string | null
          buyer_id: string
          closed_at: string | null
          closed_reason: string | null
          completed_at: string | null
          created_at: string
          id: number
          listing_id: number
          meetup_at: string
          meetup_place: string
          note: string | null
          price_seen: number
          status: Database["public"]["Enums"]["request_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "purchase_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cancel_purchase_request: {
        Args: { cancel_reason: string; target_request_id: number }
        Returns: {
          accepted_at: string | null
          buyer_id: string
          closed_at: string | null
          closed_reason: string | null
          completed_at: string | null
          created_at: string
          id: number
          listing_id: number
          meetup_at: string
          meetup_place: string
          note: string | null
          price_seen: number
          status: Database["public"]["Enums"]["request_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "purchase_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      complete_purchase_request: {
        Args: { target_request_id: number }
        Returns: {
          accepted_at: string | null
          buyer_id: string
          closed_at: string | null
          closed_reason: string | null
          completed_at: string | null
          created_at: string
          id: number
          listing_id: number
          meetup_at: string
          meetup_place: string
          note: string | null
          price_seen: number
          status: Database["public"]["Enums"]["request_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "purchase_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      current_user_has_request_on: {
        Args: { target_listing_id: number }
        Returns: boolean
      }
      current_user_is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      current_user_is_approved: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      decline_purchase_request: {
        Args: { decline_reason: string; target_request_id: number }
        Returns: {
          accepted_at: string | null
          buyer_id: string
          closed_at: string | null
          closed_reason: string | null
          completed_at: string | null
          created_at: string
          id: number
          listing_id: number
          meetup_at: string
          meetup_place: string
          note: string | null
          price_seen: number
          status: Database["public"]["Enums"]["request_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "purchase_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      listing_photo_in_use: { Args: { path: string }; Returns: boolean }
      listing_photo_path_is_own: { Args: { path: string }; Returns: boolean }
      member_names: {
        Args: { member_ids: string[] }
        Returns: {
          full_name: string
          id: string
        }[]
      }
      pending_accounts: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          full_name: string
          id: string
          program: string
          year_level: number
        }[]
      }
      reapply_account: {
        Args: { new_full_name: string; new_program: string; new_year_level: number }
        Returns: {
          approval_status: Database["public"]["Enums"]["approval_status"]
          created_at: string
          full_name: string
          id: string
          is_admin: boolean
          program: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          updated_at: string
          year_level: number
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      review_account: {
        Args: {
          decision: Database["public"]["Enums"]["approval_status"]
          reason?: string
          target_profile_id: string
        }
        Returns: {
          approval_status: Database["public"]["Enums"]["approval_status"]
          created_at: string
          full_name: string
          id: string
          is_admin: boolean
          program: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          updated_at: string
          year_level: number
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_my_profile: {
        Args: { new_program: string; new_year_level: number }
        Returns: {
          approval_status: Database["public"]["Enums"]["approval_status"]
          created_at: string
          full_name: string
          id: string
          is_admin: boolean
          program: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          updated_at: string
          year_level: number
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      send_purchase_request: {
        Args: {
          meetup_time: string
          place: string
          request_note: string
          target_listing_id: number
        }
        Returns: {
          accepted_at: string | null
          buyer_id: string
          closed_at: string | null
          closed_reason: string | null
          completed_at: string | null
          created_at: string
          id: number
          listing_id: number
          meetup_at: string
          meetup_place: string
          note: string | null
          price_seen: number
          status: Database["public"]["Enums"]["request_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "purchase_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      withdraw_listing: {
        Args: { target_listing_id: number }
        Returns: {
          category_id: number
          condition: Database["public"]["Enums"]["item_condition"]
          created_at: string
          description: string
          id: number
          included_parts: string | null
          known_defects: string
          model_or_edition: string | null
          photo_path: string | null
          price: number
          program: string
          seller_id: string
          status: Database["public"]["Enums"]["listing_status"]
          title: string
          updated_at: string
          sale_mode: Database["public"]["Enums"]["sale_mode"]
          starting_bid: number | null
          min_increment: number
          bid_ends_at: string | null
          current_bid: number | null
          bid_count: number
          high_bidder_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "listings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      approval_status: "pending" | "approved" | "rejected"
      item_condition: "new" | "like_new" | "good" | "fair" | "poor"
      listing_status: "active" | "reserved" | "sold" | "withdrawn"
      sale_mode: "fixed" | "bid"
      request_status:
        | "pending"
        | "accepted"
        | "declined"
        | "cancelled"
        | "completed"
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
      approval_status: ["pending", "approved", "rejected"],
      item_condition: ["new", "like_new", "good", "fair", "poor"],
      listing_status: ["active", "reserved", "sold", "withdrawn"],
      sale_mode: ["fixed", "bid"],
      request_status: [
        "pending",
        "accepted",
        "declined",
        "cancelled",
        "completed",
      ],
    },
  },
} as const

type PublicSchema = Database['public']


// rejection_reason is optional here so older demo data without it still fits.
export type Profile = Omit<PublicSchema['Tables']['profiles']['Row'], 'rejection_reason'> & { rejection_reason?: string | null }
export type Category = PublicSchema['Tables']['categories']['Row']
export type Listing = PublicSchema['Tables']['listings']['Row']
export type MeetupPlace = PublicSchema['Tables']['meetup_places']['Row']
export type RequestStatus = PublicSchema['Enums']['request_status']
export type PurchaseRequest = PublicSchema['Tables']['purchase_requests']['Row']
export type ApprovalStatus = PublicSchema['Enums']['approval_status']
export type PendingAccount = PublicSchema['Functions']['pending_accounts']['Returns'][number]
export type Bid = PublicSchema['Tables']['bids']['Row']
export type SaleMode = PublicSchema['Enums']['sale_mode']
export type Message = PublicSchema['Tables']['messages']['Row']
