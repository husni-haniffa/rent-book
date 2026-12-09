export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          first_name: string | null;
          last_name: string | null;
          email: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          first_name?: string | null;
          last_name?: string | null;
          email?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          first_name?: string | null;
          last_name?: string | null;
          email?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      properties: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          address: string;
          notes: string | null;
          archived_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          name: string;
          address: string;
          notes?: string | null;
          archived_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          address?: string;
          notes?: string | null;
          archived_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      tenants: {
        Row: {
          id: string;
          user_id: string;
          property_id: string;
          name: string;
          phone: string | null;
          rent_amount: number;
          rent_period: "monthly" | "daily";
          security_deposit: number | null;
          start_date: string;
          lease_end_date: string | null;
          ended_on: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          property_id: string;
          name: string;
          phone?: string | null;
          rent_amount: number;
          rent_period?: "monthly" | "daily";
          security_deposit?: number | null;
          start_date: string;
          lease_end_date?: string | null;
          ended_on?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          property_id?: string;
          name?: string;
          phone?: string | null;
          rent_amount?: number;
          rent_period?: "monthly" | "daily";
          security_deposit?: number | null;
          start_date?: string;
          lease_end_date?: string | null;
          ended_on?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
