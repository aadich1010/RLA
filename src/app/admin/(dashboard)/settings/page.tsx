import { requireAdminPage } from "@/lib/auth/admin";
import { getAdminSiteSettings } from "@/lib/data/admin";
import { mergeFirmConfig } from "@/config/site";
import { SettingsManager } from "@/components/admin/SettingsManager";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdminPage();
  const dbSettings = await getAdminSiteSettings();
  const resolved = mergeFirmConfig(dbSettings);

  return <SettingsManager initialConfig={resolved} />;
}
