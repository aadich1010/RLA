import { requireAdminPage } from "@/lib/auth/admin";
import { getAdminCases, getNextPastCaseSerialNumber } from "@/lib/data/admin";
import { CasesManager } from "@/components/admin/CasesManager";

export const dynamic = "force-dynamic";

interface AdminCasesPageProps {
  searchParams: Promise<{ search?: string; page?: string }>;
}

export default async function AdminCasesPage({
  searchParams,
}: AdminCasesPageProps) {
  await requireAdminPage();
  const params = await searchParams;

  const [data, nextSerialNumber] = await Promise.all([
    getAdminCases({
      search: params.search,
      page: Math.max(1, Number(params.page) || 1),
      pageSize: 10,
    }),
    getNextPastCaseSerialNumber(),
  ]);

  return (
    <CasesManager
      data={data}
      initialSearch={params.search ?? ""}
      nextSerialNumber={nextSerialNumber}
    />
  );
}
