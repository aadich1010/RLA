import { useCallback, useEffect, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { fetchAdminSocieties } from "@/lib/api/client";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { SocietiesManager } from "@/components/admin/SocietiesManager";
import { TableSkeleton } from "@/components/ui/LoadingSkeleton";
import { usePageMeta } from "@/lib/seo/usePageMeta";
import type { CooperativeSocietyRow } from "@/types";

export function AdminSocietiesPage() {
  const { dataRevision } = useAdminAuth();

  const [items, setItems] = useState<CooperativeSocietyRow[] | null>(null);
  const [divisions, setDivisions] = useState<string[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  usePageMeta({ title: "Cooperative Societies CMS", noIndex: true });

  const loadSocieties = useCallback(async () => {
    setError(null);
    try {
      const res = await fetchAdminSocieties();
      setItems(res.items);
      setDivisions(res.divisions);
      setDistricts(res.districts);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load cooperative societies."
      );
    }
  }, []);

  useEffect(() => {
    void loadSocieties();
  }, [loadSocieties, dataRevision]);

  if (!items && !error) {
    return <TableSkeleton rows={6} />;
  }

  if (error && !items) {
    return (
      <div className="surface-card flex flex-col items-center justify-center gap-4 p-10 text-center">
        <AlertCircle className="h-8 w-8 text-red-800" />
        <p className="text-sm font-medium text-midnight">{error}</p>
        <button
          type="button"
          onClick={() => void loadSocieties()}
          className="btn-navy px-5 py-2.5 text-xs"
        >
          <RefreshCw className="h-3.5 w-3.5 text-champagne" />
          Retry
        </button>
      </div>
    );
  }

  if (!items) return null;

  return (
    <SocietiesManager
      items={items}
      divisions={divisions}
      districts={districts}
      onReload={loadSocieties}
    />
  );
}
