import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { rentDatabaseError, unexpectedRentError } from "@/lib/rent/api-errors";
import type { DashboardOverview } from "@/lib/rent/types";
import { createClerkSupabaseServerClient } from "@/lib/supabase/server";

const PAGE_SIZE = 500;
const APP_TIME_ZONE = "Asia/Colombo";

function localDate(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const getPart = (type: "year" | "month" | "day") =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${getPart("year")}-${getPart("month")}-${getPart("day")}`;
}

function addDays(date: string, count: number) {
  const result = new Date(`${date}T00:00:00.000Z`);
  result.setUTCDate(result.getUTCDate() + count);
  return result.toISOString().slice(0, 10);
}

function cents(value: number | string) {
  return Math.round(Number(value) * 100);
}

async function readAllBalances(
  supabase: ReturnType<typeof createClerkSupabaseServerClient>,
  userId: string,
) {
  const rows: Array<{
    tenant_id: string;
    balance: number;
    due_date: string;
  }> = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("rent_entry_balances")
      .select("tenant_id,balance,due_date")
      .eq("user_id", userId)
      .order("id", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) {
      return { rows: null, error };
    }

    rows.push(...data);
    if (data.length < PAGE_SIZE) {
      return { rows, error: null };
    }
  }
}

async function readMonthPayments(
  supabase: ReturnType<typeof createClerkSupabaseServerClient>,
  userId: string,
  monthStart: string,
  monthEnd: string,
) {
  const rows: Array<{ amount: number }> = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("payments")
      .select("amount")
      .eq("user_id", userId)
      .gte("paid_on", monthStart)
      .lt("paid_on", monthEnd)
      .order("id", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) {
      return { rows: null, error };
    }

    rows.push(...data);
    if (data.length < PAGE_SIZE) {
      return { rows, error: null };
    }
  }
}

async function readMonthEntries(
  supabase: ReturnType<typeof createClerkSupabaseServerClient>,
  userId: string,
  monthStart: string,
  monthEnd: string,
) {
  const rows: Array<{ amount: number }> = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("rent_entries")
      .select("amount")
      .eq("user_id", userId)
      .gte("period_start", monthStart)
      .lt("period_start", monthEnd)
      .order("id", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) {
      return { rows: null, error };
    }

    rows.push(...data);
    if (data.length < PAGE_SIZE) {
      return { rows, error: null };
    }
  }
}

async function readAllTenants(
  supabase: ReturnType<typeof createClerkSupabaseServerClient>,
  userId: string,
) {
  const rows: Array<{
    id: string;
    name: string;
    property_id: string;
    rent_amount: number;
    rent_period: "monthly" | "daily";
    lease_end_date: string | null;
    ended_on: string | null;
  }> = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("tenants")
      .select("id,name,property_id,rent_amount,rent_period,lease_end_date,ended_on")
      .eq("user_id", userId)
      .order("id", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) {
      return { rows: null, error };
    }

    rows.push(...data);
    if (data.length < PAGE_SIZE) {
      return { rows, error: null };
    }
  }
}

async function readAllProperties(
  supabase: ReturnType<typeof createClerkSupabaseServerClient>,
  userId: string,
) {
  const rows: Array<{ id: string; name: string; archived_at: string | null }> =
    [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("properties")
      .select("id,name,archived_at")
      .eq("user_id", userId)
      .order("id", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) {
      return { rows: null, error };
    }

    rows.push(...data);
    if (data.length < PAGE_SIZE) {
      return { rows, error: null };
    }
  }
}

export async function GET() {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in to view your dashboard." } },
      { status: 401 },
    );
  }

  try {
    const supabase = createClerkSupabaseServerClient();
    const { error: generateError } = await supabase.rpc("generate_rent_entries");

    if (generateError) {
      return rentDatabaseError(generateError);
    }

    const today = localDate(new Date());
    const [year, month] = today.split("-");
    const monthStart = `${year}-${month}-01`;
    const nextMonthStart = month === "12"
      ? `${Number(year) + 1}-01-01`
      : `${year}-${String(Number(month) + 1).padStart(2, "0")}-01`;
    const leaseWindowEnd = addDays(today, 30);

    const [
      balanceResult,
      monthPaymentsResult,
      monthEntriesResult,
      tenantsResult,
      propertiesResult,
      recentPaymentsResult,
    ] = await Promise.all([
      readAllBalances(supabase, userId),
      readMonthPayments(supabase, userId, monthStart, nextMonthStart),
      readMonthEntries(supabase, userId, monthStart, nextMonthStart),
      readAllTenants(supabase, userId),
      readAllProperties(supabase, userId),
      supabase
        .from("payments")
        .select("id,tenant_id,amount,paid_on,payment_method")
        .eq("user_id", userId)
        .order("paid_on", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    if (balanceResult.error) {
      return rentDatabaseError(balanceResult.error);
    }
    if (monthPaymentsResult.error) {
      return rentDatabaseError(monthPaymentsResult.error);
    }
    if (monthEntriesResult.error) {
      return rentDatabaseError(monthEntriesResult.error);
    }
    if (tenantsResult.error) {
      return rentDatabaseError(tenantsResult.error);
    }
    if (propertiesResult.error) {
      return rentDatabaseError(propertiesResult.error);
    }
    if (recentPaymentsResult.error) {
      return rentDatabaseError(recentPaymentsResult.error);
    }

    const tenants = tenantsResult.rows;
    const allProperties = propertiesResult.rows;
    const properties = allProperties.filter(
      (property) => property.archived_at === null,
    ).sort((left, right) => left.name.localeCompare(right.name));
    const tenantsById = new Map(tenants.map((tenant) => [tenant.id, tenant]));
    const propertiesById = new Map(
      allProperties.map((property) => [property.id, property]),
    );
    const balancesByTenant = new Map<
      string,
      { amountCents: number; overdueCount: number }
    >();
    let totalOutstandingCents = 0;

    for (const entry of balanceResult.rows) {
      const balanceCents = Math.max(0, cents(entry.balance));
      if (balanceCents === 0) {
        continue;
      }

      totalOutstandingCents += balanceCents;
      const current = balancesByTenant.get(entry.tenant_id) ?? {
        amountCents: 0,
        overdueCount: 0,
      };
      current.amountCents += balanceCents;
      if (entry.due_date < today) {
        current.overdueCount += 1;
      }
      balancesByTenant.set(entry.tenant_id, current);
    }

    const owingTenants = [...balancesByTenant.entries()]
      .flatMap(([tenantId, balance]) => {
        const tenant = tenantsById.get(tenantId);
        if (!tenant) {
          return [];
        }

        const property = propertiesById.get(tenant.property_id);

        return [
          {
            id: tenant.id,
            name: tenant.name,
            propertyName: property?.name ?? "Property unavailable",
            outstanding: balance.amountCents / 100,
            monthsBehind: balance.overdueCount,
          },
        ];
      })
      .sort(
        (left, right) =>
          right.outstanding - left.outstanding ||
          left.name.localeCompare(right.name),
      );

    const activeTenantsByProperty = new Map(
      tenants
        .filter((tenant) => tenant.ended_on === null)
        .map((tenant) => [tenant.property_id, tenant]),
    );
    const glanceProperties = properties.map((property) => {
      const tenant = activeTenantsByProperty.get(property.id);
      const balance = tenant ? balancesByTenant.get(tenant.id) : undefined;

      return {
        id: property.id,
        name: property.name,
        tenantName: tenant?.name ?? null,
        rentAmount: tenant ? Number(tenant.rent_amount) : null,
        rentPeriod: tenant?.rent_period ?? null,
        outstanding: tenant
          ? (balance?.amountCents ?? 0) / 100
          : null,
      };
    });

    const recentPayments = recentPaymentsResult.data.map((payment) => ({
      id: payment.id,
      tenantName: tenantsById.get(payment.tenant_id)?.name ?? "Tenant",
      amount: Number(payment.amount),
      paidOn: payment.paid_on,
      paymentMethod: payment.payment_method,
    }));

    const overview: DashboardOverview = {
      collectedThisMonth: monthPaymentsResult.rows.reduce(
        (total, payment) => total + cents(payment.amount),
        0,
      ) / 100,
      expectedThisMonth: monthEntriesResult.rows.reduce(
        (total, entry) => total + cents(entry.amount),
        0,
      ) / 100,
      totalOutstanding: totalOutstandingCents / 100,
      owingTenantCount: owingTenants.length,
      occupiedProperties: glanceProperties.filter(
        (property) => property.tenantName !== null,
      ).length,
      activeProperties: properties.length,
      endingSoonCount: tenants.filter(
        (tenant) =>
          tenant.ended_on === null &&
          tenant.lease_end_date !== null &&
          tenant.lease_end_date >= today &&
          tenant.lease_end_date <= leaseWindowEnd,
      ).length,
      owingTenants: owingTenants.slice(0, 5),
      properties: glanceProperties,
      recentPayments,
    };

    return NextResponse.json({ data: overview });
  } catch (error) {
    return unexpectedRentError(error);
  }
}
