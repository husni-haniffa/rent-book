import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
  rentDatabaseError,
  unexpectedRentError,
} from "@/lib/rent/api-errors";
import type { RentPeriodReceipt } from "@/lib/rent/types";
import { createClerkSupabaseServerClient } from "@/lib/supabase/server";

type RouteContext = {
  params: Promise<{ rentEntryId: string }>;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(_request: Request, context: RouteContext) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in to view rent receipts." } },
      { status: 401 },
    );
  }

  const { rentEntryId } = await context.params;

  if (!UUID_PATTERN.test(rentEntryId)) {
    return NextResponse.json(
      { error: { code: "INVALID_RENT_ENTRY_ID", message: "That rent period could not be found." } },
      { status: 400 },
    );
  }

  try {
    const supabase = createClerkSupabaseServerClient();
    const { data: entry, error: entryError } = await supabase
      .from("rent_entry_balances")
      .select("id,period_start,period_end,amount,paid,balance,payment_status,is_overdue")
      .eq("id", rentEntryId)
      .eq("user_id", userId)
      .maybeSingle();

    if (entryError) {
      return rentDatabaseError(entryError);
    }

    if (!entry) {
      return NextResponse.json(
        { error: { code: "RENT_ENTRY_NOT_FOUND", message: "That rent period could not be found." } },
        { status: 404 },
      );
    }

    const { data: allocations, error: allocationsError } = await supabase
      .from("payment_allocations")
      .select("payment_id,amount")
      .eq("rent_entry_id", rentEntryId)
      .eq("user_id", userId);

    if (allocationsError) {
      return rentDatabaseError(allocationsError);
    }

    const paymentIds = (allocations ?? []).map(
      (allocation) => allocation.payment_id,
    );
    const { data: payments, error: paymentsError } = paymentIds.length
      ? await supabase
          .from("payments")
          .select("id,amount,paid_on,payment_method,notes")
          .eq("user_id", userId)
          .in("id", paymentIds)
      : { data: [], error: null };

    if (paymentsError) {
      return rentDatabaseError(paymentsError);
    }

    const paymentsById = new Map((payments ?? []).map((payment) => [payment.id, payment]));
    const receipt: RentPeriodReceipt = {
      rentEntryId: entry.id,
      periodStart: entry.period_start,
      periodEnd: entry.period_end,
      amount: Number(entry.amount),
      paid: Number(entry.paid),
      balance: Number(entry.balance),
      paymentStatus: entry.payment_status,
      isOverdue: entry.is_overdue,
      payments: (allocations ?? []).flatMap((allocation) => {
        const payment = paymentsById.get(allocation.payment_id);
        return payment
          ? [
              {
                paymentId: payment.id,
                amountAllocated: Number(allocation.amount),
                paymentAmount: Number(payment.amount),
                paidOn: payment.paid_on,
                paymentMethod: payment.payment_method,
                notes: payment.notes,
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
