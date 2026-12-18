import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, RefreshCw } from "lucide-react";
import { fetchAdminInquiries } from "@/lib/api/client";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { InquiriesManager } from "@/components/admin/InquiriesManager";
import { TableSkeleton } from "@/components/ui/LoadingSkeleton";
import { usePageMeta } from "@/lib/seo/usePageMeta";
import type { InquiryRow, InquiryStatus, PaginatedResult } from "@/types";

const VALID_STATUSES = new Set<string>(["pending", "contacted", "closed"]);

export function AdminInquiriesPage() {
  const [searchParams] = useSearchParams();
  const { dataRevision } = useAdminAuth();

  const search = searchParams.get("search") ?? "";
  const rawStatus = searchParams.get("status") ?? "";
  const activeStatus: InquiryStatus | "all" = VALID_STATUSES.has(rawStatus)
    ? (rawStatus as InquiryStatus)
    : "all";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [data, setData] = useState<PaginatedResult<InquiryRow> | null>(null);
  const [error, setError] = useState<string | null>(null);

  usePageMeta({ title: "Client Inquiries", noIndex: true });

  const loadInquiries = useCallback(async () => {
    setError(null);
    try {
      const res = await fetchAdminInquiries({
        search: search || undefined,
        status: activeStatus,
        page,
        pageSize: 10,
      });
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load client inquiries."
      );
    }
  }, [search, activeStatus, page]);

  useEffect(() => {
    void loadInquiries();
  }, [loadInquiries, dataRevision]);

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
          onClick={() => void loadInquiries()}
          className="btn-navy px-5 py-2.5 text-xs"
        >
          <RefreshCw className="h-3.5 w-3.5 text-champagne" />
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <InquiriesManager
      data={data}
      activeStatus={activeStatus}
      initialSearch={search}
    />
  );
}
