import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all routes except static assets, metadata endpoints, healthcheck, and
     * public image formats so Supabase auth cookies refresh and CSRF rules run
     * reliably without unnecessary overhead.
     */
    "/((?!_next/static|_next/image|api/health|favicon.ico|icon|apple-icon|opengraph-image|twitter-image|manifest.webmanifest|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
