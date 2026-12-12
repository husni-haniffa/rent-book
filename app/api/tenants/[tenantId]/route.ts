import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
  tenantDatabaseError,
  unexpectedTenantError,
} from "@/lib/tenants/api-errors";
import { tenantUpdateSchema } from "@/lib/tenants/validation";
import { createClerkSupabaseServerClient } from "@/lib/supabase/server";

type RouteContext = {
  params: Promise<{ tenantId: string }>;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function PATCH(request: Request, context: RouteContext) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in to edit tenants." } },
      { status: 401 },
    );
  }

  const { tenantId } = await context.params;

  if (!UUID_PATTERN.test(tenantId)) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_TENANT_ID",
          message: "That tenancy could not be found.",
        },
      },
      { status: 400 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "The tenant details are invalid." } },
      { status: 400 },
    );
  }

  const parsed = tenantUpdateSchema.safeParse(body);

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
    const { data, error } = await supabase
      .from("tenants")
      .update({
        name: parsed.data.name,
        phone: parsed.data.phone,
        rent_amount: parsed.data.rentAmount,
        rent_period: parsed.data.rentPeriod,
        security_deposit: parsed.data.securityDeposit,
        start_date: parsed.data.startDate,
        lease_end_date: parsed.data.lease_end_date ?? null,
        notes: parsed.data.notes || null,
      })
      .eq("id", tenantId)
      .is("ended_on", null)
      .select("*")
      .maybeSingle();

    if (error) {
      return tenantDatabaseError(error);
    }

    if (!data) {
      return NextResponse.json(
        {
          error: {
            code: "ACTIVE_TENANCY_NOT_FOUND",
            message: "That active tenancy could not be found.",
          },
        },
        { status: 404 },
      );
    }

    return NextResponse.json({
      data: {
        ...data,
        rent_amount: Number(data.rent_amount),
        security_deposit:
          data.security_deposit === null
            ? null
            : Number(data.security_deposit),
        property: null,
      },
    });
  } catch (error) {
    return unexpectedTenantError(error);
  }
}
