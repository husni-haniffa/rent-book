import { NextResponse } from "next/server";

type DatabaseError = {
  code: string;
  message: string;
};

export function rentDatabaseError(error: DatabaseError) {
  console.error("Rent database request failed", {
    code: error.code,
    message: error.message,
  });

  if (error.code === "42501") {
    return NextResponse.json(
      {
        error: {
          code: "DATABASE_ACCESS_DENIED",
          message:
            "Supabase denied access. Check the Clerk integration and rent-data row-level security policies.",
        },
      },
      { status: 403 },
    );
  }

  if (
    error.code === "PGRST202" ||
    error.code === "PGRST205" ||
    error.code === "42P01"
  ) {
    return NextResponse.json(
      {
        error: {
          code: "RENT_SCHEMA_UNAVAILABLE",
          message:
            "Rent tracking is not available yet. Apply the rent entries migration and refresh the Supabase API schema.",
        },
      },
      { status: 503 },
    );
  }

  if (/exceeds the outstanding balance/i.test(error.message)) {
    return NextResponse.json(
      {
        error: {
          code: "PAYMENT_EXCEEDS_BALANCE",
          message:
            "This payment is greater than the outstanding rent. Reduce the amount and try again.",
        },
      },
      { status: 409 },
    );
  }

  if (/not authenticated/i.test(error.message)) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in to manage rent." } },
      { status: 401 },
    );
  }

  if (/tenant not found/i.test(error.message)) {
    return NextResponse.json(
      { error: { code: "TENANT_NOT_FOUND", message: "That tenant could not be found." } },
      { status: 404 },
    );
  }

  if (/amount must be greater|payment method must be/i.test(error.message)) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_PAYMENT",
          message: "Check the payment amount and method, then try again.",
        },
      },
      { status: 400 },
    );
  }

  return NextResponse.json(
    {
      error: {
        code: "RENT_DATABASE_REQUEST_FAILED",
        message: "We couldn't complete the rent request. Please try again.",
      },
    },
    { status: 500 },
  );
}

export function unexpectedRentError(error: unknown) {
  console.error("Unexpected rent API error", error);

  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Something went wrong. Please try again.",
      },
    },
    { status: 500 },
  );
}
