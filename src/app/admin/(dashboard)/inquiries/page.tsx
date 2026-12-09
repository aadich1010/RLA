import { requireAdminPage } from "@/lib/auth/admin";
import { getAdminInquiries } from "@/lib/data/admin";
import { InquiriesManager } from "@/components/admin/InquiriesManager";
import type { InquiryStatus } from "@/types";

export const dynamic = "force-dynamic";

interface AdminInquiriesPageProps {
  searchParams: Promise<{
    search?: string;
    status?: string;
    page?: string;
  }>;
}

export default async function AdminInquiriesPage({
  searchParams,
}: AdminInquiriesPageProps) {
  await requireAdminPage();
  const params = await searchParams;

  const validStatuses = new Set(["pending", "contacted", "closed"]);
  const activeStatus: InquiryStatus | "all" =
    params.status && validStatuses.has(params.status)
      ? (params.status as InquiryStatus)
      : "all";

  const data = await getAdminInquiries({
    search: params.search,
    status: activeStatus,
    page: Math.max(1, Number(params.page) || 1),
    pageSize: 10,
  });

  return (
    <InquiriesManager
      data={data}
      activeStatus={activeStatus}
      initialSearch={params.search ?? ""}
    />
  );
}
