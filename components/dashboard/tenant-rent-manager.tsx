"use client";

import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { RecordPaymentDialog } from "@/components/dashboard/record-payment-dialog";
import type {
  RentApiError,
  RentEntryBalance,
  RentPeriodReceipt,
  TenantRentEntriesResponse,
} from "@/lib/rent/types";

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

function formatLkr(amount: number) {
  return `LKR ${amount.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value: string) {
  return format(parseISO(value), "dd MMM yyyy");
}

function statusStyle(status: RentEntryBalance["payment_status"]) {
  if (status === "paid") {
    return "bg-emerald-50 text-emerald-800";
  }
  if (status === "partial") {
    return "bg-amber-50 text-amber-800";
  }
  return "bg-slate-100 text-slate-700";
}

export function TenantRentManager({ tenantId }: { tenantId: string }) {
  const [page, setPage] = useState(1);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [paymentPeriod, setPaymentPeriod] = useState<{
    label: string;
    balance: number;
  } | null>(null);
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const lastErrorToastAt = useRef(0);
  const lastReceiptErrorAt = useRef(0);

  const entriesQuery = useQuery({
    queryKey: ["tenant-rent-entries", tenantId, page],
    queryFn: () =>
      request<TenantRentEntriesResponse>(
        `/api/tenants/${encodeURIComponent(tenantId)}/rent-entries?page=${page}`,
      ),
    staleTime: 30_000,
    retry: 1,
  });

  const receiptQuery = useQuery({
    queryKey: ["rent-entry-receipt", selectedEntryId],
    queryFn: () =>
      request<RentPeriodReceipt>(
        `/api/rent-entries/${encodeURIComponent(selectedEntryId ?? "")}/receipt`,
      ),
    enabled: selectedEntryId !== null,
    staleTime: 30_000,
    retry: 1,
  });

  useEffect(() => {
    if (
      entriesQuery.isError &&
      entriesQuery.errorUpdatedAt !== lastErrorToastAt.current
    ) {
      lastErrorToastAt.current = entriesQuery.errorUpdatedAt;
      toast.error(entriesQuery.error.message);
    }
  }, [entriesQuery.isError, entriesQuery.error, entriesQuery.errorUpdatedAt]);

  useEffect(() => {
    if (
      receiptQuery.isError &&
      receiptQuery.errorUpdatedAt !== lastReceiptErrorAt.current
    ) {
      lastReceiptErrorAt.current = receiptQuery.errorUpdatedAt;
      toast.error(receiptQuery.error.message);
    }
  }, [receiptQuery.isError, receiptQuery.error, receiptQuery.errorUpdatedAt]);

  const data = entriesQuery.data;
  const totalPages = Math.max(
    1,
    Math.ceil((data?.total ?? 0) / (data?.pageSize ?? 5)),
  );

  function openTenantPayment() {
    setPaymentPeriod(null);
    setIsPaymentOpen(true);
  }

  function openPeriodPayment(entry: RentEntryBalance) {
    setPaymentPeriod({
      label: `${formatDate(entry.period_start)} – ${formatDate(entry.period_end)}`,
      balance: Number(entry.balance),
    });
    setIsPaymentOpen(true);
  }

  return (
    <section aria-labelledby="tenant-rent-heading">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/dashboard/tenants"
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Tenants
          </Link>
          <p className="text-sm font-semibold tracking-wide text-emerald-700">
            Rent history
          </p>
          <h1
            id="tenant-rent-heading"
            className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl"
          >
            {data?.tenant.name ?? "Tenant rent"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">
            {data
              ? `${data.tenant.rent_period === "monthly" ? "Monthly" : "Daily"} rent · ${formatLkr(data.tenant.rent_amount)} per period`
              : "Review generated rent periods and payments."}
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:items-end">
          {data && (
            <p className="text-sm text-slate-600">
              Outstanding:{" "}
              <span className="font-semibold text-slate-950">
                {formatLkr(data.outstanding)}
              </span>
            </p>
          )}
          <Button
            disabled={!data || data.outstanding <= 0}
            onClick={openTenantPayment}
            className="w-full bg-emerald-700 text-white hover:bg-emerald-800 sm:w-auto"
          >
            Record payment
          </Button>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {entriesQuery.isPending ? (
          <div className="p-8 text-center text-sm text-slate-600" role="status">
            Loading rent history...
          </div>
        ) : entriesQuery.isError ? (
          <div className="flex flex-col items-center gap-3 p-8 text-center">
            <p className="text-sm text-slate-700">
              We couldn&apos;t load this tenant&apos;s rent history.
            </p>
            <Button variant="outline" onClick={() => void entriesQuery.refetch()}>
              Try again
            </Button>
          </div>
        ) : !data || data.entries.length === 0 ? (
          <div className="px-5 py-10 text-center sm:px-8 sm:py-12">
            <h2 className="text-lg font-semibold text-slate-950">
              No rent periods yet
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">
              Rent periods are created automatically from the tenancy start
              date. If the move-in date is in the future, they will appear
              when the tenancy begins.
            </p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 lg:hidden">
              {data.entries.map((entry) => (
                <article
                  key={entry.id}
                  className="px-4 py-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="break-words font-semibold text-slate-950">
                        {formatDate(entry.period_start)} –{" "}
                        {formatDate(entry.period_end)}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">
                        Due {formatDate(entry.due_date)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusStyle(entry.payment_status)}`}
                    >
                      {entry.payment_status}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Amount
                      </p>
                      <p className="mt-1 font-medium text-slate-900">
                        {formatLkr(Number(entry.amount))}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Paid
                      </p>
                      <p className="mt-1 font-medium text-slate-900">
                        {formatLkr(Number(entry.paid))}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Balance
                      </p>
                      <p className="mt-1 font-medium text-slate-900">
                        {formatLkr(Number(entry.balance))}
                      </p>
                    </div>
                    {entry.is_overdue && entry.balance > 0 && (
                      <p className="self-end text-xs font-medium text-rose-700">
                        Overdue
                      </p>
                    )}
                  </div>
                  {(entry.paid > 0 || entry.balance > 0) && (
                    <div className="mt-3 flex gap-2">
                      {entry.paid > 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          className="flex-1"
                          onClick={() => setSelectedEntryId(entry.id)}
                        >
                          View receipt
                        </Button>
                      )}
                      {entry.balance > 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          className="flex-1 border-emerald-200 text-emerald-800 hover:bg-emerald-50"
                          onClick={() => openPeriodPayment(entry)}
                        >
                          Record payment
                        </Button>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto lg:block">
              <Table>
                <TableHeader className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="px-5 py-3.5">Rent period</TableHead>
                    <TableHead className="px-5 py-3.5">Due date</TableHead>
                    <TableHead className="px-5 py-3.5">Amount</TableHead>
                    <TableHead className="px-5 py-3.5">Paid</TableHead>
                    <TableHead className="px-5 py-3.5">Balance</TableHead>
                    <TableHead className="px-5 py-3.5">Status</TableHead>
                    <TableHead className="px-5 py-3.5">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.entries.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="whitespace-nowrap px-5 py-4 font-medium text-slate-900">
                        {formatDate(entry.period_start)}
                        <span className="mx-1 text-slate-400">–</span>
                        {formatDate(entry.period_end)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-5 py-4 text-slate-600">
                        {formatDate(entry.due_date)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-5 py-4 text-slate-700">
                        {formatLkr(Number(entry.amount))}
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-5 py-4 text-slate-700">
                        {formatLkr(Number(entry.paid))}
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-5 py-4 font-medium text-slate-900">
                        {formatLkr(Number(entry.balance))}
                      </TableCell>
                      <TableCell className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusStyle(entry.payment_status)}`}
                          >
                            {entry.payment_status}
                          </span>
                          {entry.is_overdue && entry.balance > 0 && (
                            <span className="text-xs font-medium text-rose-700">
                              Overdue
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          {entry.paid > 0 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedEntryId(entry.id)}
                            >
                              View receipt
                            </Button>
                          )}
                          {entry.balance > 0 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="border-emerald-200 text-emerald-800 hover:bg-emerald-50"
                              onClick={() => openPeriodPayment(entry)}
                            >
                              Record payment
                            </Button>
                          )}
                          {entry.balance <= 0 && entry.paid <= 0 && "—"}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </div>

      {data && data.total > 0 && (
        <div className="mt-3 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600" aria-live="polite">
            Showing {(page - 1) * data.pageSize + 1}–
            {Math.min(page * data.pageSize, data.total)} of {data.total} rent periods
          </p>
          <Pagination className="mx-0 w-auto justify-start sm:justify-end">
            <PaginationContent>
              <PaginationItem>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || entriesQuery.isFetching}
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
                  disabled={page >= totalPages || entriesQuery.isFetching}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </Button>
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}

      <Dialog
        open={selectedEntryId !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedEntryId(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rent period receipt</DialogTitle>
            <DialogDescription>
              {receiptQuery.data
                ? `${formatDate(receiptQuery.data.periodStart)} – ${formatDate(receiptQuery.data.periodEnd)}`
                : "Payment details for this rent period."}
            </DialogDescription>
          </DialogHeader>
          {receiptQuery.isPending ? (
            <p className="text-sm text-slate-600" role="status">
              Loading receipt...
            </p>
          ) : receiptQuery.isError ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-700">
                We couldn&apos;t load the receipt for this period.
              </p>
              <Button
                variant="outline"
                onClick={() => void receiptQuery.refetch()}
              >
                Try again
              </Button>
            </div>
          ) : receiptQuery.data ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-4 text-sm">
                <div className="col-span-2 flex items-center justify-between gap-3">
                  <span className="text-slate-600">Status</span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusStyle(receiptQuery.data.paymentStatus)}`}
                  >
                    {receiptQuery.data.paymentStatus}
                  </span>
                </div>
                {receiptQuery.data.isOverdue &&
                  receiptQuery.data.balance > 0 && (
                    <p className="col-span-2 text-xs font-medium text-rose-700">
                      This rent period is overdue.
                    </p>
                  )}
                <div>
                  <p className="text-slate-600">Rent due</p>
                  <p className="mt-1 font-semibold text-slate-950">
                    {formatLkr(receiptQuery.data.amount)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-600">Paid</p>
                  <p className="mt-1 font-semibold text-slate-950">
                    {formatLkr(receiptQuery.data.paid)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-600">Balance</p>
                  <p className="mt-1 font-semibold text-slate-950">
                    {formatLkr(receiptQuery.data.balance)}
                  </p>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Payments applied
                </h3>
                {receiptQuery.data.payments.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-600">
                    No payments have been applied to this period.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-slate-200">
                    {receiptQuery.data.payments.map((payment) => (
                      <li
                        key={payment.paymentId}
                        className="space-y-1 py-3 text-sm"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-600">
                            {formatDate(payment.paidOn)} ·{" "}
                            {payment.paymentMethod === "bank"
                              ? "Bank transfer"
                              : "Cash"}
                          </span>
                          <span className="font-medium text-slate-900">
                            {formatLkr(payment.amountAllocated)}
                          </span>
                        </div>
                        {payment.notes && (
                          <p className="text-slate-600">{payment.notes}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <RecordPaymentDialog
        open={isPaymentOpen}
        onOpenChange={(open) => {
          setIsPaymentOpen(open);
          if (!open) {
            setPaymentPeriod(null);
          }
        }}
        tenantId={tenantId}
        tenantName={data?.tenant.name ?? "Tenant"}
        outstanding={data?.outstanding ?? 0}
        period={paymentPeriod}
      />
    </section>
  );
}
