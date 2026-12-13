"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Building2, CalendarDays, Pencil, Plus, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from "@/components/ui/pagination";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  ApiErrorResponse,
  PropertyOption,
  Tenant,
  TenantListResponse,
} from "@/lib/tenants/types";
import {
  tenantCreateSchema,
  tenantDepositSchema,
  tenantNameSchema,
  tenantNotesSchema,
  tenantPhoneSchema,
  tenantRentAmountSchema,
  tenantLeaseEndDateSchema,
  tenantStartDateSchema,
  tenantFormSchema,
} from "@/lib/tenants/validation";

type ApiResponse<T> = ApiErrorResponse & { data?: T };
type TenantStatus = "active" | "ended";
type TenantFormInput = {
  propertyId: string;
  name: string;
  phone: string;
  rentAmount: string;
  rentPeriod: "monthly" | "daily";
  securityDeposit: string;
  startDate: string;
  leaseEndDate: string;
  notes: string;
};
type TenantFormOutput = {
  propertyId: string;
  name: string;
  phone: string;
  rentAmount: string;
  rentPeriod: "monthly" | "daily";
  securityDeposit: string;
  startDate: string;
  leaseEndDate: string;
  notes: string;
};

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  const result = (await response.json()) as ApiResponse<T>;

  if (!response.ok) {
    throw new Error(
      result.error?.message ?? "Something went wrong. Please try again.",
    );
  }

  if (result.data === undefined) {
    throw new Error("We couldn't read the server response. Please try again.");
  }

  return result.data;
}

function errorMessages(errors: unknown[]) {
  return errors.flatMap((error) => {
    if (typeof error === "string") {
      return [error];
    }

    if (Array.isArray(error)) {
      return error.flatMap((issue) =>
        issue && typeof issue === "object" && "message" in issue
          ? [String(issue.message)]
          : [],
      );
    }

    if (error && typeof error === "object" && "message" in error) {
      return [String(error.message)];
    }

    return [];
  });
}

function parseLocalDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDate(value: string | null) {
  return value ? format(parseLocalDate(value), "PPP") : "—";
}

function TenantForm({
  tenant,
  properties,
  isSaving,
  onCancel,
  onSave,
}: {
  tenant: Tenant | null;
  properties: PropertyOption[];
  isSaving: boolean;
  onCancel: () => void;
  onSave: (value: TenantFormOutput) => void;
}) {
  const [startDateOpen, setStartDateOpen] = useState(false);
  const [leaseEndDateOpen, setLeaseEndDateOpen] = useState(false);
  const form = useForm({
    defaultValues: {
      propertyId: tenant?.property_id ?? "",
      name: tenant?.name ?? "",
      phone: tenant?.phone ?? "",
      rentAmount: tenant ? String(tenant.rent_amount) : "",
      rentPeriod: tenant?.rent_period ?? "monthly",
      securityDeposit:
        tenant?.security_deposit === null || tenant?.security_deposit === undefined
          ? ""
          : String(tenant.security_deposit),
      startDate: tenant?.start_date ?? "",
      leaseEndDate: tenant?.lease_end_date ?? "",
      notes: tenant?.notes ?? "",
    } satisfies TenantFormInput,
    validators: {
      onSubmit: tenantFormSchema,
    },
    onSubmit: async ({ value }) => {
      const parsed = tenantFormSchema.safeParse(value);
      if (!parsed.success) {
        return;
      }

      onSave({
        ...value,
        name: parsed.data.name,
        phone: value.phone.trim(),
        rentAmount: value.rentAmount.trim(),
        securityDeposit: value.securityDeposit.trim(),
        notes: value.notes.trim(),
      });
    },
  });

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <FieldGroup>
        {!tenant && (
          <form.Field
            name="propertyId"
            validators={{
              onBlur: tenantCreateSchema.shape.propertyId,
            }}
          >
            {(field) => {
              const errors = errorMessages(field.state.meta.errors);
              const invalid = field.state.meta.isTouched && errors.length > 0;

              return (
                <Field data-invalid={invalid}>
                  <FieldLabel htmlFor={field.name}>Property</FieldLabel>
                  <Select
                    value={field.state.value}
                    onValueChange={(value) =>
                      field.handleChange(value ?? "")
                    }
                  >
                    <SelectTrigger
                      id={field.name}
                      name={field.name}
                      onBlur={field.handleBlur}
                      aria-invalid={invalid}
                      className="w-full"
                    >
                      <SelectValue placeholder="Select an active property" />
                    </SelectTrigger>
                    <SelectContent>
                      {properties.map((property) => (
                        <SelectItem key={property.id} value={property.id}>
                          {property.name} — {property.address}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {properties.length === 0 && (
                    <FieldDescription>
                      Add an active property before creating a tenancy.
                    </FieldDescription>
                  )}
                  <FieldError>
                    {invalid ? errors.join(", ") : undefined}
                  </FieldError>
                </Field>
              );
            }}
          </form.Field>
        )}
        <form.Field name="name" validators={{ onBlur: tenantNameSchema }}>
          {(field) => {
            const errors = errorMessages(field.state.meta.errors);
            const invalid = field.state.meta.isTouched && errors.length > 0;

            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={field.name}>Tenant name</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  autoComplete="name"
                  maxLength={120}
                  placeholder="Full name"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                />
                <FieldError>
                  {invalid ? errors.join(", ") : undefined}
                </FieldError>
              </Field>
            );
          }}
        </form.Field>
        <form.Field name="phone" validators={{ onBlur: tenantPhoneSchema }}>
          {(field) => {
            const errors = errorMessages(field.state.meta.errors);
            const invalid = field.state.meta.isTouched && errors.length > 0;

            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={field.name}>
                  Phone <span className="font-normal text-slate-500">(optional)</span>
                </FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  type="tel"
                  autoComplete="tel"
                  maxLength={40}
                  placeholder="Tenant phone number"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                />
                <FieldError>
                  {invalid ? errors.join(", ") : undefined}
                </FieldError>
              </Field>
            );
          }}
        </form.Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field
            name="rentAmount"
            validators={{ onBlur: tenantRentAmountSchema }}
          >
            {(field) => {
              const errors = errorMessages(field.state.meta.errors);
              const invalid = field.state.meta.isTouched && errors.length > 0;

              return (
                <Field data-invalid={invalid}>
                  <FieldLabel htmlFor={field.name}>Rent amount (LKR)</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    type="text"
                    inputMode="decimal"
                    placeholder="e.g. 25000.00"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    aria-invalid={invalid}
                  />
                  <FieldError>
                    {invalid ? errors.join(", ") : undefined}
                  </FieldError>
                </Field>
              );
            }}
          </form.Field>
          <form.Field name="rentPeriod">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>Rent period</FieldLabel>
                <Select
                  value={field.state.value}
                  onValueChange={(value) => {
                    if (value === "monthly" || value === "daily") {
                      field.handleChange(value);
                    }
                  }}
                >
                  <SelectTrigger
                    id={field.name}
                    name={field.name}
                    className="w-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            )}
          </form.Field>
        </div>
        <form.Field
          name="securityDeposit"
          validators={{ onBlur: tenantDepositSchema }}
        >
          {(field) => {
            const errors = errorMessages(field.state.meta.errors);
            const invalid = field.state.meta.isTouched && errors.length > 0;

            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={field.name}>
                  Security deposit (LKR){" "}
                  <span className="font-normal text-slate-500">(optional)</span>
                </FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  type="text"
                  inputMode="decimal"
                  placeholder="Leave blank if there is no deposit"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                />
                <FieldError>
                  {invalid ? errors.join(", ") : undefined}
                </FieldError>
              </Field>
            );
          }}
        </form.Field>
        <form.Field
          name="startDate"
          validators={{ onBlur: tenantStartDateSchema }}
        >
          {(field) => {
            const errors = errorMessages(field.state.meta.errors);
            const invalid = field.state.meta.isTouched && errors.length > 0;
            const selectedDate = field.state.value
              ? parseLocalDate(field.state.value)
              : undefined;

            return (
              <Field data-invalid={invalid}>
                <FieldLabel>Move-in date</FieldLabel>
                <Popover open={startDateOpen} onOpenChange={setStartDateOpen}>
                  <PopoverTrigger
                    render={
                      <Button
                        type="button"
                        variant="outline"
                        aria-invalid={invalid}
                        className="w-full justify-start text-left font-normal aria-invalid:border-destructive"
                      />
                    }
                  >
                    <CalendarDays aria-hidden="true" />
                    {selectedDate ? (
                      format(selectedDate, "PPP")
                    ) : (
                      <span className="text-muted-foreground">
                        Choose move-in date
                      </span>
                    )}
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={(date) => {
                        const nextStartDate = date
                          ? format(date, "yyyy-MM-dd")
                          : "";
                        field.handleChange(nextStartDate);
                        if (nextStartDate) {
                          form.setFieldValue("leaseEndDate", (leaseEndDate) =>
                            leaseEndDate && leaseEndDate < nextStartDate
                              ? ""
                              : leaseEndDate,
                          );
                        }
                        setStartDateOpen(false);
                      }}
                    />
                  </PopoverContent>
                </Popover>
                <FieldError>
                  {invalid ? errors.join(", ") : undefined}
                </FieldError>
              </Field>
            );
          }}
        </form.Field>
        <form.Field
          name="leaseEndDate"
          validators={{ onBlur: tenantLeaseEndDateSchema }}
        >
          {(field) => {
            const errors = errorMessages(field.state.meta.errors);
            const invalid = field.state.meta.isTouched && errors.length > 0;
            const selectedDate = field.state.value
              ? parseLocalDate(field.state.value)
              : undefined;
            const startDate = form.state.values.startDate
              ? parseLocalDate(form.state.values.startDate)
              : undefined;

            return (
              <Field data-invalid={invalid}>
                <FieldLabel>Planned move-out date</FieldLabel>
                <Popover
                  open={leaseEndDateOpen}
                  onOpenChange={setLeaseEndDateOpen}
                >
                  <PopoverTrigger
                    render={
                      <Button
                        type="button"
                        variant="outline"
                        aria-invalid={invalid}
                        className="w-full justify-start text-left font-normal aria-invalid:border-destructive"
                      />
                    }
                  >
                    <CalendarDays aria-hidden="true" />
                    {selectedDate ? (
                      format(selectedDate, "PPP")
                    ) : (
                      <span className="text-muted-foreground">
                        No planned move-out date
                      </span>
                    )}
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      disabled={startDate ? { before: startDate } : undefined}
                      onSelect={(date) => {
                        field.handleChange(date ? format(date, "yyyy-MM-dd") : "");
                        setLeaseEndDateOpen(false);
                      }}
                    />
                    {selectedDate && (
                      <div className="border-t p-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="w-full"
                          onClick={() => field.handleChange("")}
                        >
                          Clear planned date
                        </Button>
                      </div>
                    )}
                  </PopoverContent>
                </Popover>
                <FieldDescription>
                  Optional. Must be on or after the move-in date.
                </FieldDescription>
                <FieldError>
                  {invalid ? errors.join(", ") : undefined}
                </FieldError>
              </Field>
            );
          }}
        </form.Field>
        <form.Field name="notes" validators={{ onBlur: tenantNotesSchema }}>
          {(field) => {
            const errors = errorMessages(field.state.meta.errors);
            const invalid = field.state.meta.isTouched && errors.length > 0;

            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={field.name}>
                  Notes <span className="font-normal text-slate-500">(optional)</span>
                </FieldLabel>
                <Textarea
                  id={field.name}
                  name={field.name}
                  rows={3}
                  maxLength={2000}
                  placeholder="Any useful details about this tenancy"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                  className="text-sm"
                />
                <FieldError>
                  {invalid ? errors.join(", ") : undefined}
                </FieldError>
              </Field>
            );
          }}
        </form.Field>
      </FieldGroup>
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={isSaving}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <form.Subscribe
          selector={(state) => [state.canSubmit, state.isSubmitting]}
        >
          {([canSubmit, isSubmitting]) => (
            <Button
              type="submit"
              disabled={!canSubmit || isSaving || isSubmitting}
              className="bg-emerald-700 text-white hover:bg-emerald-800"
            >
              {isSaving || isSubmitting
                ? "Saving..."
                : tenant
                  ? "Save changes"
                  : "Add tenant"}
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  );
}

function EndTenancyForm({
  tenant,
  isSaving,
  onCancel,
  onEnd,
}: {
  tenant: Tenant;
  isSaving: boolean;
  onCancel: () => void;
  onEnd: (endedOn: string) => void;
}) {
  const [date, setDate] = useState<Date>();
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const moveInDate = parseLocalDate(tenant.start_date);
  const today = parseLocalDate(new Date().toISOString().slice(0, 10));

  return (
    <div className="space-y-5">
      <Field>
        <FieldLabel>Move-out date</FieldLabel>
        <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
          <PopoverTrigger
            render={
              <Button
                type="button"
                variant="outline"
                className="w-full justify-start text-left font-normal"
              />
            }
          >
            <CalendarDays aria-hidden="true" />
            {date ? (
              format(date, "PPP")
            ) : (
              <span className="text-muted-foreground">Choose move-out date</span>
            )}
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={date}
              disabled={{ before: moveInDate, after: today }}
              onSelect={(selectedDate) => {
                setDate(selectedDate);
                setDatePickerOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
        <FieldDescription>
          The move-out date cannot be before {formatDate(tenant.start_date)}.
        </FieldDescription>
      </Field>
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={isSaving}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          type="button"
          disabled={!date || isSaving}
          className="bg-amber-700 text-white hover:bg-amber-800"
          onClick={() => {
            if (date) {
              onEnd(format(date, "yyyy-MM-dd"));
            }
          }}
        >
          {isSaving ? "Ending tenancy..." : "End tenancy"}
        </Button>
      </DialogFooter>
    </div>
  );
}

export function TenantsManager() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<TenantStatus>("active");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [endingTenant, setEndingTenant] = useState<Tenant | null>(null);
  const lastErrorToastAt = useRef(0);

  const propertiesQuery = useQuery({
    queryKey: ["properties", "options"],
    queryFn: () =>
      request<{ properties: PropertyOption[] }>("/api/properties/options"),
    staleTime: 30_000,
  });

  const tenantsQuery = useQuery({
    queryKey: ["tenants", status, page],
    queryFn: () =>
      request<TenantListResponse>(
        `/api/tenants?status=${status}&page=${page}`,
      ),
    staleTime: 30_000,
    retry: 1,
  });

  useEffect(() => {
    if (
      tenantsQuery.isError &&
      tenantsQuery.errorUpdatedAt !== lastErrorToastAt.current
    ) {
      lastErrorToastAt.current = tenantsQuery.errorUpdatedAt;
      toast.error(tenantsQuery.error.message);
    }
  }, [
    tenantsQuery.isError,
    tenantsQuery.error,
    tenantsQuery.errorUpdatedAt,
  ]);

  useEffect(() => {
    if (
      propertiesQuery.isError &&
      propertiesQuery.errorUpdatedAt !== lastErrorToastAt.current
    ) {
      lastErrorToastAt.current = propertiesQuery.errorUpdatedAt;
      toast.error(propertiesQuery.error.message);
    }
  }, [
    propertiesQuery.isError,
    propertiesQuery.error,
    propertiesQuery.errorUpdatedAt,
  ]);

  const saveMutation = useMutation({
    mutationFn: ({
      tenantId,
      input,
    }: {
      tenantId: string | null;
      input: TenantFormOutput;
    }) =>
      request<Tenant>(
        tenantId
          ? `/api/tenants/${encodeURIComponent(tenantId)}`
          : "/api/tenants",
        {
          method: tenantId ? "PATCH" : "POST",
          body: JSON.stringify(
            tenantId
              ? {
                  name: input.name,
                  phone: input.phone,
                  rentAmount: input.rentAmount,
                  rentPeriod: input.rentPeriod,
                  securityDeposit: input.securityDeposit,
                  startDate: input.startDate,
                  lease_end_date: input.leaseEndDate || null,
                  notes: input.notes,
                }
              : {
                  propertyId: input.propertyId,
                  name: input.name,
                  phone: input.phone,
                  rentAmount: input.rentAmount,
                  rentPeriod: input.rentPeriod,
                  securityDeposit: input.securityDeposit,
                  startDate: input.startDate,
                  lease_end_date: input.leaseEndDate || null,
                  notes: input.notes,
                },
          ),
        },
      ),
    onSuccess: async (_tenant, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["tenants"] }),
        queryClient.invalidateQueries({ queryKey: ["properties"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-overview"] }),
      ]);
      setIsFormOpen(false);
      setEditingTenant(null);
      if (!variables.tenantId) {
        setStatus("active");
        setPage(1);
      }
      toast.success(
        variables.tenantId
          ? "Tenant details updated."
          : "Tenant added to this property.",
      );
    },
    onError: (error) => toast.error(error.message),
  });

  const endMutation = useMutation({
    mutationFn: ({ tenantId, endedOn }: { tenantId: string; endedOn: string }) =>
      request<{ id: string; ended_on: string }>(
        `/api/tenants/${encodeURIComponent(tenantId)}/end`,
        {
          method: "POST",
          body: JSON.stringify({ endedOn }),
        },
      ),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["tenants"] }),
        queryClient.invalidateQueries({ queryKey: ["properties"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-overview"] }),
      ]);
      setEndingTenant(null);
      toast.success("Tenancy ended. The tenant history has been kept.");
    },
    onError: (error) => toast.error(error.message),
  });

  const tenants = tenantsQuery.data?.tenants ?? [];
  const total = tenantsQuery.data?.total ?? 0;
  const pageSize = tenantsQuery.data?.pageSize ?? 10;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const properties = propertiesQuery.data?.properties ?? [];

  function changeStatus(nextStatus: TenantStatus) {
    setStatus(nextStatus);
    setPage(1);
  }

  function openCreateForm() {
    setEditingTenant(null);
    setIsFormOpen(true);
  }

  function closeForm(open: boolean) {
    setIsFormOpen(open);
    if (!open) {
      setEditingTenant(null);
    }
  }

  return (
    <section aria-labelledby="tenants-heading">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold tracking-wide text-emerald-700">
            RentBook workspace
          </p>
          <h1
            id="tenants-heading"
            className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl"
          >
            Tenants
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
            Manage current tenancies and keep a history of past tenants.
          </p>
        </div>
        {propertiesQuery.data?.properties.length === 0 ? (
          <Link
            href="/dashboard/properties"
            className={buttonVariants({
              variant: "outline",
              className:
                "h-10 w-full border-emerald-200 bg-white text-emerald-900 hover:bg-emerald-50 sm:w-auto",
            })}
          >
            <Building2 aria-hidden="true" />
            Add a property first
          </Link>
        ) : (
          <Button
            size="lg"
            disabled={propertiesQuery.isPending || propertiesQuery.isError}
            className="h-10 w-full bg-emerald-700 text-white hover:bg-emerald-800 sm:w-auto"
            onClick={openCreateForm}
          >
            <Plus aria-hidden="true" />
            {propertiesQuery.isPending ? "Loading properties..." : "Add tenant"}
          </Button>
        )}
      </div>

      <div className="mt-7 flex gap-2 border-b border-slate-200">
        {(["active", "ended"] as const).map((nextStatus) => (
          <button
            key={nextStatus}
            type="button"
            aria-pressed={status === nextStatus}
            onClick={() => changeStatus(nextStatus)}
            className={`border-b-2 px-3 py-2 text-sm font-medium capitalize transition-colors ${
              status === nextStatus
                ? "border-emerald-700 text-emerald-800"
                : "border-transparent text-slate-600 hover:text-slate-950"
            }`}
          >
            {nextStatus === "active" ? "Active tenants" : "Tenancy history"}
          </button>
        ))}
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {tenantsQuery.isPending ? (
          <div className="p-8 text-center text-sm text-slate-600" role="status">
            Loading tenants...
          </div>
        ) : tenantsQuery.isError ? (
          <div className="flex flex-col items-center gap-3 p-8 text-center">
            <p className="text-sm text-slate-700">
              We couldn&apos;t load your tenants.
            </p>
            <Button
              variant="outline"
              onClick={() => void tenantsQuery.refetch()}
            >
              Try again
            </Button>
          </div>
        ) : tenants.length === 0 &&
          status === "active" &&
          propertiesQuery.isPending ? (
          <div className="p-8 text-center text-sm text-slate-600" role="status">
            Loading your properties...
          </div>
        ) : tenants.length === 0 &&
          status === "active" &&
          propertiesQuery.isError ? (
          <div className="flex flex-col items-center gap-3 p-8 text-center">
            <p className="text-sm text-slate-700">
              We couldn&apos;t load your properties, so tenant setup isn&apos;t
              available yet.
            </p>
            <Button
              variant="outline"
              onClick={() => void propertiesQuery.refetch()}
            >
              Try again
            </Button>
          </div>
        ) : tenants.length === 0 ? (
          <div className="px-5 py-10 text-center sm:px-6 sm:py-14">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              {status === "active" && properties.length === 0 ? (
                <Building2 aria-hidden="true" className="size-5" />
              ) : (
                <UserRound aria-hidden="true" className="size-5" />
              )}
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-950">
              {status === "active"
                ? properties.length === 0
                  ? "Add a property before a tenant"
                  : "No active tenants yet"
                : "No tenancy history yet"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              {status === "active"
                ? properties.length === 0
                  ? "Tenants are linked to a property. Add the property first, then come back to set up its tenancy."
                  : "Add a tenant to an active property to start tracking rent and tenancy dates."
                : "When a tenancy ends, its history will remain available here."}
            </p>
            {status === "active" &&
              (properties.length === 0 ? (
                <Link
                  href="/dashboard/properties"
                  className={buttonVariants({
                    className:
                      "mt-5 h-10 w-full bg-emerald-700 text-white hover:bg-emerald-800 sm:w-auto",
                  })}
                >
                  <Plus aria-hidden="true" />
                  Add your first property
                </Link>
              ) : (
                <Button
                  className="mt-5 w-full bg-emerald-700 text-white hover:bg-emerald-800 sm:w-auto"
                  onClick={openCreateForm}
                >
                  <Plus aria-hidden="true" />
                  Add tenant
                </Button>
              ))}
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 lg:hidden">
              {tenants.map((tenant) => (
                <article
                  key={tenant.id}
                  className="px-4 py-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="break-words font-semibold text-slate-950">
                        {tenant.name}
                      </h2>
                      {tenant.phone && (
                        <p className="mt-1 text-sm text-slate-600">
                          {tenant.phone}
                        </p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                        tenant.ended_on
                          ? "bg-slate-100 text-slate-700"
                          : "bg-emerald-50 text-emerald-800"
                      }`}
                    >
                      {tenant.ended_on ? "Ended" : "Active"}
                    </span>
                  </div>
                  <div className="mt-3 space-y-3 text-sm">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Property
                      </p>
                      <p className="mt-1 font-medium text-slate-900">
                        {tenant.property?.name ?? "Property unavailable"}
                      </p>
                      {tenant.property?.address && (
                        <p className="mt-1 text-slate-600">
                          {tenant.property.address}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-600">Rent</span>
                      <span className="font-medium text-slate-900">
                        LKR {tenant.rent_amount.toLocaleString("en-LK", {
                          minimumFractionDigits: 0,
                          maximumFractionDigits: 2,
                        })}{" "}
                        {tenant.rent_period}
                      </span>
                    </div>
                    <div>
                      <p className="text-slate-600">
                        Move-in: {formatDate(tenant.start_date)}
                      </p>
                      {tenant.lease_end_date && (
                        <p className="mt-1 text-slate-600">
                          Planned move-out: {formatDate(tenant.lease_end_date)}
                        </p>
                      )}
                      {tenant.ended_on && (
                        <p className="mt-1 text-slate-600">
                          Actual move-out: {formatDate(tenant.ended_on)}
                        </p>
                      )}
                    </div>
                  </div>
                  <Link
                    href={`/dashboard/tenants/${encodeURIComponent(tenant.id)}`}
                    className="mt-3 inline-flex min-h-10 items-center text-sm font-medium text-emerald-800 underline-offset-4 hover:underline"
                  >
                    Rent history
                  </Link>
                  {tenant.ended_on === null && (
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setEditingTenant(tenant);
                          setIsFormOpen(true);
                        }}
                      >
                        Edit tenant
                      </Button>
                      <Button
                        variant="outline"
                        className="text-amber-800"
                        onClick={() => setEndingTenant(tenant)}
                      >
                        End tenancy
                      </Button>
                    </div>
                  )}
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto lg:block">
            <Table>
              <TableHeader className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="px-5 py-3.5">Tenant</TableHead>
                  <TableHead className="px-5 py-3.5">Property</TableHead>
                  <TableHead className="px-5 py-3.5">Rent</TableHead>
                  <TableHead className="px-5 py-3.5">Dates</TableHead>
                  <TableHead className="px-5 py-3.5">Status</TableHead>
                  <TableHead className="px-5 py-3.5 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tenants.map((tenant) => (
                  <TableRow key={tenant.id} className="align-top">
                    <TableHead className="px-5 py-4 font-medium text-slate-900">
                      <Link
                        href={`/dashboard/tenants/${encodeURIComponent(tenant.id)}`}
                        className="font-medium text-emerald-800 underline-offset-4 hover:underline"
                      >
                        {tenant.name}
                      </Link>
                      {tenant.phone && (
                        <div className="mt-1 font-normal text-slate-500">
                          {tenant.phone}
                        </div>
                      )}
                      <Link
                        href={`/dashboard/tenants/${encodeURIComponent(tenant.id)}`}
                        className="mt-1 block text-sm text-slate-600 underline-offset-4 hover:text-emerald-800 hover:underline"
                      >
                        Rent history
                      </Link>
                    </TableHead>
                    <TableCell className="max-w-xs whitespace-normal px-5 py-4">
                      {tenant.property ? (
                        <>
                          <div className="font-medium text-slate-900">
                            {tenant.property.name}
                          </div>
                          <div className="mt-1 text-slate-500">
                            {tenant.property.address}
                          </div>
                        </>
                      ) : (
                        <span className="text-slate-500">
                          Property unavailable
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="px-5 py-4 text-slate-700">
                      <div>
                        LKR {tenant.rent_amount.toLocaleString("en-LK", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </div>
                      <div className="mt-1 capitalize text-slate-500">
                        {tenant.rent_period}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-5 py-4 text-slate-600">
                      <div>Move-in: {formatDate(tenant.start_date)}</div>
                      {tenant.lease_end_date && (
                        <div className="mt-1">
                          Planned move-out: {formatDate(tenant.lease_end_date)}
                        </div>
                      )}
                      {tenant.ended_on && (
                        <div className="mt-1">
                          Actual move-out: {formatDate(tenant.ended_on)}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          tenant.ended_on
                            ? "bg-slate-100 text-slate-700"
                            : "bg-emerald-50 text-emerald-800"
                        }`}
                      >
                        {tenant.ended_on ? "Ended" : "Active"}
                      </span>
                    </TableCell>
                    <TableCell className="px-5 py-3">
                      {tenant.ended_on === null && (
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${tenant.name}`}
                            onClick={() => {
                              setEditingTenant(tenant);
                              setIsFormOpen(true);
                            }}
                          >
                            <Pencil aria-hidden="true" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-amber-800 hover:bg-amber-50"
                            onClick={() => setEndingTenant(tenant)}
                          >
                            End tenancy
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
            <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-sm text-slate-600" aria-live="polite">
                Showing {(page - 1) * pageSize + 1}–
                {Math.min(page * pageSize, total)} of {total} tenancies
              </p>
              <Pagination className="mx-0 w-auto justify-start sm:justify-end">
                <PaginationContent>
                  <PaginationItem>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1 || tenantsQuery.isFetching}
                      onClick={() => setPage((current) => current - 1)}
                    >
                      Previous
                    </Button>
                  </PaginationItem>
                  <PaginationItem>
                    <span className="px-2 text-sm text-slate-600" aria-current="page">
                      Page {page} of {totalPages}
                    </span>
                  </PaginationItem>
                  <PaginationItem>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages || tenantsQuery.isFetching}
                      onClick={() => setPage((current) => current + 1)}
                    >
                      Next
                    </Button>
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          </>
        )}
      </div>

      <Dialog open={isFormOpen} onOpenChange={closeForm}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingTenant ? "Edit tenant" : "Add a tenant"}
            </DialogTitle>
            <DialogDescription>
              {editingTenant
                ? "Update the tenant details for this active tenancy."
                : "Add the tenant and tenancy details for an active property."}
            </DialogDescription>
          </DialogHeader>
          {isFormOpen && (
            <TenantForm
              key={editingTenant?.id ?? "new-tenant"}
              tenant={editingTenant}
              properties={properties}
              isSaving={saveMutation.isPending}
              onCancel={() => closeForm(false)}
              onSave={(input) =>
                saveMutation.mutate({
                  tenantId: editingTenant?.id ?? null,
                  input,
                })
              }
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={endingTenant !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEndingTenant(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>End this tenancy?</DialogTitle>
            <DialogDescription>
              {endingTenant
                ? `This will mark ${endingTenant.name}'s tenancy as ended. The tenant and rent history will be kept.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          {endingTenant && (
            <EndTenancyForm
              key={endingTenant.id}
              tenant={endingTenant}
              isSaving={endMutation.isPending}
              onCancel={() => setEndingTenant(null)}
              onEnd={(endedOn) =>
                endMutation.mutate({ tenantId: endingTenant.id, endedOn })
              }
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
