import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, RefreshCw } from "lucide-react";
import { fetchAdminRlaCases } from "@/lib/api/client";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { RlaCasesManager } from "@/components/admin/RlaCasesManager";
import { TableSkeleton } from "@/components/ui/LoadingSkeleton";
import { usePageMeta } from "@/lib/seo/usePageMeta";
import type { PaginatedResult, RlaCaseRow } from "@/types";

export function AdminRlaCasesPage() {
  const [searchParams] = useSearchParams();
  const { dataRevision } = useAdminAuth();

  const search = searchParams.get("search") ?? "";
  const date = searchParams.get("date") ?? "";
  const court = searchParams.get("court") ?? "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [state, setState] = useState<{
    data: PaginatedResult<RlaCaseRow>;
    nextSerialNumber: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  usePageMeta({ title: "RLA Cases Docket", noIndex: true });

  const loadCases = useCallback(async () => {
    setError(null);
    try {
      const res = await fetchAdminRlaCases({
        search: search || undefined,
        date: date || undefined,
        court: court || undefined,
        page,
        pageSize: 50,
      });
      setState(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load RLA cases."
      );
    }
  }, [search, date, court, page]);

  useEffect(() => {
    void loadCases();
  }, [loadCases, dataRevision]);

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
          onClick={() => void loadCases()}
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
    <RlaCasesManager
      data={state.data}
      nextSerialNumber={state.nextSerialNumber}
      initialSearch={search}
      initialDate={date}
      initialCourt={court}
    />
  );
}
