import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, RefreshCw } from "lucide-react";
import { fetchAdminTrackedCases } from "@/lib/api/client";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { TrackerManager } from "@/components/admin/TrackerManager";
import { TableSkeleton } from "@/components/ui/LoadingSkeleton";
import { usePageMeta } from "@/lib/seo/usePageMeta";
import type { PaginatedResult, TrackedCaseRow } from "@/types";

export function AdminTrackerPage() {
  const [searchParams] = useSearchParams();
  const { dataRevision } = useAdminAuth();

  const search = searchParams.get("search") ?? "";
  const court = searchParams.get("court") ?? "all";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [state, setState] = useState<{
    data: PaginatedResult<TrackedCaseRow>;
    syncWorkerOnline: boolean;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  usePageMeta({ title: "Court Case Tracker", noIndex: true });

  const loadTracked = useCallback(async () => {
    setError(null);
    try {
      const res = await fetchAdminTrackedCases({
        search: search || undefined,
        court: court !== "all" ? court : undefined,
        page,
        pageSize: 10,
      });
      setState(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load tracked cases."
      );
    }
  }, [search, court, page]);

  useEffect(() => {
    void loadTracked();
  }, [loadTracked, dataRevision]);

  if (!state && !error) {
    return <TableSkeleton rows={6} />;
  }

  if (error && !state) {
    return (
      <div className="surface-card flex flex-col items-center justify-center gap-4 p-10 text-center">
        <AlertCircle className="h-8 w-8 text-red-800" />
        <p className="text-sm font-medium text-midnight">{error}</p>
        <button
          type="button"
          onClick={() => void loadTracked()}
          className="btn-navy px-5 py-2.5 text-xs"
        >
          <RefreshCw className="h-3.5 w-3.5 text-champagne" />
          Retry
        </button>
      </div>
    );
  }

  if (!state) return null;

  return (
    <TrackerManager
      data={state.data}
      initialSearch={search}
      initialCourt={court}
      syncWorkerOnline={state.syncWorkerOnline}
    />
  );
}
