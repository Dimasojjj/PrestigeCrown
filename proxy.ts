import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

function copyCookies(
  source: NextResponse,
  destination: NextResponse
) {
  source.cookies.getAll().forEach(({ name, value, ...options }) => {
    destination.cookies.set(name, value, options);
  });

  return destination;
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const pathname = request.nextUrl.pathname;

  const isAdminApi = pathname.startsWith("/api/admin");
  const isAdminPage = pathname.startsWith("/admin");
  const isLoginPage = pathname === "/login";

  const isLegacyLogin =
    pathname === "/admin/login" ||
    pathname === "/account/login";

  // Fail closed jika konfigurasi Supabase tidak tersedia.
  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.json(
      { error: "Authentication configuration is missing." },
      { status: 500 }
    );
  }

  try {
    const supabase = createServerClient(
      supabaseUrl,
      supabaseAnonKey,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },

          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => {
              request.cookies.set(name, value);
            });

            response = NextResponse.next({
              request,
            });

            cookiesToSet.forEach(({ name, value, options }) => {
              response.cookies.set(name, value, options);
            });
          },
        },
      }
    );

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    // Jika pemeriksaan sesi gagal, jangan berikan akses.
    if (error) {
      if (isAdminApi) {
        return copyCookies(
          response,
          NextResponse.json(
            { error: "Unable to verify authentication." },
            { status: 401 }
          )
        );
      }

      if (isLoginPage) {
        return response;
      }

      if (isLegacyLogin) {
        return copyCookies(
          response,
          NextResponse.redirect(
            new URL("/login", request.url)
          )
        );
      }

      const loginUrl = new URL("/login", request.url);

      return copyCookies(
        response,
        NextResponse.redirect(loginUrl)
      );
    }

    const adminEmails = (process.env.ADMIN_EMAIL || "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean);

    const isAdmin =
      !!user?.email &&
      adminEmails.includes(user.email.toLowerCase());

    // Proteksi API Admin.
    if (isAdminApi) {
      if (!user) {
        return copyCookies(
          response,
          NextResponse.json(
            { error: "Unauthorized. Silakan login." },
            { status: 401 }
          )
        );
      }

      if (!isAdmin) {
        return copyCookies(
          response,
          NextResponse.json(
            { error: "Forbidden. Akses khusus admin." },
            { status: 403 }
          )
        );
      }

      return response;
    }

    // Pengguna yang sudah login tidak perlu membuka halaman login.
    if (isLoginPage || isLegacyLogin) {
      if (user) {
        return copyCookies(
          response,
          NextResponse.redirect(
            new URL(isAdmin ? "/admin" : "/account", request.url)
          )
        );
      }

      if (isLegacyLogin) {
        return copyCookies(
          response,
          NextResponse.redirect(
            new URL("/login", request.url)
          )
        );
      }

      return response;
    }

    // Proteksi seluruh halaman Admin.
    if (isAdminPage && !isAdmin) {
      const loginUrl = new URL("/login", request.url);

      if (user) {
        loginUrl.searchParams.set("error", "unauthorized");
      }

      return copyCookies(
        response,
        NextResponse.redirect(loginUrl)
      );
    }

    return response;
  } catch {
    // Jika terjadi gangguan autentikasi, akses Admin tetap ditolak.
    if (isAdminApi) {
      return NextResponse.json(
        { error: "Authentication service unavailable." },
        { status: 503 }
      );
    }

    if (isLoginPage) {
      return response;
    }

    if (isLegacyLogin) {
      return NextResponse.redirect(
        new URL("/login", request.url)
      );
    }

    return NextResponse.redirect(
      new URL("/login", request.url)
    );
  }
}

export const config = {
  matcher: [
    "/login",
    "/admin/:path*",
    "/account/login",
    "/api/admin/:path*",
  ],
};