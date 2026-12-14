import "server-only";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AdminUserRow } from "@/types/database";

export interface AuthenticatedAdmin {
  userId: string;
  email: string;
  admin: AdminUserRow;
}

/**
 * Independently verifies both Supabase authentication AND active presence in
 * public.admin_users. Every sensitive Server Action, Route Handler, and Admin
 * Server Component MUST call this helper instead of relying solely on middleware.
 */
export async function getAuthenticatedAdmin(): Promise<AuthenticatedAdmin | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return null;
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: admin, error: roleError } = await supabase
    .from("admin_users")
    .select("*")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (roleError || !admin) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email ?? admin.email,
    admin,
  };
}

/**
 * Use inside Admin Server Component pages/layouts. Redirects unauthenticated or
 * non-admin users cleanly to /admin/login.
 */
export async function requireAdminPage(): Promise<AuthenticatedAdmin> {
  const session = await getAuthenticatedAdmin();
  if (!session) {
    redirect("/admin/login?error=unauthorized");
  }
  return session;
}

/**
 * Use inside Server Actions and API Route Handlers. Throws a clean error when
 * authorization fails.
 */
export async function requireAdminApi(): Promise<AuthenticatedAdmin> {
  const session = await getAuthenticatedAdmin();
  if (!session) {
    throw new Error("UNAUTHORIZED_ADMIN");
  }
  return session;
}

/**
 * Elevated RBAC guard for super-administrator-only Server Actions or Route Handlers.
 */
export async function requireSuperAdminApi(): Promise<AuthenticatedAdmin> {
  const session = await requireAdminApi();
  if (session.admin.role !== "super_admin") {
    throw new Error("FORBIDDEN_SUPER_ADMIN");
  }
  return session;
}

/**
 * Ensures post-login redirect targets are always relative internal admin paths,
 * preventing open-redirect vulnerabilities.
 */
export function sanitizeAdminRedirect(target: string | null | undefined): string {
  if (!target || typeof target !== "string") {
    return "/admin";
  }

  const trimmed = target.trim();
  if (
    !trimmed.startsWith("/admin") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    trimmed.includes("://") ||
    trimmed === "/admin/login"
  ) {
    return "/admin";
  }

  return trimmed;
}
