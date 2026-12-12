"use client";

import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RecordPaymentDialog } from "@/components/dashboard/record-payment-dialog";
import type { DashboardOverview, RentApiError } from "@/lib/rent/types";

async function getDashboardOverview() {
  const response = await fetch("/api/dashboard/overview");
  const result = (await response.json()) as RentApiError & {
    data?: DashboardOverview;
  };

  if (!response.ok || !result.data) {
    throw new Error(
      result.error?.message ??
        "We couldn't load your dashboard. Please try again.",
    );
  }

  return result.data;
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

function paymentMethodLabel(method: "cash" | "bank") {
  return method === "bank" ? "Bank transfer" : "Cash";
}

export function DashboardOverviewPage() {
  const overviewQuery = useQuery({
    queryKey: ["dashboard-overview"],
    queryFn: getDashboardOverview,
    staleTime: 30_000,
    retry: 1,
  });
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const lastErrorToastAt = useRef(0);
  const overview = overviewQuery.data;
  const selectedTenant = overview?.owingTenants.find(
    (tenant) => tenant.id === selectedTenantId,
  );

  useEffect(() => {
    if (
      overviewQuery.isError &&
      overviewQuery.errorUpdatedAt !== lastErrorToastAt.current
    ) {
      lastErrorToastAt.current = overviewQuery.errorUpdatedAt;
      toast.error(overviewQuery.error.message);
    }
  }, [
    overviewQuery.isError,
    overviewQuery.error,
    overviewQuery.errorUpdatedAt,
  ]);

  const cards = [
    {
      title: "Collected this month",
      value: overview ? formatLkr(overview.collectedThisMonth) : "—",
      detail: overview
        ? `of ${formatLkr(overview.expectedThisMonth)} expected`
        : "Payments received this month",
    },
    {
      title: "Total outstanding",
      value: overview ? formatLkr(overview.totalOutstanding) : "—",
      detail: overview
        ? `from ${overview.owingTenantCount} ${overview.owingTenantCount === 1 ? "tenant" : "tenants"}`
        : "Unpaid rent balances",
    },
    {
      title: "Occupancy",
      value: overview
        ? `${overview.occupiedProperties} of ${overview.activeProperties}`
        : "—",
      detail: "active properties occupied",
    },
    {
      title: "Ending soon",
      value: overview ? overview.endingSoonCount.toLocaleString() : "—",
      detail: "tenancies ending in the next 30 days",
    },
  ];

  return (
    <section className="space-y-8" aria-labelledby="dashboard-heading">
      <header>
        <p className="text-sm font-semibold tracking-wide text-emerald-700">
          RentBook workspace
        </p>
        <h1
          id="dashboard-heading"
          className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl"
        >
          Dashboard
        </h1>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.title} className="border-slate-200 shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                {card.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p
                className="text-2xl font-semibold tracking-tight text-slate-950"
                aria-live="polite"
              >
                {overviewQuery.isPending ? "Loading…" : card.value}
              </p>
              <p className="mt-1 text-sm text-slate-600">{card.detail}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {overviewQuery.isError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <p>Dashboard data could not be loaded.</p>
          <Button
            variant="outline"
            className="mt-3 border-rose-300 bg-white"
            onClick={() => void overviewQuery.refetch()}
          >
            Try again
          </Button>
        </div>
      )}

      <section
        aria-labelledby="who-owes-heading"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 id="who-owes-heading" className="font-semibold text-slate-950">
              Who owes me
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Tenants with an outstanding rent balance.
            </p>
          </div>
          {(overview?.owingTenantCount ?? 0) > 5 && (
            <Link
              href="/dashboard/tenants"
              className="shrink-0 text-sm font-medium text-emerald-800 underline-offset-4 hover:underline"
            >
              View all
            </Link>
          )}
        </div>
        {overviewQuery.isPending ? (
          <p className="p-6 text-sm text-slate-600" role="status">
            Loading tenants...
          </p>
        ) : !overview ? (
          <p className="p-6 text-sm text-slate-600">
            Tenant balances are unavailable.
          </p>
        ) : !overview.owingTenants.length ? (
          <p className="p-6 text-sm text-slate-600">
            No tenants currently owe rent.
          </p>
        ) : (
          <>
            <div className="divide-y divide-slate-100 md:hidden">
              {overview.owingTenants.map((tenant) => (
                <article key={tenant.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words font-semibold text-slate-950">
                        {tenant.name}
                      </h3>
                      <p className="mt-1 break-words text-sm text-slate-600">
                        {tenant.propertyName}
                      </p>
                    </div>
                    <p className="shrink-0 text-right font-semibold text-slate-950">
                      {formatLkr(tenant.outstanding)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-3 text-sm text-slate-600">
                    <span>Months behind</span>
                    <span className="font-medium text-slate-900">
                      {tenant.monthsBehind}
                    </span>
                  </div>
                  <Button
                    className="w-full bg-emerald-700 text-white hover:bg-emerald-800"
                    onClick={() => setSelectedTenantId(tenant.id)}
                  >
                    Record payment
                  </Button>
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-5">Tenant</TableHead>
                  <TableHead className="px-5">Property</TableHead>
                  <TableHead className="px-5">Months behind</TableHead>
                  <TableHead className="px-5">Amount owed</TableHead>
                  <TableHead className="px-5 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overview.owingTenants.map((tenant) => (
                  <TableRow key={tenant.id}>
                    <TableCell className="px-5 font-medium text-slate-900">
                      {tenant.name}
                    </TableCell>
                    <TableCell className="px-5 text-slate-600">
                      {tenant.propertyName}
                    </TableCell>
                    <TableCell className="px-5 text-slate-600">
                      {tenant.monthsBehind}
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-5 font-medium text-slate-900">
                      {formatLkr(tenant.outstanding)}
                    </TableCell>
                    <TableCell className="px-5 text-right">
                      <Button
                        size="sm"
                        className="bg-emerald-700 text-white hover:bg-emerald-800"
                        onClick={() => setSelectedTenantId(tenant.id)}
                      >
                        Record payment
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          </>
        )}
      </section>

      <section
        aria-labelledby="properties-glance-heading"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white"
      >
        <div className="border-b border-slate-200 px-5 py-4">
          <h2
            id="properties-glance-heading"
            className="font-semibold text-slate-950"
          >
            Properties at a glance
          </h2>
        </div>
        {overviewQuery.isPending ? (
          <p className="p-6 text-sm text-slate-600" role="status">
            Loading properties...
          </p>
        ) : !overview ? (
          <p className="p-6 text-sm text-slate-600">
            Property information is unavailable.
          </p>
        ) : !overview.properties.length ? (
          <p className="p-6 text-sm text-slate-600">
            No active properties yet.
          </p>
        ) : (
          <>
            <div className="divide-y divide-slate-100 md:hidden">
              {overview.properties.map((property) => {
                const occupied = property.tenantName !== null;

                return (
                  <article key={property.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="min-w-0 break-words font-semibold text-slate-950">
                        {property.name}
                      </h3>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                          occupied
                            ? "bg-emerald-50 text-emerald-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {occupied ? "Occupied" : "Vacant"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Current tenant
                        </p>
                        <p className="mt-1 break-words text-slate-900">
                          {property.tenantName ?? "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Rent
                        </p>
                        <p className="mt-1 text-slate-900">
                          {property.rentAmount === null ||
                          property.rentPeriod === null
                            ? "—"
                            : `${formatLkr(property.rentAmount)} ${property.rentPeriod}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-sm">
                      <span className="text-slate-600">Payment state</span>
                      <span className="text-right font-medium text-slate-900">
                        {property.outstanding === null
                          ? "—"
                          : property.outstanding > 0
                            ? `Owes ${formatLkr(property.outstanding)}`
                            : "Paid up"}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="hidden overflow-x-auto md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-5">Property</TableHead>
                  <TableHead className="px-5">Status</TableHead>
                  <TableHead className="px-5">Current tenant</TableHead>
                  <TableHead className="px-5">Rent</TableHead>
                  <TableHead className="px-5">Payment state</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overview.properties.map((property) => {
                  const occupied = property.tenantName !== null;

                  return (
                    <TableRow key={property.id}>
                      <TableCell className="px-5 font-medium text-slate-900">
                        {property.name}
                      </TableCell>
                      <TableCell className="px-5 text-slate-700">
                        {occupied ? "Occupied" : "Vacant"}
                      </TableCell>
                      <TableCell className="px-5 text-slate-600">
                        {property.tenantName ?? "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-5 text-slate-600">
                        {property.rentAmount === null ||
                        property.rentPeriod === null
                          ? "—"
                          : `${formatLkr(property.rentAmount)} ${property.rentPeriod}`}
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-5 text-slate-600">
                        {property.outstanding === null
                          ? "—"
                          : property.outstanding > 0
                            ? `Owes ${formatLkr(property.outstanding)}`
                            : "Paid up"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            </div>
          </>
        )}
      </section>

      <section
        aria-labelledby="recent-payments-heading"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white"
      >
        <div className="border-b border-slate-200 px-5 py-4">
          <h2
            id="recent-payments-heading"
            className="font-semibold text-slate-950"
          >
            Recent payments
          </h2>
        </div>
        {overviewQuery.isPending ? (
          <p className="p-6 text-sm text-slate-600" role="status">
            Loading payments...
          </p>
        ) : !overview ? (
          <p className="p-6 text-sm text-slate-600">
            Recent payments are unavailable.
          </p>
        ) : !overview.recentPayments.length ? (
          <p className="p-6 text-sm text-slate-600">
            No payments have been recorded yet.
          </p>
        ) : (
          <>
            <div className="divide-y divide-slate-100 md:hidden">
              {overview.recentPayments.map((payment) => (
                <article key={payment.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <h3 className="break-words font-medium text-slate-900">
                      {payment.tenantName}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      {formatDate(payment.paidOn)} ·{" "}
                      {paymentMethodLabel(payment.paymentMethod)}
                    </p>
                  </div>
                  <p className="shrink-0 font-semibold text-slate-950">
                    {formatLkr(payment.amount)}
                  </p>
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-5">Tenant</TableHead>
                  <TableHead className="px-5">Amount</TableHead>
                  <TableHead className="px-5">Date</TableHead>
                  <TableHead className="px-5">Method</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overview.recentPayments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="px-5 font-medium text-slate-900">
                      {payment.tenantName}
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-5 text-slate-700">
                      {formatLkr(payment.amount)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-5 text-slate-600">
                      {formatDate(payment.paidOn)}
                    </TableCell>
                    <TableCell className="px-5 text-slate-600">
                      {paymentMethodLabel(payment.paymentMethod)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          </>
        )}
      </section>

      <RecordPaymentDialog
        open={selectedTenant !== undefined}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedTenantId(null);
          }
        }}
        tenantId={selectedTenant?.id ?? ""}
        tenantName={selectedTenant?.name ?? ""}
        outstanding={selectedTenant?.outstanding ?? 0}
      />
    </section>
  );
}
