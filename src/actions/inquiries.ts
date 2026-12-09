"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { inquiryStatusUpdateSchema } from "@/lib/validations";
import { sanitizePlainText } from "@/lib/utils/sanitize";
import type { ActionResult, InquiryStatus } from "@/types";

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

export async function deleteInquiryAction(id: string): Promise<ActionResult> {
  try {
    await requireAdminApi();
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
      return { success: false, error: "Invalid inquiry identifier." };
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return { success: false, error: "Database connection unavailable." };
    }

    const { error } = await supabase.from("inquiries").delete().eq("id", id);
    if (error) {
      return { success: false, error: "Failed to delete inquiry." };
    }

    revalidatePath("/admin");
    revalidatePath("/admin/inquiries");
    return { success: true };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to delete inquiry." };
  }
}
