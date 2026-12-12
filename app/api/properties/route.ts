import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { propertyDatabaseError, unexpectedPropertyError } from "@/lib/properties/api-errors";
import { parsePropertyInput } from "@/lib/properties/validation";
import { createClerkSupabaseServerClient } from "@/lib/supabase/server";

const PAGE_SIZE = 5;

export async function GET(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in to view properties." } },
      { status: 401 },
    );
  }

  const url = new URL(request.url);
  const requestedPage = Number(url.searchParams.get("page") ?? 1);
  const page =
    Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  try {
    const supabase = createClerkSupabaseServerClient();
    const { data, error, count } = await supabase
      .from("properties")
      .select("*", { count: "exact" })
      .is("archived_at", null)
      .order("created_at", { ascending: false })
      .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

    if (error) {
      return propertyDatabaseError(error);
    }

    const propertyIds = data.map((property) => property.id);
    const { data: activeTenants, error: tenantsError } = propertyIds.length
      ? await supabase
          .from("tenants")
          .select("id,property_id,name,rent_amount,rent_period")
          .eq("user_id", userId)
          .in("property_id", propertyIds)
          .is("ended_on", null)
      : { data: [], error: null };

    if (tenantsError) {
      return propertyDatabaseError(tenantsError);
    }

    const activeTenantsByProperty = new Map(
      (activeTenants ?? []).map((tenant) => [tenant.property_id, tenant]),
    );

    return NextResponse.json({
      data: {
        properties: data.map((property) => {
          const tenant = activeTenantsByProperty.get(property.id);

          return {
            ...property,
            activeTenant: tenant
              ? {
                  id: tenant.id,
                  name: tenant.name,
                  rent_amount: Number(tenant.rent_amount),
                  rent_period: tenant.rent_period,
                }
              : null,
          };
        }),
        page,
        pageSize: PAGE_SIZE,
        total: count ?? 0,
      },
    });
  } catch (error) {
    return unexpectedPropertyError(error);
  }
}

export async function POST(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in to add properties." } },
      { status: 401 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "The property details are invalid." } },
      { status: 400 },
    );
  }

  const parsed = parsePropertyInput(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_PROPERTY", message: parsed.message } },
      { status: 400 },
    );
  }

  try {
    const supabase = createClerkSupabaseServerClient();
    const { data, error } = await supabase
      .from("properties")
      .insert(parsed.data)
      .select("*")
      .single();

    if (error) {
      return propertyDatabaseError(error);
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    return unexpectedPropertyError(error);
  }
}
