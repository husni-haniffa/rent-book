import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
  propertyDatabaseError,
  unexpectedPropertyError,
} from "@/lib/properties/api-errors";
import { createClerkSupabaseServerClient } from "@/lib/supabase/server";

type RouteContext = {
  params: Promise<{ propertyId: string }>;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(_request: Request, context: RouteContext) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      {
        error: {
          code: "UNAUTHORIZED",
          message: "Sign in to archive properties.",
        },
      },
      { status: 401 },
    );
  }

  const { propertyId } = await context.params;

  if (!UUID_PATTERN.test(propertyId)) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_PROPERTY_ID",
          message: "That property could not be found.",
        },
      },
      { status: 400 },
    );
  }

  try {
    const supabase = createClerkSupabaseServerClient();
    const { data, error } = await supabase
      .from("properties")
      .update({ archived_at: new Date().toISOString() })
      .eq("id", propertyId)
      .is("archived_at", null)
      .select("id")
      .maybeSingle();

    if (error) {
      return propertyDatabaseError(error);
    }

    if (!data) {
      return NextResponse.json(
        {
          error: {
            code: "PROPERTY_NOT_FOUND",
            message: "That active property could not be found.",
          },
        },
        { status: 404 },
      );
    }

    return NextResponse.json({ data: { id: data.id } });
  } catch (error) {
    return unexpectedPropertyError(error);
  }
}
