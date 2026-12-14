import { NextResponse, type NextRequest } from "next/server";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { inquiryFormSchema } from "@/lib/validations";
import { checkRateLimit, extractClientIp } from "@/lib/utils/rate-limit";
import { readBoundedJsonBody } from "@/lib/utils/http";
import { sanitizePlainText } from "@/lib/utils/sanitize";
import { sendConsultationNotification } from "@/lib/email/consultation-notification";

const MAX_INQUIRY_BODY_BYTES = 32_768;

export async function POST(request: NextRequest) {
  try {
    const clientIp = extractClientIp(request.headers);
    const rate = checkRateLimit(`inquiry:${clientIp}`, 5, 15 * 60 * 1000);

    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Too many consultation requests submitted recently. Please try again in ${Math.ceil(
            rate.retryAfterSeconds / 60
          )} minute(s).`,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retryAfterSeconds),
            "X-RateLimit-Remaining": "0",
            "Cache-Control": "no-store",
          },
        }
      );
    }

    const bodyResult = await readBoundedJsonBody(request, MAX_INQUIRY_BODY_BYTES);
    if (!bodyResult.ok) {
      return bodyResult.response;
    }

    const parsed = inquiryFormSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Please review the highlighted fields and try again.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    // Honeypot anti-spam trap: silently succeed without inserting automated spam
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      return NextResponse.json(
        {
          success: true,
          message: "Your consultation inquiry has been received.",
        },
        { status: 201 }
      );
    }

    const supabase = createSupabasePublicClient();
    if (!supabase) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Consultation intake is temporarily unavailable because database credentials are not yet configured.",
        },
        { status: 503 }
      );
    }

    const cleanFullName = sanitizePlainText(parsed.data.fullName);
    const cleanPhone = sanitizePlainText(parsed.data.phone);
    const cleanEmail = parsed.data.email ? sanitizePlainText(parsed.data.email) : null;
    const cleanPracticeArea = parsed.data.practiceArea
      ? sanitizePlainText(parsed.data.practiceArea)
      : null;
    const cleanMessage = sanitizePlainText(parsed.data.message);

    const { error } = await supabase.from("inquiries").insert({
      full_name: cleanFullName,
      phone: cleanPhone,
      email: cleanEmail,
      practice_area: cleanPracticeArea,
      message: cleanMessage,
      status: "pending",
    });

    if (error) {
      console.error("[API /inquiries] Insert error:", error.code);
      return NextResponse.json(
        {
          success: false,
          error: "We could not record your consultation request. Please try again shortly.",
        },
        { status: 500 }
      );
    }

    // Fire optional transactional email notification if configured
    void sendConsultationNotification({
      fullName: cleanFullName,
      phone: cleanPhone,
      email: cleanEmail,
      practiceArea: cleanPracticeArea,
      message: cleanMessage,
      submittedAt: new Date().toISOString(),
    });

    return NextResponse.json(
      {
        success: true,
        message:
          "Thank you. Your confidential consultation inquiry has been received by Rehmat Law Associates.",
      },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store",
          "X-RateLimit-Remaining": String(rate.remaining),
        },
      }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "An unexpected error occurred while processing your request.",
      },
      { status: 500 }
    );
  }
}
