import "server-only";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AdminRole } from "@/types/database";

export const MEMBER_EDIT_MODE_COOKIE = "rla_member_edit_mode";

export type SiteEditorRole = AdminRole | "member";

export interface AuthenticatedSiteEditor {
  userId: string;
  email: string;
  fullName: string;
  role: SiteEditorRole;
}

/**
 * Verifies both Supabase Auth JWT validity (`auth.getUser()`) AND active
 * authorization in either `public.admin_users` or `public.member_users`.
 * Every live-content write mutation MUST call this helper server-side.
 */
export async function getAuthenticatedSiteEditor(): Promise<AuthenticatedSiteEditor | null> {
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

  const [adminRes, memberRes] = await Promise.all([
    supabase
      .from("admin_users")
      .select("email, full_name, role, is_active")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .maybeSingle(),
    supabase
      .from("member_users")
      .select("email, full_name, is_active")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .maybeSingle(),
  ]);

  if (adminRes.data) {
    return {
      userId: user.id,
      email: user.email ?? adminRes.data.email,
      fullName: adminRes.data.full_name,
      role: adminRes.data.role,
    };
  }

  if (memberRes.data) {
    return {
      userId: user.id,
      email: user.email ?? memberRes.data.email,
      fullName: memberRes.data.full_name,
      role: "member",
    };
  }

  return null;
}

export async function isMemberEditModeCookieEnabled(): Promise<boolean> {
  const cookieStore = await cookies();
  return cookieStore.get(MEMBER_EDIT_MODE_COOKIE)?.value === "1";
}

export async function setMemberEditModeCookie(enabled: boolean): Promise<void> {
  const cookieStore = await cookies();
  if (enabled) {
    cookieStore.set(MEMBER_EDIT_MODE_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
  } else {
    cookieStore.delete(MEMBER_EDIT_MODE_COOKIE);
  }
}

/**
 * Ensures post-login redirect targets are always safe relative public paths.
 */
export function sanitizeMemberRedirect(
  target: string | null | undefined
): string {
  if (!target || typeof target !== "string") {
    return "/";
  }

  const trimmed = target.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    trimmed.includes("://") ||
    trimmed.startsWith("/admin") ||
    trimmed.startsWith("/member") ||
    trimmed.startsWith("/api")
  ) {
    return "/";
  }

  return trimmed;
}
