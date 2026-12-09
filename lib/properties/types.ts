export type Property = {
  id: string;
  user_id: string;
  name: string;
  address: string;
  notes: string | null;
  archived_at: string | null;
  created_at: string;
};

export type PropertyInput = {
  name: string;
  address: string;
  notes: string | null;
};

export type PropertyListResponse = {
  properties: Property[];
  page: number;
  pageSize: number;
  total: number;
};

export type ApiErrorResponse = {
  error?: {
    code?: string;
    message?: string;
  };
};
