import { useCallback, useEffect, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import {
  fetchAdminGallery,
  type AdminGalleryPhotoItem,
} from "@/lib/api/client";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { GalleryManager } from "@/components/admin/GalleryManager";
import { TableSkeleton } from "@/components/ui/LoadingSkeleton";
import { usePageMeta } from "@/lib/seo/usePageMeta";

export function AdminGalleryPage() {
  const { dataRevision } = useAdminAuth();

  const [items, setItems] = useState<AdminGalleryPhotoItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  usePageMeta({ title: "Chambers Gallery CMS", noIndex: true });

  const loadGallery = useCallback(async () => {
    setError(null);
    try {
      const photos = await fetchAdminGallery();
      setItems(photos);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load gallery photographs."
      );
    }
  }, []);

  useEffect(() => {
    void loadGallery();
  }, [loadGallery, dataRevision]);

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
          onClick={() => void loadGallery()}
          className="btn-navy px-5 py-2.5 text-xs"
        >
          <RefreshCw className="h-3.5 w-3.5 text-champagne" />
          Retry
        </button>
      </div>
    );
  }

  if (!items) return null;

  return <GalleryManager items={items} onReload={loadGallery} />;
}
