import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, RefreshCw } from "lucide-react";
import { fetchAdminVideos } from "@/lib/api/client";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { VideosManager } from "@/components/admin/VideosManager";
import { TableSkeleton } from "@/components/ui/LoadingSkeleton";
import { usePageMeta } from "@/lib/seo/usePageMeta";
import type { LegalVideoRow, PaginatedResult } from "@/types";

export function AdminVideosPage() {
  const [searchParams] = useSearchParams();
  const { dataRevision } = useAdminAuth();

  const search = searchParams.get("search") ?? "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [data, setData] = useState<PaginatedResult<LegalVideoRow> | null>(null);
  const [error, setError] = useState<string | null>(null);

  usePageMeta({ title: "Legal Videos Library", noIndex: true });

  const loadVideos = useCallback(async () => {
    setError(null);
    try {
      const res = await fetchAdminVideos({
        search: search || undefined,
        page,
        pageSize: 10,
      });
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load legal videos."
      );
    }
  }, [search, page]);

  useEffect(() => {
    void loadVideos();
  }, [loadVideos, dataRevision]);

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
          onClick={() => void loadVideos()}
          className="btn-navy px-5 py-2.5 text-xs"
        >
          <RefreshCw className="h-3.5 w-3.5 text-champagne" />
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  return <VideosManager data={data} initialSearch={search} />;
}
