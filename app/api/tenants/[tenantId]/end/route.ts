import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
  tenantDatabaseError,
  unexpectedTenantError,
} from "@/lib/tenants/api-errors";
import { tenantEndSchema } from "@/lib/tenants/validation";
import { createClerkSupabaseServerClient } from "@/lib/supabase/server";

type RouteContext = {
  params: Promise<{ tenantId: string }>;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request, context: RouteContext) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      {
        error: {
          code: "UNAUTHORIZED",
          message: "Sign in to end a tenancy.",
        },
      },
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
      { error: { code: "INVALID_JSON", message: "Choose a move-out date." } },
      { status: 400 },
    );
  }

  const parsed = tenantEndSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_END_DATE",
          message: parsed.error.issues[0]?.message ?? "Choose a valid date.",
        },
      },
      { status: 400 },
    );
  }

  try {
    const supabase = createClerkSupabaseServerClient();
    const { data: activeTenant, error: tenantError } = await supabase
      .from("tenants")
      .select("id, start_date")
      .eq("id", tenantId)
      .is("ended_on", null)
      .maybeSingle();

    if (tenantError) {
      return tenantDatabaseError(tenantError);
    }

    if (!activeTenant) {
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

    if (parsed.data.endedOn < activeTenant.start_date) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_END_DATE",
            message: "The move-out date cannot be before the move-in date.",
          },
        },
        { status: 400 },
      );
    }

    const today = new Date().toISOString().slice(0, 10);
    if (parsed.data.endedOn > today) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_END_DATE",
            message: "The actual move-out date cannot be in the future.",
          },
        },
        { status: 400 },
      );
    }

    const { data, error } = await supabase
      .from("tenants")
      .update({ ended_on: parsed.data.endedOn })
      .eq("id", tenantId)
      .is("ended_on", null)
      .select("id, ended_on")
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

    return NextResponse.json({ data });
  } catch (error) {
    return unexpectedTenantError(error);
  }
}
