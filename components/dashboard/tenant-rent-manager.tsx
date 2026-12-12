"use client";

import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
  const lastErrorToastAt = useRef(0);

  const entriesQuery = useQuery({
    queryKey: ["tenant-rent-entries", tenantId, page],
    queryFn: () =>
      request<TenantRentEntriesResponse>(
        `/api/tenants/${encodeURIComponent(tenantId)}/rent-entries?page=${page}`,
      ),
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

  const data = entriesQuery.data;
  const totalPages = Math.max(
    1,
    Math.ceil((data?.total ?? 0) / (data?.pageSize ?? 20)),
  );

  return (
    <section aria-labelledby="tenant-rent-heading">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold tracking-wide text-emerald-700">
            Rent history
          </p>
          <h1
            id="tenant-rent-heading"
            className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl"
          >
            {data?.tenant.name ?? "Tenant rent"}
          </h1>
          <p className="mt-2 text-slate-600">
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
            onClick={() => setIsPaymentOpen(true)}
            className="bg-emerald-700 text-white hover:bg-emerald-800"
          >
            Record payment
          </Button>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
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
          <div className="p-10 text-center">
            <h2 className="text-lg font-semibold">No rent periods yet</h2>
            <p className="mt-2 text-sm text-slate-600">
              Rent periods are generated automatically through today.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="px-5 py-3.5">Rent period</TableHead>
                    <TableHead className="px-5 py-3.5">Due date</TableHead>
                    <TableHead className="px-5 py-3.5">Amount</TableHead>
                    <TableHead className="px-5 py-3.5">Paid</TableHead>
                    <TableHead className="px-5 py-3.5">Balance</TableHead>
                    <TableHead className="px-5 py-3.5">Status</TableHead>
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
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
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
          </>
        )}
      </div>

      <RecordPaymentDialog
        open={isPaymentOpen}
        onOpenChange={setIsPaymentOpen}
        tenantId={tenantId}
        tenantName={data?.tenant.name ?? "Tenant"}
        outstanding={data?.outstanding ?? 0}
      />
    </section>
  );
}
