"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "@tanstack/react-form";
import { Archive, MapPin, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from "@/components/ui/pagination";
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
  Property,
  PropertyInput,
  PropertyListResponse,
} from "@/lib/properties/types";
import {
  propertyAddressSchema,
  propertyFormSchema,
  propertyNameSchema,
  propertyNotesSchema,
} from "@/lib/properties/validation";

type ApiResponse<T> = ApiErrorResponse & { data?: T };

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

function getErrorMessages(errors: unknown[]) {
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

function PropertyForm({
  property,
  isSaving,
  onCancel,
  onSave,
}: {
  property: Property | null;
  isSaving: boolean;
  onCancel: () => void;
  onSave: (input: PropertyInput) => void;
}) {
  const form = useForm({
    defaultValues: {
      name: property?.name ?? "",
      address: property?.address ?? "",
      notes: property?.notes ?? "",
    },
    validators: {
      onSubmit: propertyFormSchema,
    },
    onSubmit: async ({ value }) => {
      onSave({
        name: value.name.trim(),
        address: value.address.trim(),
        notes: value.notes.trim() || null,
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
        <form.Field
          name="name"
          validators={{ onBlur: propertyNameSchema }}
        >
          {(field) => {
            const errors = getErrorMessages(field.state.meta.errors);
            const invalid = field.state.meta.isTouched && errors.length > 0;

            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={field.name}>Property name</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  autoComplete="organization"
                  maxLength={120}
                  placeholder="e.g. Maple Street Apartments"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                />
                <FieldDescription>
                  Use a name that will be easy to recognize.
                </FieldDescription>
                <FieldError>{invalid ? errors.join(", ") : undefined}</FieldError>
              </Field>
            );
          }}
        </form.Field>
        <form.Field
          name="address"
          validators={{ onBlur: propertyAddressSchema }}
        >
          {(field) => {
            const errors = getErrorMessages(field.state.meta.errors);
            const invalid = field.state.meta.isTouched && errors.length > 0;

            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={field.name}>Address</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  autoComplete="street-address"
                  maxLength={500}
                  placeholder="Street, city, and postcode"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                />
                <FieldError>{invalid ? errors.join(", ") : undefined}</FieldError>
              </Field>
            );
          }}
        </form.Field>
        <form.Field
          name="notes"
          validators={{ onBlur: propertyNotesSchema }}
        >
          {(field) => {
            const errors = getErrorMessages(field.state.meta.errors);
            const invalid = field.state.meta.isTouched && errors.length > 0;

            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={field.name}>
                  Notes <span className="font-normal text-slate-500">(optional)</span>
                </FieldLabel>
                <Textarea
                  id={field.name}
                  name={field.name}
                  maxLength={2000}
                  rows={3}
                  placeholder="Any useful details about this property"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                  className="text-sm"
                />
                <FieldDescription>
                  Optional details, up to 2,000 characters.
                </FieldDescription>
                <FieldError>{invalid ? errors.join(", ") : undefined}</FieldError>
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
                : property
                  ? "Save changes"
                  : "Add property"}
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  );
}

export function PropertiesManager() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [archivingProperty, setArchivingProperty] = useState<Property | null>(
    null,
  );
  const lastErrorToastAt = useRef(0);

  const propertiesQuery = useQuery({
    queryKey: ["properties", page],
    queryFn: () => request<PropertyListResponse>(`/api/properties?page=${page}`),
    staleTime: 30_000,
    retry: 1,
  });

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
      propertyId,
      input,
    }: {
      propertyId: string | null;
      input: PropertyInput;
    }) =>
      request<Property>(
        propertyId
          ? `/api/properties/${encodeURIComponent(propertyId)}`
          : "/api/properties",
        {
          method: propertyId ? "PATCH" : "POST",
          body: JSON.stringify(input),
        },
      ),
    onSuccess: async (_property, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["properties"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-overview"] }),
      ]);
      setIsFormOpen(false);
      setEditingProperty(null);

      if (!variables.propertyId) {
        setPage(1);
      }

      toast.success(
        variables.propertyId
          ? "Property details updated."
          : "Property added to your portfolio.",
      );
    },
    onError: (error) => toast.error(error.message),
  });

  const archiveMutation = useMutation({
    mutationFn: (propertyId: string) =>
      request<{ id: string }>(
        `/api/properties/${encodeURIComponent(propertyId)}/archive`,
        { method: "POST" },
      ),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["properties"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-overview"] }),
      ]);
      if (page > 1 && properties.length === 1) {
        setPage((current) => current - 1);
      }
      setArchivingProperty(null);
      toast.success("Property archived and removed from your active list.");
    },
    onError: (error) => toast.error(error.message),
  });

  const properties = propertiesQuery.data?.properties ?? [];
  const total = propertiesQuery.data?.total ?? 0;
  const pageSize = propertiesQuery.data?.pageSize ?? 5;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function openCreateForm() {
    setEditingProperty(null);
    setIsFormOpen(true);
  }

  function openEditForm(property: Property) {
    setEditingProperty(property);
    setIsFormOpen(true);
  }

  function closeForm(open: boolean) {
    setIsFormOpen(open);
    if (!open) {
      setEditingProperty(null);
    }
  }

  return (
    <section aria-labelledby="properties-heading">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold tracking-wide text-emerald-700">
            RentBook workspace
          </p>
          <h1
            id="properties-heading"
            className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl"
          >
            Properties
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
            Keep your rental properties organized in one place.
          </p>
        </div>
        <Button
          size="lg"
          className="h-10 w-full bg-emerald-700 text-white hover:bg-emerald-800 sm:w-auto"
          onClick={openCreateForm}
        >
          <Plus aria-hidden="true" />
          Add property
        </Button>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white sm:mt-8">
        {propertiesQuery.isPending ? (
          <div className="p-8 text-center text-sm text-slate-600" role="status">
            Loading your properties...
          </div>
        ) : propertiesQuery.isError ? (
          <div className="flex flex-col items-center gap-3 p-8 text-center">
            <p className="text-sm text-slate-700">
              We couldn&apos;t load your properties.
            </p>
            <Button
              variant="outline"
              onClick={() => void propertiesQuery.refetch()}
            >
              Try again
            </Button>
          </div>
        ) : properties.length === 0 ? (
          <div className="px-5 py-10 text-center sm:px-6 sm:py-14">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <MapPin aria-hidden="true" className="size-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold">No properties yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              Add your first property to start organizing your rental portfolio.
            </p>
            <Button
              className="mt-5 bg-emerald-700 text-white hover:bg-emerald-800"
              onClick={openCreateForm}
            >
              <Plus aria-hidden="true" />
              Add your first property
            </Button>
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 lg:hidden">
              {properties.map((property) => (
                <article
                  key={property.id}
                  className="px-4 py-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="break-words font-semibold text-slate-950">
                        {property.name}
                      </h2>
                      <span
                        className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          property.activeTenant
                            ? "bg-emerald-50 text-emerald-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {property.activeTenant ? "Occupied" : "Vacant"}
                      </span>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${property.name}`}
                        onClick={() => openEditForm(property)}
                      >
                        <Pencil aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-slate-600 hover:bg-amber-50 hover:text-amber-800"
                        aria-label={`Archive ${property.name}`}
                        onClick={() => setArchivingProperty(property)}
                      >
                        <Archive aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                  <p className="mt-2 break-words text-sm text-slate-600">
                    {property.address}
                  </p>
                  {property.notes && (
                    <p className="mt-2 break-words text-sm text-slate-500">
                      {property.notes}
                    </p>
                  )}
                  {property.activeTenant ? (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm">
                        <p className="font-medium text-slate-900">
                          {property.activeTenant.name}
                        </p>
                        <p className="mt-1 text-slate-600">
                          LKR {property.activeTenant.rent_amount.toLocaleString("en-LK", {
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 2,
                          })}{" "}
                          {property.activeTenant.rent_period}
                        </p>
                      </div>
                      <Link
                        href={`/dashboard/tenants/${encodeURIComponent(property.activeTenant.id)}`}
                        className="text-sm font-medium text-emerald-800 underline-offset-4 hover:underline"
                      >
                        Rent history
                      </Link>
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-slate-500">
                      No current tenant
                    </p>
                  )}
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto lg:block">
              <Table>
              <TableHeader className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="px-5 py-3.5">Property</TableHead>
                  <TableHead className="px-5 py-3.5">Address</TableHead>
                  <TableHead className="px-5 py-3.5">Occupancy</TableHead>
                  <TableHead className="px-5 py-3.5">Current tenant</TableHead>
                  <TableHead className="px-5 py-3.5">Rent history</TableHead>
                  <TableHead className="px-5 py-3.5">Notes</TableHead>
                  <TableHead className="px-5 py-3.5 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {properties.map((property) => (
                  <TableRow key={property.id} className="align-top">
                    <TableHead className="px-5 py-4 font-medium text-slate-900">
                      {property.name}
                    </TableHead>
                    <TableCell className="max-w-xs whitespace-normal px-5 py-4 text-slate-600">
                      {property.address}
                    </TableCell>
                    <TableCell className="px-5 py-4 text-slate-700">
                      {property.activeTenant ? "Occupied" : "Vacant"}
                    </TableCell>
                    <TableCell className="px-5 py-4 text-slate-700">
                      {property.activeTenant?.name ?? "—"}
                    </TableCell>
                    <TableCell className="px-5 py-4">
                      {property.activeTenant ? (
                        <Link
                          href={`/dashboard/tenants/${encodeURIComponent(property.activeTenant.id)}`}
                          className="font-medium text-emerald-800 underline-offset-4 hover:underline"
                        >
                          View rent history
                        </Link>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="max-w-xs whitespace-normal px-5 py-4 text-slate-600">
                      {property.notes || "—"}
                    </TableCell>
                    <TableCell className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${property.name}`}
                          onClick={() => openEditForm(property)}
                        >
                          <Pencil aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-slate-600 hover:bg-amber-50 hover:text-amber-800"
                          aria-label={`Archive ${property.name}`}
                          onClick={() => setArchivingProperty(property)}
                        >
                          <Archive aria-hidden="true" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              </Table>
            </div>
            <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-sm text-slate-600" aria-live="polite">
                {total === 0
                  ? "No properties"
                  : `Showing ${(page - 1) * pageSize + 1}–${Math.min(
                      page * pageSize,
                      total,
                    )} of ${total} properties`}
              </p>
              <Pagination className="mx-0 w-auto justify-start sm:justify-end">
                <PaginationContent>
                  <PaginationItem>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1 || propertiesQuery.isFetching}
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
                      disabled={page >= totalPages || propertiesQuery.isFetching}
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingProperty ? "Edit property" : "Add a property"}
            </DialogTitle>
            <DialogDescription>
              Add the property name and address. You can update these details
              later.
            </DialogDescription>
          </DialogHeader>
          {isFormOpen && (
            <PropertyForm
              key={editingProperty?.id ?? "new-property"}
              property={editingProperty}
              isSaving={saveMutation.isPending}
              onCancel={() => closeForm(false)}
              onSave={(input) =>
                saveMutation.mutate({
                  propertyId: editingProperty?.id ?? null,
                  input,
                })
              }
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={archivingProperty !== null}
        onOpenChange={(open) => {
          if (!open) {
            setArchivingProperty(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Archive this property?</DialogTitle>
            <DialogDescription>
              {archivingProperty
                ? `${archivingProperty.name} will be hidden from your active properties. Its details and records will be kept.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={archiveMutation.isPending}
              onClick={() => setArchivingProperty(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!archivingProperty || archiveMutation.isPending}
              className="bg-amber-700 text-white hover:bg-amber-800"
              onClick={() => {
                if (archivingProperty) {
                  archiveMutation.mutate(archivingProperty.id);
                }
              }}
            >
              {archiveMutation.isPending ? "Archiving..." : "Archive property"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
