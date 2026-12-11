import { requireAdminPage } from "@/lib/auth/admin";
import { getAdminRlaCases, getNextRlaCaseSerialNumber } from "@/lib/data/admin";
import { RlaCasesManager } from "@/components/admin/RlaCasesManager";

export const dynamic = "force-dynamic";

interface AdminRlaCasesPageProps {
  searchParams: Promise<{ page?: string }>;
}

export default async function AdminRlaCasesPage({
  searchParams,
}: AdminRlaCasesPageProps) {
  await requireAdminPage();
  const params = await searchParams;

  const [data, nextSerialNumber] = await Promise.all([
    getAdminRlaCases({
      page: Math.max(1, Number(params.page) || 1),
      pageSize: 10,
    }),
    getNextRlaCaseSerialNumber(),
  ]);

  return <RlaCasesManager data={data} nextSerialNumber={nextSerialNumber} />;
}
