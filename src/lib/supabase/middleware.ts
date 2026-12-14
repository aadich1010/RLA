import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";

const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function isPlaceholderValue(val: string | undefined): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  return (
    trimmed.length === 0 ||
    trimmed.includes("your-project-ref.supabase.co") ||
    trimmed.includes("your-supabase-")
  );
}

/**
 * Validates that state-changing browser requests (`POST`, `PUT`, `PATCH`, `DELETE`)
 * carry a same-origin `Origin` (or `Referer`) header matching the target host,
 * defending `/api/*` and `/admin/*` against Cross-Site Request Forgery (CSRF).
 */
function hasValidSameOriginHeader(request: NextRequest): boolean {
  const expectedHost = (
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    request.nextUrl.host
  )
    .split(",")[0]
    ?.trim()
    .toLowerCase()
    .replace(/:(?:80|443)$/, "");

  if (!expectedHost) {
    return true;
  }

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }

  // Allow non-browser same-site server calls that omit both Origin & Referer
  // unless Sec-Fetch-Site explicitly marks a cross-site browser request.
  const fetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return false;
  }

  return true;
}

function withNoStoreAdminHeaders(response: NextResponse): NextResponse {
  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, proxy-revalidate"
  );
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isAdminRoute = pathname.startsWith("/admin");
  const isAdminLoginRoute = pathname === "/admin/login";
  const isMemberRoute = pathname.startsWith("/member");
  const isApiRoute = pathname.startsWith("/api/");

  // Enforce same-origin CSRF protection on all state-changing admin, member & API mutations
  if (
    (isAdminRoute || isMemberRoute || isApiRoute) &&
    STATE_CHANGING_METHODS.has(request.method.toUpperCase()) &&
    !hasValidSameOriginHeader(request)
  ) {
    return NextResponse.json(
      { success: false, error: "Forbidden cross-origin request." },
      {
        status: 403,
        headers: {
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow",
        },
      }
    );
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (isPlaceholderValue(supabaseUrl) || isPlaceholderValue(supabaseAnonKey)) {
    if (isAdminRoute && !isAdminLoginRoute) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/admin/login";
      loginUrl.searchParams.set("error", "supabase_unconfigured");
      return withNoStoreAdminHeaders(NextResponse.redirect(loginUrl));
    }
    return isAdminRoute || isMemberRoute
      ? withNoStoreAdminHeaders(supabaseResponse)
      : supabaseResponse;
  }

  const supabase = createServerClient<Database>(supabaseUrl!, supabaseAnonKey!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // Always call getUser() (never getSession()) to verify JWT authenticity with Supabase Auth
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isAdminRoute) {
    withNoStoreAdminHeaders(supabaseResponse);

    if (!user && !isAdminLoginRoute) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/admin/login";
      loginUrl.searchParams.set("redirectTo", pathname);
      return withNoStoreAdminHeaders(NextResponse.redirect(loginUrl));
    }

    if (user) {
      const { data: adminRecord } = await supabase
        .from("admin_users")
        .select("id, role, is_active")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .maybeSingle();

      if (!adminRecord && !isAdminLoginRoute) {
        const loginUrl = request.nextUrl.clone();
        loginUrl.pathname = "/admin/login";
        loginUrl.searchParams.set("error", "unauthorized");
        return withNoStoreAdminHeaders(NextResponse.redirect(loginUrl));
      }

      if (adminRecord && isAdminLoginRoute) {
        const dashboardUrl = request.nextUrl.clone();
        dashboardUrl.pathname = "/admin";
        dashboardUrl.search = "";
        return withNoStoreAdminHeaders(NextResponse.redirect(dashboardUrl));
      }
    }
  }

  if (isMemberRoute) {
    withNoStoreAdminHeaders(supabaseResponse);
  }

  return supabaseResponse;
}
