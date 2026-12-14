import { NextResponse, type NextRequest } from "next/server";

export type BoundedJsonResult =
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; response: NextResponse };

/**
 * Safely parses a JSON request body with strict Content-Type enforcement and
 * actual UTF-8 byte-length bounds (preventing Transfer-Encoding: chunked bypasses
 * of Content-Length checks).
 */
export async function readBoundedJsonBody(
  request: NextRequest,
  maxBytes: number
): Promise<BoundedJsonResult> {
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.includes("application/json")) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          error: "Unsupported media type. Expected application/json.",
        },
        { status: 415, headers: { "Cache-Control": "no-store" } }
      ),
    };
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          error: "Request payload exceeds maximum allowed size.",
        },
        { status: 413, headers: { "Cache-Control": "no-store" } }
      ),
    };
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: "Unable to read request body." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      ),
    };
  }

  const actualBytes = new TextEncoder().encode(rawText).byteLength;
  if (actualBytes > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          error: "Request payload exceeds maximum allowed size.",
        },
        { status: 413, headers: { "Cache-Control": "no-store" } }
      ),
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: "Invalid JSON request payload." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      ),
    };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: "Invalid request payload." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      ),
    };
  }

  return { ok: true, data: parsed as Record<string, unknown> };
}
