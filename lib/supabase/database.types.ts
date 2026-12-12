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
      rent_entries: {
        Row: {
          id: string;
          user_id: string;
          tenant_id: string;
          period_start: string;
          period_end: string;
          due_date: string;
          amount: number;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          tenant_id: string;
          period_start: string;
          period_end: string;
          due_date: string;
          amount: number;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          tenant_id?: string;
          period_start?: string;
          period_end?: string;
          due_date?: string;
          amount?: number;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          user_id: string;
          tenant_id: string;
          amount: number;
          paid_on: string;
          payment_method: "cash" | "bank";
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          tenant_id: string;
          amount: number;
          paid_on: string;
          payment_method: "cash" | "bank";
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          tenant_id?: string;
          amount?: number;
          paid_on?: string;
          payment_method?: "cash" | "bank";
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      payment_allocations: {
        Row: {
          id: string;
          user_id: string;
          payment_id: string;
          rent_entry_id: string;
          amount: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          payment_id: string;
          rent_entry_id: string;
          amount: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          payment_id?: string;
          rent_entry_id?: string;
          amount?: number;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      rent_entry_balances: {
        Row: {
          id: string;
          user_id: string;
          tenant_id: string;
          period_start: string;
          period_end: string;
          due_date: string;
          amount: number;
          notes: string | null;
          created_at: string;
          paid: number;
          balance: number;
          payment_status: "unpaid" | "partial" | "paid";
          is_overdue: boolean;
        };
        Relationships: [];
      };
    };
    Functions: {
      generate_rent_entries: {
        Args: Record<string, never>;
        Returns: number;
      };
      record_payment: {
        Args: {
          p_tenant_id: string;
          p_amount: number;
          p_paid_on: string;
          p_payment_method: string;
          p_notes?: string | null;
        };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
