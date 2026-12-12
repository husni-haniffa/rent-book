import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { createClerkSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await currentUser();

  if (!user || user.id !== userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const primaryEmail =
    user.emailAddresses.find(
      (emailAddress) => emailAddress.id === user.primaryEmailAddressId,
    )?.emailAddress ?? null;

  const supabase = createClerkSupabaseServerClient();
  const { error } = await supabase.from("profiles").upsert(
    {
      id: userId,
      first_name: user.firstName,
      last_name: user.lastName,
      email: primaryEmail,
    },
    { onConflict: "id" },
  );

  if (error) {
    console.error("Failed to sync Clerk profile to Supabase", {
      code: error.code,
      message: error.message,
    });

    return NextResponse.json(
      { error: "Unable to sync profile" },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}
