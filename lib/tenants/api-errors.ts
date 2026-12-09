import { NextResponse } from "next/server";

type DatabaseError = {
  code: string;
  message: string;
};

export function tenantDatabaseError(error: DatabaseError) {
  console.error("Tenant database request failed", {
    code: error.code,
    message: error.message,
  });

  if (error.code === "23505") {
    return NextResponse.json(
      {
        error: {
          code: "PROPERTY_ALREADY_OCCUPIED",
          message:
            "This property already has an active tenant. End the current tenancy before adding another.",
        },
      },
      { status: 409 },
    );
  }

  if (error.code === "23503") {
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

  if (error.code === "23514" || error.code === "22P02") {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_TENANT_DETAILS",
          message: "Check the tenant details and try again.",
        },
      },
      { status: 400 },
    );
  }

  if (error.code === "42501") {
    return NextResponse.json(
      {
        error: {
          code: "DATABASE_ACCESS_DENIED",
          message:
            "Supabase denied access. Check the Clerk integration and tenant row-level security policies.",
        },
      },
      { status: 403 },
    );
  }

  if (error.code === "PGRST205" || error.code === "42P01") {
    return NextResponse.json(
      {
        error: {
          code: "TENANTS_TABLE_UNAVAILABLE",
          message:
            "The tenants table is unavailable. Apply the tenants migration and check that the table is exposed to the Data API.",
        },
      },
      { status: 503 },
    );
  }

  return NextResponse.json(
    {
      error: {
        code: "TENANT_DATABASE_REQUEST_FAILED",
        message: "We couldn't save the tenant details. Please try again.",
      },
    },
    { status: 500 },
  );
}

export function unexpectedTenantError(error: unknown) {
  console.error("Unexpected tenant API error", error);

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
