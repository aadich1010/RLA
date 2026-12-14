"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  deleteSiteContentOverrideSchema,
  memberLoginSchema,
  resetPageContentOverridesSchema,
  resolveAdminLoginEmail,
  siteContentOverrideSchema,
} from "@/lib/validations";
import {
  getAuthenticatedSiteEditor,
  sanitizeMemberRedirect,
  setMemberEditModeCookie,
} from "@/lib/auth/member";
import {
  checkRateLimit,
  clearRateLimit,
  extractClientIp,
  getRateLimitStatus,
} from "@/lib/utils/rate-limit";
import type { ActionResult, SiteContentOverrideRow } from "@/types";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_IP_ATTEMPTS = 12;
const MAX_ACCOUNT_FAILURES = 6;

export async function memberLoginAction(input: {
  email: string;
  password: string;
  redirectTo?: string;
}): Promise<ActionResult<{ redirectUrl: string }>> {
  const reqHeaders = await headers();
  const clientIp = extractClientIp(reqHeaders);

  const ipRate = checkRateLimit(
    `member-login:ip:${clientIp}`,
    MAX_IP_ATTEMPTS,
    LOGIN_WINDOW_MS
  );
  if (!ipRate.allowed) {
    return {
      success: false,
      error: `Too many login attempts. Please wait ${Math.ceil(
        ipRate.retryAfterSeconds / 60
      )} minute(s) before trying again.`,
    };
  }

  const parsed = memberLoginSchema.safeParse({
    email: input.email,
    password: input.password,
  });

  if (!parsed.success) {
    return {
      success: false,
      error: "Please enter a valid member username/email and password.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      success: false,
      error:
        "Supabase authentication is not configured. Please check your environment variables.",
    };
  }

  const resolvedEmail = resolveAdminLoginEmail(parsed.data.email);
  const accountBucketKey = `member-login:acct:${resolvedEmail}`;
  const accountStatus = getRateLimitStatus(
    accountBucketKey,
    MAX_ACCOUNT_FAILURES
  );
  if (!accountStatus.allowed) {
    return {
      success: false,
      error: `This account is temporarily locked due to repeated failed sign-in attempts. Try again in ${Math.ceil(
        accountStatus.retryAfterSeconds / 60
      )} minute(s).`,
    };
  }

  const { data: authData, error: signInError } =
    await supabase.auth.signInWithPassword({
      email: resolvedEmail,
      password: parsed.data.password,
    });

  if (signInError || !authData.user) {
    checkRateLimit(accountBucketKey, MAX_ACCOUNT_FAILURES, LOGIN_WINDOW_MS);
    return {
      success: false,
      error: "Invalid member username/email or password.",
    };
  }

  // Strictly verify user is an active authorized editor (member_users or admin_users)
  const [adminCheck, memberCheck] = await Promise.all([
    supabase
      .from("admin_users")
      .select("id")
      .eq("user_id", authData.user.id)
      .eq("is_active", true)
      .maybeSingle(),
    supabase
      .from("member_users")
      .select("id")
      .eq("user_id", authData.user.id)
      .eq("is_active", true)
      .maybeSingle(),
  ]);

  if (!adminCheck.data && !memberCheck.data) {
    await supabase.auth.signOut();
    checkRateLimit(accountBucketKey, MAX_ACCOUNT_FAILURES, LOGIN_WINDOW_MS);
    return {
      success: false,
      error:
        "Access denied. This account is not authorized for Member Live Editing.",
    };
  }

  clearRateLimit(accountBucketKey);
  await setMemberEditModeCookie(true);
  const redirectUrl = sanitizeMemberRedirect(input.redirectTo);
  return { success: true, data: { redirectUrl } };
}

export async function activateExistingEditorSessionAction(
  redirectTo?: string
): Promise<ActionResult<{ redirectUrl: string }>> {
  const editor = await getAuthenticatedSiteEditor();
  if (!editor) {
    return {
      success: false,
      error: "Your session has expired. Please sign in again.",
    };
  }

  await setMemberEditModeCookie(true);
  return {
    success: true,
    data: { redirectUrl: sanitizeMemberRedirect(redirectTo) },
  };
}

export async function memberLogoutAction(): Promise<ActionResult> {
  await setMemberEditModeCookie(false);
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  return { success: true };
}

export async function saveSiteContentOverrideAction(input: {
  pagePath: string;
  blockKey: string;
  tagName: string;
  originalText: string;
  editedText: string;
}): Promise<
  ActionResult<{
    override: SiteContentOverrideRow | null;
    deleted?: boolean;
  }>
> {
  const editor = await getAuthenticatedSiteEditor();
  if (!editor) {
    return {
      success: false,
      error: "Unauthorized. Please sign in via Member Login to edit content.",
    };
  }

  const parsed = siteContentOverrideSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Invalid content edit payload.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { success: false, error: "Database connection unavailable." };
  }

  const { pagePath, blockKey, tagName, originalText, editedText } = parsed.data;
  const normalizedOriginal = originalText.replace(/\s+/g, " ").trim();
  const normalizedEdited = editedText.replace(/\s+/g, " ").trim();

  // If reverted back to original text, remove override cleanly
  if (normalizedEdited === normalizedOriginal) {
    const { error: deleteError } = await supabase
      .from("site_content_overrides")
      .delete()
      .eq("page_path", pagePath)
      .eq("block_key", blockKey);

    if (deleteError) {
      return {
        success: false,
        error: "Unable to restore original text. Please try again.",
      };
    }

    revalidatePath("/", "layout");
    return { success: true, data: { override: null, deleted: true } };
  }

  const { data, error } = await supabase
    .from("site_content_overrides")
    .upsert(
      {
        page_path: pagePath,
        block_key: blockKey,
        tag_name: tagName,
        original_text: originalText,
        edited_text: editedText,
        updated_by: editor.userId,
      },
      { onConflict: "page_path,block_key" }
    )
    .select("*")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: error?.message || "Failed to save content change.",
    };
  }

  revalidatePath("/", "layout");
  return { success: true, data: { override: data } };
}

export async function deleteSiteContentOverrideAction(input: {
  pagePath: string;
  blockKey: string;
}): Promise<ActionResult> {
  const editor = await getAuthenticatedSiteEditor();
  if (!editor) {
    return {
      success: false,
      error: "Unauthorized. Please sign in via Member Login.",
    };
  }

  const parsed = deleteSiteContentOverrideSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Invalid reset target." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { success: false, error: "Database connection unavailable." };
  }

  const { error } = await supabase
    .from("site_content_overrides")
    .delete()
    .eq("page_path", parsed.data.pagePath)
    .eq("block_key", parsed.data.blockKey);

  if (error) {
    return { success: false, error: "Failed to reset content block." };
  }

  revalidatePath("/", "layout");
  return { success: true };
}

export async function resetPageContentOverridesAction(
  pagePath: string
): Promise<ActionResult> {
  const editor = await getAuthenticatedSiteEditor();
  if (!editor) {
    return {
      success: false,
      error: "Unauthorized. Please sign in via Member Login.",
    };
  }

  const parsed = resetPageContentOverridesSchema.safeParse({ pagePath });
  if (!parsed.success) {
    return { success: false, error: "Invalid page path." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { success: false, error: "Database connection unavailable." };
  }

  const { error } = await supabase
    .from("site_content_overrides")
    .delete()
    .eq("page_path", parsed.data.pagePath);

  if (error) {
    return { success: false, error: "Failed to reset page content." };
  }

  revalidatePath("/", "layout");
  return { success: true };
}
