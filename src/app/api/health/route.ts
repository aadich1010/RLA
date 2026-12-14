import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Lightweight zero-leakage healthcheck endpoint for Hostinger, VPS reverse
 * proxies, and uptime monitors. Never exposes database internals or secrets.
 */
export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "rehmat-law-associates",
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "X-Robots-Tag": "noindex, nofollow",
      },
    }
  );
}
