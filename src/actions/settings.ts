"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { siteSettingsSchema, type SiteSettingsInput } from "@/lib/validations";
import { sanitizePlainText } from "@/lib/utils/sanitize";
import type { ActionResult } from "@/types";

export async function updateSiteSettingsAction(
  input: SiteSettingsInput
): Promise<ActionResult> {
  try {
    const admin = await requireAdminApi();
    const parsed = siteSettingsSchema.safeParse(input);

    if (!parsed.success) {
      return {
        success: false,
        error: "Please correct the highlighted settings fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return { success: false, error: "Database unavailable." };

    const { error } = await supabase.from("site_settings").upsert(
      {
        id: "default",
        firm_name: sanitizePlainText(parsed.data.firmName),
        tagline: sanitizePlainText(parsed.data.tagline),
        phone: parsed.data.phone ? sanitizePlainText(parsed.data.phone) : "",
        whatsapp_number: parsed.data.whatsappNumber
          ? sanitizePlainText(parsed.data.whatsappNumber)
          : "",
        email: parsed.data.email ? sanitizePlainText(parsed.data.email) : "",
        office_address: sanitizePlainText(parsed.data.officeAddress),
        office_hours: sanitizePlainText(parsed.data.officeHours),
        google_maps_embed_url: parsed.data.googleMapsEmbedUrl?.trim() || "",
        linkedin_url: parsed.data.linkedinUrl?.trim() || "",
        facebook_url: parsed.data.facebookUrl?.trim() || "",
        x_url: parsed.data.xUrl?.trim() || "",
        youtube_channel_url: parsed.data.youtubeChannelUrl?.trim() || "",
        seo_default_title: sanitizePlainText(parsed.data.seoDefaultTitle),
        seo_default_description: sanitizePlainText(parsed.data.seoDefaultDescription),
        verification_notice: parsed.data.verificationNotice
          ? sanitizePlainText(parsed.data.verificationNotice)
          : "",
        updated_by: admin.userId,
      },
      { onConflict: "id" }
    );

    if (error) {
      return { success: false, error: "Failed to save firm settings." };
    }

    revalidatePath("/", "layout");
    revalidatePath("/contact");
    revalidatePath("/about");
    revalidatePath("/admin/settings");

    return { success: true };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to save settings." };
  }
}
