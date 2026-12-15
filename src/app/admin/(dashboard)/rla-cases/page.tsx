import { requireAdminPage } from "@/lib/auth/admin";
import { getAdminRlaCases, getNextRlaCaseSerialNumber } from "@/lib/data/admin";
import { RlaCasesManager } from "@/components/admin/RlaCasesManager";

export const dynamic = "force-dynamic";

interface AdminRlaCasesPageProps {
  searchParams: Promise<{
    search?: string;
    date?: string;
    court?: string;
    page?: string;
  }>;
}

export default async function AdminRlaCasesPage({
  searchParams,
}: AdminRlaCasesPageProps) {
  await requireAdminPage();
  const params = await searchParams;

  const [data, nextSerialNumber] = await Promise.all([
    getAdminRlaCases({
      search: params.search,
      date: params.date,
      court: params.court,
      page: Math.max(1, Number(params.page) || 1),
      pageSize: 50,
    }),
    getNextRlaCaseSerialNumber(),
  ]);

  return (
    <RlaCasesManager
      data={data}
      nextSerialNumber={nextSerialNumber}
      initialSearch={params.search ?? ""}
      initialDate={params.date ?? ""}
      initialCourt={params.court ?? ""}
    />
  );
}
