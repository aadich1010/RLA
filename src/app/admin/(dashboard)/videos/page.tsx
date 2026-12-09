import { requireAdminPage } from "@/lib/auth/admin";
import { getAdminVideos } from "@/lib/data/admin";
import { VideosManager } from "@/components/admin/VideosManager";

export const dynamic = "force-dynamic";

interface AdminVideosPageProps {
  searchParams: Promise<{ search?: string; page?: string }>;
}

export default async function AdminVideosPage({
  searchParams,
}: AdminVideosPageProps) {
  await requireAdminPage();
  const params = await searchParams;

  const data = await getAdminVideos({
    search: params.search,
    page: Math.max(1, Number(params.page) || 1),
    pageSize: 10,
  });

  return <VideosManager data={data} initialSearch={params.search ?? ""} />;
}
