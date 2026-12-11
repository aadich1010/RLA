import { requireAdminPage } from "@/lib/auth/admin";
import { getAdminDeletedRecords } from "@/lib/data/admin";
import { DeletedCasesManager } from "@/components/admin/DeletedCasesManager";
import type { DeletedRecordSourceTable } from "@/types";

export const dynamic = "force-dynamic";

const VALID_SOURCES: readonly DeletedRecordSourceTable[] = [
  "rla_cases",
  "past_cases",
  "tracked_cases",
  "inquiries",
  "legal_videos",
];

interface AdminDeletedCasesPageProps {
  searchParams: Promise<{ source?: string; page?: string }>;
}

export default async function AdminDeletedCasesPage({
  searchParams,
}: AdminDeletedCasesPageProps) {
  await requireAdminPage();
  const params = await searchParams;

  const activeSource: DeletedRecordSourceTable | "all" =
    params.source &&
    (VALID_SOURCES as readonly string[]).includes(params.source)
      ? (params.source as DeletedRecordSourceTable)
      : "all";

  const data = await getAdminDeletedRecords({
    source: activeSource,
    page: Math.max(1, Number(params.page) || 1),
    pageSize: 20,
  });

  return <DeletedCasesManager data={data} activeSource={activeSource} />;
}
