"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { PaymentReceipt, RentApiError } from "@/lib/rent/types";
import {
  paymentAmountFieldSchema,
  paymentDateFieldSchema,
  recordPaymentSchema,
} from "@/lib/rent/validation";

type PaymentInput = {
  amount: string;
  paidOn: string;
  paymentMethod: "cash" | "bank";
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
  const result = (await response.json()) as RentApiError & { data?: T };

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
  return errors.flatMap((error) =>
    error && typeof error === "object" && "message" in error
      ? [String(error.message)]
      : typeof error === "string"
        ? [error]
        : [],
  );
}

function formatLkr(amount: number) {
  return `LKR ${amount.toLocaleString("en-LK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value: string) {
  return format(parseISO(value), "dd MMM yyyy");
}

function PaymentForm({
  maxAmount,
  initialAmount,
  amountDescription,
  isSaving,
  onCancel,
  onSubmit,
}: {
  maxAmount: number;
  initialAmount: number;
  amountDescription: string;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (value: PaymentInput) => void;
}) {
  const formSchema = recordPaymentSchema.refine(
    (value) => Number(value.amount) <= maxAmount,
    {
      message: "Payment cannot exceed the amount available for this payment.",
      path: ["amount"],
    },
  );
  const today = format(new Date(), "yyyy-MM-dd");
  const form = useForm({
    defaultValues: {
      amount: initialAmount.toFixed(2),
      paidOn: today,
      paymentMethod: "cash" as "cash" | "bank",
      notes: "",
    },
    validators: {
      onSubmit: formSchema,
    },
    onSubmit: async ({ value }) => {
      onSubmit(value);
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
          name="amount"
          validators={{
            onBlur: paymentAmountFieldSchema.refine(
              (value) => Number(value) <= maxAmount,
              {
                message: "Payment cannot exceed the amount available for this payment.",
              },
            ),
          }}
        >
          {(field) => {
            const errors = getErrorMessages(field.state.meta.errors);
            const invalid = field.state.meta.isTouched && errors.length > 0;

            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={field.name}>Amount received (LKR)</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  max={maxAmount.toFixed(2)}
                  step="0.01"
                  required
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                />
                <FieldDescription>
                  {amountDescription}
                </FieldDescription>
                <FieldError>{invalid ? errors.join(", ") : undefined}</FieldError>
              </Field>
            );
          }}
        </form.Field>
        <form.Field
          name="paidOn"
          validators={{ onBlur: paymentDateFieldSchema }}
        >
          {(field) => {
            const errors = getErrorMessages(field.state.meta.errors);
            const invalid = field.state.meta.isTouched && errors.length > 0;

            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={field.name}>Payment date</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  type="date"
                  max={today}
                  required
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
        <form.Field name="paymentMethod">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={field.name}>Payment method</FieldLabel>
              <Select
                value={field.state.value}
                onValueChange={(value) => {
                  if (value === "cash" || value === "bank") {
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
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="bank">Bank transfer</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          )}
        </form.Field>
        <form.Field name="notes">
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
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                  className="text-sm"
                />
                <FieldError>{invalid ? errors.join(", ") : undefined}</FieldError>
              </Field>
            );
          }}
        </form.Field>
      </FieldGroup>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <form.Subscribe selector={(state) => [state.canSubmit]}>
          {([canSubmit]) => (
            <Button
              type="submit"
              disabled={!canSubmit || isSaving || maxAmount <= 0}
              className="bg-emerald-700 text-white hover:bg-emerald-800"
            >
              {isSaving ? "Recording..." : "Record payment"}
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  );
}

export function RecordPaymentDialog({
  tenantId,
  tenantName,
  outstanding,
  period,
  open,
  onOpenChange,
}: {
  tenantId: string;
  tenantName: string;
  outstanding: number;
  period?: {
    label: string;
    balance: number;
  } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);

  const paymentMutation = useMutation({
    mutationFn: (input: PaymentInput) =>
      request<{ paymentId: string }>(
        `/api/tenants/${encodeURIComponent(tenantId)}/payments`,
        {
          method: "POST",
          body: JSON.stringify(input),
        },
      ),
    onSuccess: async ({ paymentId }) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["tenant-rent-entries", tenantId],
        }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-overview"] }),
      ]);
      onOpenChange(false);
      toast.success("Payment recorded and allocated to outstanding rent.");

      try {
        const paymentReceipt = await request<PaymentReceipt>(
          `/api/payments/${encodeURIComponent(paymentId)}`,
        );
        setReceipt(paymentReceipt);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? `Payment was recorded, but its receipt couldn't be loaded: ${error.message}`
            : "Payment was recorded, but its receipt couldn't be loaded.",
        );
      }
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record rent payment</DialogTitle>
            <DialogDescription>
              {period
                ? `For ${period.label}, the amount starts at its remaining balance. Payments are applied to the oldest unpaid rent periods first.`
                : `Recording a payment for ${tenantName}. It will be applied to the oldest unpaid rent periods first.`}
            </DialogDescription>
          </DialogHeader>
          {open && (
            <PaymentForm
              key={`${tenantId}-${period?.label ?? "tenant"}-${period?.balance ?? outstanding}`}
              maxAmount={period ? Math.min(period.balance, outstanding) : outstanding}
              initialAmount={period ? Math.min(period.balance, outstanding) : outstanding}
              amountDescription={
                period
                  ? `This period balance: ${formatLkr(period.balance)}.`
                  : `Tenant outstanding balance: ${formatLkr(outstanding)}.`
              }
              isSaving={paymentMutation.isPending}
              onCancel={() => onOpenChange(false)}
              onSubmit={(input) => paymentMutation.mutate(input)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={receipt !== null}
        onOpenChange={(isOpen) => !isOpen && setReceipt(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Payment receipt</DialogTitle>
            <DialogDescription>
              {receipt
                ? `${receipt.tenant_name} · ${formatDate(receipt.paid_on)} · ${receipt.payment_method === "bank" ? "Bank transfer" : "Cash"}`
                : "Payment allocation details"}
            </DialogDescription>
          </DialogHeader>
          {receipt && (
            <div className="space-y-4">
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-600">Amount received</p>
                <p className="mt-1 text-xl font-semibold text-slate-950">
                  {formatLkr(receipt.amount)}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Applied to rent periods
                </h3>
                {receipt.allocations.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-600">
                    No rent period allocations were returned for this payment.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-slate-200">
                    {receipt.allocations.map((allocation) => (
                      <li
                        key={allocation.rent_entry_id}
                        className="flex items-center justify-between gap-4 py-2 text-sm"
                      >
                        <span className="text-slate-600">
                          {formatDate(allocation.period_start)} –{" "}
                          {formatDate(allocation.period_end)}
                        </span>
                        <span className="font-medium text-slate-900">
                          {formatLkr(allocation.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {receipt.notes && (
                <p className="text-sm text-slate-600">
                  Notes: {receipt.notes}
                </p>
              )}
              <DialogFooter>
                <Button variant="outline" onClick={() => setReceipt(null)}>
                  Close receipt
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
