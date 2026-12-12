export type RentPeriod = "monthly" | "daily";

export type Tenant = {
  id: string;
  user_id: string;
  property_id: string;
  name: string;
  phone: string | null;
  rent_amount: number;
  rent_period: RentPeriod;
  security_deposit: number | null;
  start_date: string;
  lease_end_date: string | null;
  ended_on: string | null;
  notes: string | null;
  created_at: string;
  property: {
    name: string;
    address: string;
  } | null;
};

export type TenantFormValues = {
  propertyId: string;
  name: string;
  phone: string;
  rentAmount: string;
  rentPeriod: RentPeriod;
  securityDeposit: string;
  startDate: string;
  leaseEndDate: string;
  notes: string;
};

export type TenantInput = {
  property_id?: string;
  name: string;
  phone: string | null;
  rent_amount: number;
  rent_period: RentPeriod;
  security_deposit: number | null;
  start_date: string;
  lease_end_date: string | null;
  notes: string | null;
};

export type TenantListResponse = {
  tenants: Tenant[];
  page: number;
  pageSize: number;
  total: number;
};

export type PropertyOption = {
  id: string;
  name: string;
  address: string;
};

export type ApiErrorResponse = {
  error?: {
    code?: string;
    message?: string;
  };
};
