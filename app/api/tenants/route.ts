import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
  tenantDatabaseError,
  unexpectedTenantError,
} from "@/lib/tenants/api-errors";
import type { Tenant } from "@/lib/tenants/types";
import { tenantCreateSchema } from "@/lib/tenants/validation";
import { createClerkSupabaseServerClient } from "@/lib/supabase/server";

const PAGE_SIZE = 10;

export async function GET(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in to view tenants." } },
      { status: 401 },
    );
  }

  const url = new URL(request.url);
  const requestedPage = Number(url.searchParams.get("page") ?? 1);
  const page =
    Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const status = url.searchParams.get("status") ?? "active";

  if (!["active", "ended", "all"].includes(status)) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_STATUS",
          message: "Choose active, ended, or all tenancies.",
        },
      },
      { status: 400 },
    );
  }

  try {
    const supabase = createClerkSupabaseServerClient();
    let query = supabase
      .from("tenants")
      .select("*", { count: "exact" })
      .order("start_date", { ascending: false });

    if (status === "active") {
      query = query.is("ended_on", null);
    } else if (status === "ended") {
      query = query.not("ended_on", "is", null);
    }

    const { data, error, count } = await query.range(
      (page - 1) * PAGE_SIZE,
      page * PAGE_SIZE - 1,
    );

    if (error) {
      return tenantDatabaseError(error);
    }

    const propertyIds = [...new Set(data.map((tenant) => tenant.property_id))];
    let propertiesById = new Map<
      string,
      { name: string; address: string }
    >();

    if (propertyIds.length > 0) {
      const { data: properties, error: propertyError } = await supabase
        .from("properties")
        .select("id, name, address")
        .in("id", propertyIds);

      if (propertyError) {
        return tenantDatabaseError(propertyError);
      }

      propertiesById = new Map(
        properties.map((property) => [
          property.id,
          { name: property.name, address: property.address },
        ]),
      );
    }

    const tenants: Tenant[] = data.map((tenant) => ({
      ...tenant,
      rent_amount: Number(tenant.rent_amount),
      security_deposit:
        tenant.security_deposit === null
          ? null
          : Number(tenant.security_deposit),
      property: propertiesById.get(tenant.property_id) ?? null,
    }));

    return NextResponse.json({
      data: {
        tenants,
        page,
        pageSize: PAGE_SIZE,
        total: count ?? 0,
      },
    });
  } catch (error) {
    return unexpectedTenantError(error);
  }
}

export async function POST(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in to add tenants." } },
      { status: 401 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_JSON",
          message: "The tenant details are invalid.",
        },
      },
      { status: 400 },
    );
  }

  const parsed = tenantCreateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_TENANT",
          message:
            parsed.error.issues[0]?.message ??
            "Check the tenant details and try again.",
        },
      },
      { status: 400 },
    );
  }

  try {
    const supabase = createClerkSupabaseServerClient();
    const { data: property, error: propertyError } = await supabase
      .from("properties")
      .select("id")
      .eq("id", parsed.data.propertyId)
      .is("archived_at", null)
      .maybeSingle();

    if (propertyError) {
      return tenantDatabaseError(propertyError);
    }

    if (!property) {
      return NextResponse.json(
        {
          error: {
            code: "PROPERTY_NOT_AVAILABLE",
            message: "Choose an active property that belongs to your account.",
          },
        },
        { status: 400 },
      );
    }

    const { data, error } = await supabase
      .from("tenants")
      .insert({
        property_id: parsed.data.propertyId,
        name: parsed.data.name,
        phone: parsed.data.phone,
        rent_amount: parsed.data.rentAmount,
        rent_period: parsed.data.rentPeriod,
        security_deposit: parsed.data.securityDeposit,
        start_date: parsed.data.startDate,
        lease_end_date: parsed.data.lease_end_date ?? null,
        notes: parsed.data.notes || null,
      })
      .select("*")
      .single();

    if (error) {
      return tenantDatabaseError(error);
    }

    const tenant: Tenant = {
      ...data,
      rent_amount: Number(data.rent_amount),
      security_deposit:
        data.security_deposit === null ? null : Number(data.security_deposit),
      property: null,
    };

    return NextResponse.json({ data: tenant }, { status: 201 });
  } catch (error) {
    return unexpectedTenantError(error);
  }
}
