import { NextResponse } from "next/server";
import {
  getAuthenticatedSiteEditor,
  isMemberEditModeCookieEnabled,
} from "@/lib/auth/member";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const headers = {
    "Cache-Control": "no-store, no-cache, must-revalidate",
    "X-Robots-Tag": "noindex, nofollow",
  };

  try {
    const [editor, editModeCookie] = await Promise.all([
      getAuthenticatedSiteEditor(),
      isMemberEditModeCookieEnabled(),
    ]);

    if (!editor || !editModeCookie) {
      return NextResponse.json(
        { active: false, editor: null, overrides: null },
        { status: 200, headers }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data: overrides } = supabase
      ? await supabase
          .from("site_content_overrides")
          .select("*")
          .order("updated_at", { ascending: false })
          .limit(2000)
      : { data: [] };

    return NextResponse.json(
      {
        active: true,
        editor: {
          email: editor.email,
          fullName: editor.fullName,
          role: editor.role,
        },
        overrides: overrides ?? [],
      },
      { status: 200, headers }
    );
  } catch {
    return NextResponse.json(
      { active: false, editor: null, overrides: null },
      { status: 200, headers }
    );
  }
}
