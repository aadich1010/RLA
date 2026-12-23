import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Lock, RefreshCw } from "lucide-react";
import { fetchAdminSiteSettings } from "@/lib/api/client";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { mergeFirmConfig } from "@/config/site";
import { SettingsManager } from "@/components/admin/SettingsManager";
import { ChangePasswordCard } from "@/components/admin/ChangePasswordCard";
import { TableSkeleton } from "@/components/ui/LoadingSkeleton";
import { usePageMeta } from "@/lib/seo/usePageMeta";
import type { ResolvedFirmConfig } from "@/types";

export function AdminSettingsPage() {
  const { admin, dataRevision } = useAdminAuth();
  const [resolved, setResolved] = useState<ResolvedFirmConfig | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canManageFirmSettings =
    admin?.role === "super_admin" || admin?.role === "admin";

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
      <div className="space-y-8">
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
        <ChangePasswordCard />
      </div>
    );
  }

  if (!resolved) return null;

  return (
    <div className="space-y-8">
      {canManageFirmSettings ? (
        <SettingsManager key={dataRevision} initialConfig={resolved} />
      ) : (
        <div className="surface-card flex items-start gap-3 p-6 text-sm text-mutedslate">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-champagne" />
          <div>
            <h2 className="font-serif text-lg font-medium text-midnight">
              Firm Configuration Restricted
            </h2>
            <p className="mt-1 text-xs leading-relaxed">
              Modifying firm-wide contact coordinates, social links, and SEO
              defaults requires <strong>Admin</strong> or{" "}
              <strong>Super Admin</strong> privileges. You can still update your
              own account password below.
            </p>
          </div>
        </div>
      )}

      <ChangePasswordCard />
    </div>
  );
}
