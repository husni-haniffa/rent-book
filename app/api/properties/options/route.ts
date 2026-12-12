import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
  propertyDatabaseError,
  unexpectedPropertyError,
} from "@/lib/properties/api-errors";
import { createClerkSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      {
        error: {
          code: "UNAUTHORIZED",
          message: "Sign in to choose a property.",
        },
      },
      { status: 401 },
    );
  }

  try {
    const supabase = createClerkSupabaseServerClient();
    const { data, error } = await supabase
      .from("properties")
      .select("id, name, address")
      .is("archived_at", null)
      .order("name", { ascending: true })
      .limit(500);

    if (error) {
      return propertyDatabaseError(error);
    }

    return NextResponse.json({ data: { properties: data } });
  } catch (error) {
    return unexpectedPropertyError(error);
  }
}
