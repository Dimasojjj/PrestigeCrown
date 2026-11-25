
import { NextResponse } from "next/server";
import { createSupabaseAuthServer } from "@/lib/supabase/auth-server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);

  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next");

  // Hanya izinkan redirect internal.
  const safeNext =
    next && next.startsWith("/") && !next.startsWith("//")
      ? next
      : "/account/login";

  if (code) {
    const supabase = await createSupabaseAuthServer();

    const { error } =
      await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(
        new URL(safeNext, requestUrl.origin)
      );
    }

    console.error("Auth callback error:", error);
  }

  return NextResponse.redirect(
    new URL(
      "/account/login?error=verification_failed",
      requestUrl.origin
    )
  );
}
