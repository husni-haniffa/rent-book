import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
  rentDatabaseError,
  unexpectedRentError,
} from "@/lib/rent/api-errors";
import { recordPaymentSchema } from "@/lib/rent/validation";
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
      { error: { code: "UNAUTHORIZED", message: "Sign in to record payments." } },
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

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "The payment details are invalid." } },
      { status: 400 },
    );
  }

  const parsed = recordPaymentSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_PAYMENT",
          message:
            parsed.error.issues[0]?.message ??
            "Check the payment details and try again.",
        },
      },
      { status: 400 },
    );
  }

  if (parsed.data.paidOn > new Date().toISOString().slice(0, 10)) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_PAYMENT_DATE",
          message: "Payment date cannot be in the future.",
        },
      },
      { status: 400 },
    );
  }

  try {
    const supabase = createClerkSupabaseServerClient();
    const { data, error } = await supabase.rpc("record_payment", {
      p_tenant_id: tenantId,
      p_amount: Number(parsed.data.amount),
      p_paid_on: parsed.data.paidOn,
      p_payment_method: parsed.data.paymentMethod,
      p_notes: parsed.data.notes || null,
    });

    if (error) {
      return rentDatabaseError(error);
    }

    return NextResponse.json({ data: { paymentId: data } }, { status: 201 });
  } catch (error) {
    return unexpectedRentError(error);
  }
}
