"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { verifyAdminPassword } from "@/lib/auth/verify-password";
import {
  adminCreateInquirySchema,
  inquiryStatusUpdateSchema,
  type AdminCreateInquiryInput,
} from "@/lib/validations";
import { sanitizePlainText } from "@/lib/utils/sanitize";
import type { ActionResult, InquiryRow, InquiryStatus } from "@/types";

export async function createInquiryAction(
  input: AdminCreateInquiryInput
): Promise<ActionResult<InquiryRow>> {
  try {
    const admin = await requireAdminApi();
    const parsed = adminCreateInquirySchema.safeParse(input);

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const firstError =
        Object.values(fieldErrors).flat().find(Boolean) ??
        "Please review the inquiry fields.";
      return {
        success: false,
        error: firstError,
        fieldErrors,
      };
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return { success: false, error: "Database connection unavailable." };
    }

    const { data, error } = await supabase
      .from("inquiries")
      .insert({
        full_name: sanitizePlainText(parsed.data.fullName),
        phone: sanitizePlainText(parsed.data.phone),
        email: parsed.data.email ? sanitizePlainText(parsed.data.email) : null,
        practice_area: parsed.data.practiceArea
          ? sanitizePlainText(parsed.data.practiceArea)
          : null,
        message: sanitizePlainText(parsed.data.message),
        status: parsed.data.status,
        internal_notes: parsed.data.internalNotes
          ? sanitizePlainText(parsed.data.internalNotes)
          : null,
        reviewed_by: parsed.data.status === "pending" ? null : admin.userId,
      })
      .select("*")
      .single();

    if (error || !data) {
      return { success: false, error: "Failed to save consultation inquiry." };
    }

    revalidatePath("/admin");
    revalidatePath("/admin/inquiries");
    return { success: true, data };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to create consultation inquiry." };
  }
}

export async function updateInquiryStatusAction(input: {
  id: string;
  status: InquiryStatus;
  internalNotes?: string;
}): Promise<ActionResult> {
  try {
    const admin = await requireAdminApi();
    const parsed = inquiryStatusUpdateSchema.safeParse(input);

    if (!parsed.success) {
      return {
        success: false,
        error: "Invalid inquiry update parameters.",
      };
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return { success: false, error: "Database connection unavailable." };
    }

    const { error } = await supabase
      .from("inquiries")
      .update({
        status: parsed.data.status,
        internal_notes: parsed.data.internalNotes
          ? sanitizePlainText(parsed.data.internalNotes)
          : null,
        reviewed_by: admin.userId,
      })
      .eq("id", parsed.data.id);

    if (error) {
      return { success: false, error: "Failed to update inquiry status." };
    }

    revalidatePath("/admin");
    revalidatePath("/admin/inquiries");
    return { success: true };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to update inquiry." };
  }
}

export async function deleteInquiryAction(
  id: string,
  adminPassword: string
): Promise<ActionResult> {
  try {
    const admin = await requireAdminApi();
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
      return { success: false, error: "Invalid inquiry identifier." };
    }

    const valid = await verifyAdminPassword(admin.email, adminPassword);
    if (!valid) {
      return {
        success: false,
        error: "Incorrect administrator password. Delete cancelled.",
      };
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return { success: false, error: "Database connection unavailable." };
    }

    const { data: existing } = await supabase
      .from("inquiries")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!existing) {
      return { success: false, error: "Inquiry not found." };
    }

    const { error: archiveError } = await supabase.from("deleted_records").insert({
      source_table: "inquiries",
      source_record_id: existing.id,
      serial_number: null,
      case_number: existing.phone,
      title: existing.full_name,
      court_name: existing.practice_area ?? "General Inquiry",
      location: existing.email,
      record_data: existing as unknown as Record<string, unknown>,
      deleted_by: admin.userId,
      deleted_by_email: admin.email,
    });

    if (archiveError) {
      return {
        success: false,
        error: "Could not archive inquiry to Deleted Cases folder. Delete cancelled.",
      };
    }

    const { error } = await supabase.from("inquiries").delete().eq("id", id);
    if (error) {
      return { success: false, error: "Failed to delete inquiry." };
    }

    revalidatePath("/admin");
    revalidatePath("/admin/inquiries");
    revalidatePath("/admin/deleted-cases");
    return { success: true };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to delete inquiry." };
  }
}
