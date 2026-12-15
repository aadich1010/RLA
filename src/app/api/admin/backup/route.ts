import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApi } from "@/lib/auth/admin";
import {
  buildChambersExcelBuffer,
  buildChambersPdfBuffer,
  collectChambersBackupData,
  parseBackupUploadFile,
  restoreChambersBackupData,
} from "@/lib/backup/data";
import type {
  BackupFormat,
  BackupPreviewResponse,
  BackupRestoreResponse,
} from "@/lib/backup/types";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "X-Robots-Tag": "noindex, nofollow",
};

function getDateStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * GET /api/admin/backup?format=json|excel|pdf
 * Generates and downloads a complete authenticated Counsel Portal backup.
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requireAdminApi();
    const formatParam = (
      request.nextUrl.searchParams.get("format") ?? "json"
    ).toLowerCase() as BackupFormat;

    if (
      formatParam !== "json" &&
      formatParam !== "excel" &&
      formatParam !== "pdf"
    ) {
      return NextResponse.json(
        { success: false, error: "Unsupported backup format. Use json, excel, or pdf." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const backup = await collectChambersBackupData(admin.email);
    const stamp = getDateStamp();

    if (formatParam === "json") {
      const jsonText = JSON.stringify(backup, null, 2);
      return new NextResponse(jsonText, {
        status: 200,
        headers: {
          ...NO_STORE_HEADERS,
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="rla-backup-${stamp}.json"`,
        },
      });
    }

    if (formatParam === "excel") {
      const xlsxBuffer = buildChambersExcelBuffer(backup);
      return new NextResponse(new Uint8Array(xlsxBuffer), {
        status: 200,
        headers: {
          ...NO_STORE_HEADERS,
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="rla-backup-${stamp}.xlsx"`,
        },
      });
    }

    const pdfBuffer = buildChambersPdfBuffer(backup);
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        ...NO_STORE_HEADERS,
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="rla-backup-${stamp}.pdf"`,
      },
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json(
        { success: false, error: "Unauthorized administrator access." },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error:
          err instanceof Error
            ? err.message
            : "Unable to generate chambers backup right now.",
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

/**
 * POST /api/admin/backup
 * multipart/form-data:
 *  - file: .json or .xlsx backup file
 *  - mode: "preview" (returns record counts without writing) | "restore" (merges/upserts into DB)
 */
export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminApi();
    const formData = await request.formData();
    const file = formData.get("file");
    const mode = String(formData.get("mode") ?? "preview").toLowerCase();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: "Please attach a .json or .xlsx backup file." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const parsed = await parseBackupUploadFile(file);

    if (mode !== "restore") {
      const preview: BackupPreviewResponse = {
        success: true,
        fileName: parsed.fileName,
        format: parsed.format,
        exportedAt: parsed.exportedAt,
        counts: parsed.counts,
        totalRecords: parsed.totalRecords,
      };
      return NextResponse.json(preview, { status: 200, headers: NO_STORE_HEADERS });
    }

    const result = await restoreChambersBackupData(parsed, admin.userId);

    revalidatePath("/");
    revalidatePath("/videos");
    revalidatePath("/track-case");
    revalidatePath("/admin");
    revalidatePath("/admin/rla-cases");
    revalidatePath("/admin/tracker");
    revalidatePath("/admin/inquiries");
    revalidatePath("/admin/videos");
    revalidatePath("/admin/deleted-cases");
    revalidatePath("/admin/settings");

    const response: BackupRestoreResponse = {
      success: true,
      restored: result.restored,
      totalRestored: result.totalRestored,
      warnings: result.warnings,
    };
    return NextResponse.json(response, { status: 200, headers: NO_STORE_HEADERS });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json(
        { success: false, error: "Unauthorized administrator access." },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error:
          err instanceof Error
            ? err.message
            : "Unable to process uploaded backup file.",
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }
}
