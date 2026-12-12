export type PaymentMethod = "cash" | "bank";
export type PaymentStatus = "unpaid" | "partial" | "paid";

export type RentEntryBalance = {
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
  payment_status: PaymentStatus;
  is_overdue: boolean;
};

export type TenantRentEntriesResponse = {
  tenant: {
    id: string;
    name: string;
    property_id: string;
    rent_amount: number;
    rent_period: "monthly" | "daily";
  };
  entries: RentEntryBalance[];
  page: number;
  pageSize: number;
  total: number;
  outstanding: number;
};

export type DashboardOwingTenant = {
  id: string;
  name: string;
  propertyName: string;
  outstanding: number;
  monthsBehind: number;
};

export type DashboardProperty = {
  id: string;
  name: string;
  tenantName: string | null;
  rentAmount: number | null;
  rentPeriod: "monthly" | "daily" | null;
  outstanding: number | null;
};

export type DashboardRecentPayment = {
  id: string;
  tenantName: string;
  amount: number;
  paidOn: string;
  paymentMethod: PaymentMethod;
};

export type DashboardOverview = {
  collectedThisMonth: number;
  expectedThisMonth: number;
  totalOutstanding: number;
  owingTenantCount: number;
  occupiedProperties: number;
  activeProperties: number;
  endingSoonCount: number;
  owingTenants: DashboardOwingTenant[];
  properties: DashboardProperty[];
  recentPayments: DashboardRecentPayment[];
};

export type PaymentReceipt = {
  id: string;
  amount: number;
  paid_on: string;
  payment_method: PaymentMethod;
  notes: string | null;
  created_at: string;
  tenant_name: string;
  allocations: Array<{
    rent_entry_id: string;
    period_start: string;
    period_end: string;
    amount: number;
  }>;
};

export type RentPeriodReceipt = {
  rentEntryId: string;
  periodStart: string;
  periodEnd: string;
  amount: number;
  paid: number;
  balance: number;
  paymentStatus: PaymentStatus;
  isOverdue: boolean;
  payments: Array<{
    paymentId: string;
    amountAllocated: number;
    paymentAmount: number;
    paidOn: string;
    paymentMethod: PaymentMethod;
    notes: string | null;
  }>;
};

export type RentApiError = {
  error?: {
    code?: string;
    message?: string;
  };
};
