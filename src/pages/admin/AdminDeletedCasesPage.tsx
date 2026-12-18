import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, RefreshCw } from "lucide-react";
import { fetchAdminDeletedRecords } from "@/lib/api/client";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { DeletedCasesManager } from "@/components/admin/DeletedCasesManager";
import { TableSkeleton } from "@/components/ui/LoadingSkeleton";
import { usePageMeta } from "@/lib/seo/usePageMeta";
import type {
  DeletedRecordRow,
  DeletedRecordSourceTable,
  PaginatedResult,
} from "@/types";

const VALID_SOURCES: readonly DeletedRecordSourceTable[] = [
  "rla_cases",
  "tracked_cases",
  "inquiries",
  "legal_videos",
];

export function AdminDeletedCasesPage() {
  const [searchParams] = useSearchParams();
  const { dataRevision } = useAdminAuth();

  const rawSource = searchParams.get("source") ?? "";
  const activeSource: DeletedRecordSourceTable | "all" = (
    VALID_SOURCES as readonly string[]
  ).includes(rawSource)
    ? (rawSource as DeletedRecordSourceTable)
    : "all";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [data, setData] = useState<PaginatedResult<DeletedRecordRow> | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  usePageMeta({ title: "Deleted Cases Archive", noIndex: true });

  const loadDeleted = useCallback(async () => {
    setError(null);
    try {
      const res = await fetchAdminDeletedRecords({
        source: activeSource,
        page,
        pageSize: 20,
      });
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load deleted records."
      );
    }
  }, [activeSource, page]);

  useEffect(() => {
    void loadDeleted();
  }, [loadDeleted, dataRevision]);

  if (!data && !error) {
    return <TableSkeleton rows={6} />;
  }

  if (error && !data) {
    return (
      <div className="surface-card flex flex-col items-center justify-center gap-4 p-10 text-center">
        <AlertCircle className="h-8 w-8 text-red-800" />
        <p className="text-sm font-medium text-midnight">{error}</p>
        <button
          type="button"
          onClick={() => void loadDeleted()}
          className="btn-navy px-5 py-2.5 text-xs"
        >
          <RefreshCw className="h-3.5 w-3.5 text-champagne" />
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  return <DeletedCasesManager data={data} activeSource={activeSource} />;
}
