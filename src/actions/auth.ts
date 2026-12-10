"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { adminLoginSchema, resolveAdminLoginEmail } from "@/lib/validations";
import { sanitizeAdminRedirect } from "@/lib/auth/admin";
import type { ActionResult } from "@/types";

export async function adminLoginAction(input: {
  email: string;
  password: string;
  redirectTo?: string;
}): Promise<ActionResult<{ redirectUrl: string }>> {
  const parsed = adminLoginSchema.safeParse({
    email: input.email,
    password: input.password,
  });

  if (!parsed.success) {
    return {
      success: false,
      error: "Please enter a valid administrator username/email and password.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      success: false,
      error:
        "Supabase authentication is not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.",
    };
  }

  const resolvedEmail = resolveAdminLoginEmail(parsed.data.email);

  const { data: authData, error: signInError } = await supabase.auth.signInWithPassword({
    email: resolvedEmail,
    password: parsed.data.password,
  });

  if (signInError || !authData.user) {
    return {
      success: false,
      error: "Invalid administrator username/email or password.",
    };
  }

  // Strictly verify that this authenticated account is an active administrator
  const { data: adminRecord, error: adminCheckError } = await supabase
    .from("admin_users")
    .select("id, role, is_active")
    .eq("user_id", authData.user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (adminCheckError || !adminRecord) {
    await supabase.auth.signOut();
    return {
      success: false,
      error:
        "Access denied. This account is not registered as an authorized administrator.",
    };
  }

  const redirectUrl = sanitizeAdminRedirect(input.redirectTo);
  revalidatePath("/admin", "layout");
  return { success: true, data: { redirectUrl } };
}

export async function adminLogoutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  revalidatePath("/admin", "layout");
  redirect("/admin/login");
}
