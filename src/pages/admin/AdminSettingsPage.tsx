import { useCallback, useEffect, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { fetchAdminSiteSettings } from "@/lib/api/client";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { mergeFirmConfig } from "@/config/site";
import { SettingsManager } from "@/components/admin/SettingsManager";
import { TableSkeleton } from "@/components/ui/LoadingSkeleton";
import { usePageMeta } from "@/lib/seo/usePageMeta";
import type { ResolvedFirmConfig } from "@/types";

export function AdminSettingsPage() {
  const { dataRevision } = useAdminAuth();
  const [resolved, setResolved] = useState<ResolvedFirmConfig | null>(null);
  const [error, setError] = useState<string | null>(null);

  usePageMeta({ title: "Site Settings", noIndex: true });

  const loadSettings = useCallback(async () => {
    setError(null);
    try {
      const dbSettings = await fetchAdminSiteSettings();
      setResolved(mergeFirmConfig(dbSettings));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load site settings."
      );
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings, dataRevision]);

  if (!resolved && !error) {
    return <TableSkeleton rows={5} />;
  }

  if (error && !resolved) {
    return (
      <div className="surface-card flex flex-col items-center justify-center gap-4 p-10 text-center">
        <AlertCircle className="h-8 w-8 text-red-800" />
        <p className="text-sm font-medium text-midnight">{error}</p>
        <button
          type="button"
          onClick={() => void loadSettings()}
          className="btn-navy px-5 py-2.5 text-xs"
        >
          <RefreshCw className="h-3.5 w-3.5 text-champagne" />
          Retry
        </button>
      </div>
    );
  }

  if (!resolved) return null;

  return <SettingsManager key={dataRevision} initialConfig={resolved} />;
}
