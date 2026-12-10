import { requireAdminPage } from "@/lib/auth/admin";
import { getAdminTrackedCases } from "@/lib/data/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isChambersSyncWorkerOnline } from "@/lib/court-providers/sync-queue";
import { TrackerManager } from "@/components/admin/TrackerManager";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

interface AdminTrackerPageProps {
  searchParams: Promise<{ search?: string; court?: string; page?: string }>;
}

export default async function AdminTrackerPage({
  searchParams,
}: AdminTrackerPageProps) {
  await requireAdminPage();
  const params = await searchParams;

  const supabase = await createSupabaseServerClient();
  const [data, syncWorkerOnline] = await Promise.all([
    getAdminTrackedCases({
      search: params.search,
      court: params.court,
      page: Math.max(1, Number(params.page) || 1),
      pageSize: 10,
    }),
    supabase ? isChambersSyncWorkerOnline(supabase) : Promise.resolve(false),
  ]);

  return (
    <TrackerManager
      data={data}
      initialSearch={params.search ?? ""}
      initialCourt={params.court ?? "all"}
      syncWorkerOnline={syncWorkerOnline}
    />
  );
}
