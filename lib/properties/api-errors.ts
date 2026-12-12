import { NextResponse } from "next/server";

type SupabaseError = {
  code: string;
  message: string;
};

export function propertyDatabaseError(error: SupabaseError) {
  console.error("Property database request failed", {
    code: error.code,
    message: error.message,
  });

  if (error.code === "42501") {
    return NextResponse.json(
      {
        error: {
          code: "DATABASE_ACCESS_DENIED",
          message:
            "Supabase denied access. Check that Clerk is enabled as a Supabase auth provider and the properties RLS policies are applied.",
        },
      },
      { status: 403 },
    );
  }

  if (error.code === "PGRST205" || error.code === "42P01") {
    return NextResponse.json(
      {
        error: {
          code: "PROPERTIES_TABLE_UNAVAILABLE",
          message:
            "The properties table is unavailable. Apply the latest Supabase migrations and check that the table is exposed to the Data API.",
        },
      },
      { status: 503 },
    );
  }

  return NextResponse.json(
    {
      error: {
        code: "DATABASE_REQUEST_FAILED",
        message: "We couldn't save your property. Please try again.",
      },
    },
    { status: 500 },
  );
}

export function unexpectedPropertyError(error: unknown) {
  console.error("Unexpected property API error", error);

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
