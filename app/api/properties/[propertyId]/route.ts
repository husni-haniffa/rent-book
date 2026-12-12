import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { propertyDatabaseError, unexpectedPropertyError } from "@/lib/properties/api-errors";
import { parsePropertyInput } from "@/lib/properties/validation";
import { createClerkSupabaseServerClient } from "@/lib/supabase/server";

type RouteContext = {
  params: Promise<{ propertyId: string }>;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function getAuthorizedPropertyId(context: RouteContext) {
  const { userId } = await auth();

  if (!userId) {
    return {
      response: NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to manage properties." } },
        { status: 401 },
      ),
    };
  }

  const { propertyId } = await context.params;

  if (!UUID_PATTERN.test(propertyId)) {
    return {
      response: NextResponse.json(
        { error: { code: "INVALID_PROPERTY_ID", message: "That property could not be found." } },
        { status: 400 },
      ),
    };
  }

  return { userId, propertyId };
}

export async function PATCH(request: Request, context: RouteContext) {
  const authorization = await getAuthorizedPropertyId(context);

  if ("response" in authorization) {
    return authorization.response;
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "The property details are invalid." } },
      { status: 400 },
    );
  }

  const parsed = parsePropertyInput(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_PROPERTY", message: parsed.message } },
      { status: 400 },
    );
  }

  try {
    const supabase = createClerkSupabaseServerClient();
    const { data, error } = await supabase
      .from("properties")
      .update(parsed.data)
      .eq("id", authorization.propertyId)
      .is("archived_at", null)
      .select("*")
      .maybeSingle();

    if (error) {
      return propertyDatabaseError(error);
    }

    if (!data) {
      return NextResponse.json(
        { error: { code: "PROPERTY_NOT_FOUND", message: "That property could not be found." } },
        { status: 404 },
      );
    }

    return NextResponse.json({ data });
  } catch (error) {
    return unexpectedPropertyError(error);
  }
}

