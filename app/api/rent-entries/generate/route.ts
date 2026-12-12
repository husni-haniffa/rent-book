import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { rentDatabaseError, unexpectedRentError } from "@/lib/rent/api-errors";
import { createClerkSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in to generate rent entries." } },
      { status: 401 },
    );
  }

  try {
    const supabase = createClerkSupabaseServerClient();
    const { data, error } = await supabase.rpc("generate_rent_entries");

    if (error) {
      return rentDatabaseError(error);
    }

    return NextResponse.json({ data: { generated: data } });
  } catch (error) {
    return unexpectedRentError(error);
  }
}
