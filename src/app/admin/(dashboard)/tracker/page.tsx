import { requireAdminPage } from "@/lib/auth/admin";
import { getAdminTrackedCases } from "@/lib/data/admin";
import { TrackerManager } from "@/components/admin/TrackerManager";

export const dynamic = "force-dynamic";

interface AdminTrackerPageProps {
  searchParams: Promise<{ search?: string; court?: string; page?: string }>;
}

export default async function AdminTrackerPage({
  searchParams,
}: AdminTrackerPageProps) {
  await requireAdminPage();
  const params = await searchParams;

  const data = await getAdminTrackedCases({
    search: params.search,
    court: params.court,
    page: Math.max(1, Number(params.page) || 1),
    pageSize: 10,
  });

  return (
    <TrackerManager
      data={data}
      initialSearch={params.search ?? ""}
      initialCourt={params.court ?? "all"}
    />
  );
}
