import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
  rentDatabaseError,
  unexpectedRentError,
} from "@/lib/rent/api-errors";
import type { PaymentReceipt } from "@/lib/rent/types";
import { createClerkSupabaseServerClient } from "@/lib/supabase/server";

type RouteContext = {
  params: Promise<{ paymentId: string }>;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(_request: Request, context: RouteContext) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in to view the receipt." } },
      { status: 401 },
    );
  }

  const { paymentId } = await context.params;

  if (!UUID_PATTERN.test(paymentId)) {
    return NextResponse.json(
      { error: { code: "INVALID_PAYMENT_ID", message: "That receipt could not be found." } },
      { status: 400 },
    );
  }

  try {
    const supabase = createClerkSupabaseServerClient();
    const { data: payment, error: paymentError } = await supabase
      .from("payments")
      .select("id,tenant_id,amount,paid_on,payment_method,notes,created_at")
      .eq("id", paymentId)
      .eq("user_id", userId)
      .maybeSingle();

    if (paymentError) {
      return rentDatabaseError(paymentError);
    }

    if (!payment) {
      return NextResponse.json(
        { error: { code: "PAYMENT_NOT_FOUND", message: "That receipt could not be found." } },
        { status: 404 },
      );
    }

    const [{ data: tenant, error: tenantError }, { data: allocations, error: allocationError }] =
      await Promise.all([
        supabase
          .from("tenants")
          .select("name")
          .eq("id", payment.tenant_id)
          .eq("user_id", userId)
          .maybeSingle(),
        supabase
          .from("payment_allocations")
          .select("rent_entry_id,amount")
          .eq("payment_id", paymentId)
          .eq("user_id", userId),
      ]);

    if (tenantError) {
      return rentDatabaseError(tenantError);
    }

    if (allocationError) {
      return rentDatabaseError(allocationError);
    }

    const entryIds = (allocations ?? []).map((allocation) => allocation.rent_entry_id);
    const { data: entries, error: entriesError } = entryIds.length
      ? await supabase
          .from("rent_entries")
          .select("id,period_start,period_end")
          .in("id", entryIds)
          .eq("user_id", userId)
      : { data: [], error: null };

    if (entriesError) {
      return rentDatabaseError(entriesError);
    }

    const entriesById = new Map((entries ?? []).map((entry) => [entry.id, entry]));
    const receipt: PaymentReceipt = {
      id: payment.id,
      amount: Number(payment.amount),
      paid_on: payment.paid_on,
      payment_method: payment.payment_method,
      notes: payment.notes,
      created_at: payment.created_at,
      tenant_name: tenant?.name ?? "Tenant",
      allocations: (allocations ?? []).flatMap((allocation) => {
        const entry = entriesById.get(allocation.rent_entry_id);
        return entry
          ? [
              {
                rent_entry_id: entry.id,
                period_start: entry.period_start,
                period_end: entry.period_end,
                amount: Number(allocation.amount),
              },
            ]
          : [];
      }),
    };

    return NextResponse.json({ data: receipt });
  } catch (error) {
    return unexpectedRentError(error);
  }
}
