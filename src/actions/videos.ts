"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { verifyAdminPassword } from "@/lib/auth/verify-password";
import { legalVideoSchema, type LegalVideoInput } from "@/lib/validations";
import { extractYouTubeId } from "@/lib/youtube";
import {
  isSafeVideoStoragePath,
  LEGAL_VIDEOS_BUCKET,
  sanitizePlainText,
} from "@/lib/utils/sanitize";
import type { ActionResult, LegalVideoRow } from "@/types";

export async function saveLegalVideoAction(
  input: LegalVideoInput
): Promise<ActionResult<LegalVideoRow>> {
  let newlyUploadedPath: string | null = null;
  const supabase = await createSupabaseServerClient();

  try {
    const admin = await requireAdminApi();
    const parsed = legalVideoSchema.safeParse(input);

    if (!parsed.success) {
      const firstError =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ??
        "Please verify the video details.";
      return {
        success: false,
        error: firstError,
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    if (!supabase) return { success: false, error: "Database unavailable." };

    const cleanYoutubeUrl = parsed.data.youtubeUrl;
    const videoId = cleanYoutubeUrl ? extractYouTubeId(cleanYoutubeUrl) : null;

    if (cleanYoutubeUrl && !videoId) {
      return {
        success: false,
        error: "Could not extract a valid 11-character YouTube video ID from the URL.",
      };
    }

    let existingRow: Pick<LegalVideoRow, "id" | "video_url" | "video_storage_path"> | null =
      null;

    if (parsed.data.id) {
      const { data: existing } = await supabase
        .from("legal_videos")
        .select("id, video_url, video_storage_path")
        .eq("id", parsed.data.id)
        .maybeSingle();

      if (!existing) {
        return { success: false, error: "Legal video record not found." };
      }
      existingRow = existing;
    }

    let finalVideoUrl: string | null = existingRow?.video_url ?? null;
    let finalVideoStoragePath: string | null =
      existingRow?.video_storage_path ?? null;
    let oldPathToDelete: string | null = null;

    if (parsed.data.videoStoragePath) {
      if (!isSafeVideoStoragePath(parsed.data.videoStoragePath)) {
        return {
          success: false,
          error: "Invalid uploaded video storage path.",
        };
      }

      const incomingPath = parsed.data.videoStoragePath.trim();
      const { data: publicUrlData } = supabase.storage
        .from(LEGAL_VIDEOS_BUCKET)
        .getPublicUrl(incomingPath);

      if (incomingPath !== existingRow?.video_storage_path) {
        newlyUploadedPath = incomingPath;
        if (existingRow?.video_storage_path) {
          oldPathToDelete = existingRow.video_storage_path;
        }
      }

      finalVideoStoragePath = incomingPath;
      finalVideoUrl = publicUrlData.publicUrl;
    } else if (parsed.data.removeUploadedVideo) {
      if (existingRow?.video_storage_path) {
        oldPathToDelete = existingRow.video_storage_path;
      }
      finalVideoUrl = null;
      finalVideoStoragePath = null;
    }

    const cleanTitle = sanitizePlainText(parsed.data.title ?? "");
    const cleanCategory = parsed.data.category
      ? sanitizePlainText(parsed.data.category)
      : null;
    const cleanDescription = parsed.data.description
      ? sanitizePlainText(parsed.data.description)
      : null;

    if (!cleanTitle && !videoId && !finalVideoUrl && !cleanDescription) {
      return {
        success: false,
        error:
          "Please attach a YouTube URL, upload a video file, or enter video details before saving.",
      };
    }

    const payload = {
      title: cleanTitle,
      youtube_url: cleanYoutubeUrl,
      youtube_video_id: videoId,
      video_url: finalVideoUrl,
      video_storage_path: finalVideoStoragePath,
      category: cleanCategory,
      description: cleanDescription,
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
      if (newlyUploadedPath) {
        await supabase.storage.from(LEGAL_VIDEOS_BUCKET).remove([newlyUploadedPath]);
      }
      return { success: false, error: "Failed to save legal video." };
    }

    if (oldPathToDelete && oldPathToDelete !== finalVideoStoragePath) {
      await supabase.storage.from(LEGAL_VIDEOS_BUCKET).remove([oldPathToDelete]);
    }

    revalidatePath("/");
    revalidatePath("/videos");
    revalidatePath("/admin");
    revalidatePath("/admin/videos");

    return { success: true, data: result.data };
  } catch (err) {
    if (newlyUploadedPath && supabase) {
      await supabase.storage.from(LEGAL_VIDEOS_BUCKET).remove([newlyUploadedPath]);
    }
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to save legal video." };
  }
}

export async function deleteLegalVideoAction(
  id: string,
  adminPassword: string
): Promise<ActionResult> {
  try {
    const admin = await requireAdminApi();
    const valid = await verifyAdminPassword(admin.email, adminPassword);
    if (!valid) {
      return {
        success: false,
        error: "Incorrect administrator password. Delete cancelled.",
      };
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return { success: false, error: "Database unavailable." };

    const { data: existing } = await supabase
      .from("legal_videos")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!existing) {
      return { success: false, error: "Legal video not found." };
    }

    const { error: archiveError } = await supabase.from("deleted_records").insert({
      source_table: "legal_videos",
      source_record_id: existing.id,
      serial_number: null,
      case_number:
        existing.youtube_video_id ??
        (existing.video_storage_path ? "Uploaded Video" : "Legal Video"),
      title: existing.title?.trim() || "Legal Insight Video",
      court_name: existing.category ?? "Legal Video",
      location: existing.youtube_url ?? existing.video_url ?? null,
      record_data: existing as unknown as Record<string, unknown>,
      deleted_by: admin.userId,
      deleted_by_email: admin.email,
    });

    if (archiveError) {
      return {
        success: false,
        error: "Could not archive video to Deleted Cases folder. Delete cancelled.",
      };
    }

    const { error } = await supabase.from("legal_videos").delete().eq("id", id);
    if (error) return { success: false, error: "Failed to delete legal video." };

    revalidatePath("/");
    revalidatePath("/videos");
    revalidatePath("/admin");
    revalidatePath("/admin/videos");
    revalidatePath("/admin/deleted-cases");
    return { success: true };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to delete legal video." };
  }
}
