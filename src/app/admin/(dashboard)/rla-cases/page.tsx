import { requireAdminPage } from "@/lib/auth/admin";
import { getAdminRlaCases } from "@/lib/data/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isChambersSyncWorkerOnline } from "@/lib/court-providers/sync-queue";
import { RlaCasesManager } from "@/components/admin/RlaCasesManager";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

interface AdminRlaCasesPageProps {
  searchParams: Promise<{ search?: string; court?: string; page?: string }>;
}

export default async function AdminRlaCasesPage({
  searchParams,
}: AdminRlaCasesPageProps) {
  await requireAdminPage();
  const params = await searchParams;

  const supabase = await createSupabaseServerClient();
  const [data, syncWorkerOnline] = await Promise.all([
    getAdminRlaCases({
      search: params.search,
      court: params.court,
      page: Math.max(1, Number(params.page) || 1),
      pageSize: 10,
    }),
    supabase ? isChambersSyncWorkerOnline(supabase) : Promise.resolve(false),
  ]);

  return (
    <RlaCasesManager
      data={data}
      initialSearch={params.search ?? ""}
      initialCourt={params.court ?? "all"}
      syncWorkerOnline={syncWorkerOnline}
    />
  );
}
