"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { legalVideoSchema, type LegalVideoInput } from "@/lib/validations";
import { extractYouTubeId } from "@/lib/youtube";
import { sanitizePlainText } from "@/lib/utils/sanitize";
import type { ActionResult, LegalVideoRow } from "@/types";

export async function saveLegalVideoAction(
  input: LegalVideoInput
): Promise<ActionResult<LegalVideoRow>> {
  try {
    const admin = await requireAdminApi();
    const parsed = legalVideoSchema.safeParse(input);

    if (!parsed.success) {
      return {
        success: false,
        error: "Please verify the video details and YouTube URL.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const videoId = extractYouTubeId(parsed.data.youtubeUrl);
    if (!videoId) {
      return {
        success: false,
        error: "Could not extract a valid 11-character YouTube video ID from the URL.",
      };
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return { success: false, error: "Database unavailable." };

    const payload = {
      title: sanitizePlainText(parsed.data.title),
      youtube_url: parsed.data.youtubeUrl.trim(),
      youtube_video_id: videoId,
      category: parsed.data.category ? sanitizePlainText(parsed.data.category) : null,
      description: parsed.data.description
        ? sanitizePlainText(parsed.data.description)
        : null,
      is_published: parsed.data.isPublished,
    };

    const result = parsed.data.id
      ? await supabase
          .from("legal_videos")
          .update(payload)
          .eq("id", parsed.data.id)
          .select("*")
          .single()
      : await supabase
          .from("legal_videos")
          .insert({
            ...payload,
            created_by: admin.userId,
          })
          .select("*")
          .single();

    if (result.error || !result.data) {
      return { success: false, error: "Failed to save legal video." };
    }

    revalidatePath("/");
    revalidatePath("/videos");
    revalidatePath("/admin");
    revalidatePath("/admin/videos");

    return { success: true, data: result.data };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to save legal video." };
  }
}

export async function deleteLegalVideoAction(id: string): Promise<ActionResult> {
  try {
    await requireAdminApi();
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { success: false, error: "Database unavailable." };

    const { error } = await supabase.from("legal_videos").delete().eq("id", id);
    if (error) return { success: false, error: "Failed to delete legal video." };

    revalidatePath("/");
    revalidatePath("/videos");
    revalidatePath("/admin");
    revalidatePath("/admin/videos");
    return { success: true };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to delete legal video." };
  }
}
