import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { rentDatabaseError, unexpectedRentError } from "@/lib/rent/api-errors";
import type {
  RentEntryBalance,
  TenantRentEntriesResponse,
} from "@/lib/rent/types";
import { createClerkSupabaseServerClient } from "@/lib/supabase/server";

type RouteContext = {
  params: Promise<{ tenantId: string }>;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PAGE_SIZE = 20;
const READ_PAGE_SIZE = 500;

export async function GET(request: Request, context: RouteContext) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in to view rent history." } },
      { status: 401 },
    );
  }

  const { tenantId } = await context.params;

  if (!UUID_PATTERN.test(tenantId)) {
    return NextResponse.json(
      { error: { code: "INVALID_TENANT_ID", message: "That tenant could not be found." } },
      { status: 400 },
    );
  }

  const url = new URL(request.url);
  const requestedPage = Number(url.searchParams.get("page") ?? "1");
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0
    ? requestedPage
    : 1;

  try {
    const supabase = createClerkSupabaseServerClient();
    const { data: tenant, error: tenantError } = await supabase
      .from("tenants")
      .select("id,name,property_id,rent_amount,rent_period")
      .eq("id", tenantId)
      .eq("user_id", userId)
      .maybeSingle();

    if (tenantError) {
      return rentDatabaseError(tenantError);
    }

    if (!tenant) {
      return NextResponse.json(
        { error: { code: "TENANT_NOT_FOUND", message: "That tenant could not be found." } },
        { status: 404 },
      );
    }

    const { error: generateError } = await supabase.rpc("generate_rent_entries");

    if (generateError) {
      return rentDatabaseError(generateError);
    }

    const allEntries: RentEntryBalance[] = [];

    for (let offset = 0; ; offset += READ_PAGE_SIZE) {
      const { data, error } = await supabase
        .from("rent_entry_balances")
        .select("*")
        .eq("user_id", userId)
        .eq("tenant_id", tenantId)
        .order("period_start", { ascending: false })
        .range(offset, offset + READ_PAGE_SIZE - 1);

      if (error) {
        return rentDatabaseError(error);
      }

      allEntries.push(...data);

      if (data.length < READ_PAGE_SIZE) {
        break;
      }
    }

    const outstanding = allEntries.reduce(
      (total, entry) => total + Math.max(0, Number(entry.balance)),
      0,
    );
    const response: TenantRentEntriesResponse = {
      tenant: {
        ...tenant,
        rent_amount: Number(tenant.rent_amount),
      },
      entries: allEntries.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
      page,
      pageSize: PAGE_SIZE,
      total: allEntries.length,
      outstanding,
    };

    return NextResponse.json({ data: response });
  } catch (error) {
    return unexpectedRentError(error);
  }
}
