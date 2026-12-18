import { Outlet } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { InstallAppPrompt } from "@/components/layout/InstallAppPrompt";
import { LegalNoticePopup } from "@/components/layout/LegalNoticePopup";
import { LiveContentEditorProvider } from "@/components/editor/LiveContentEditorProvider";
import { JsonLd } from "@/components/ui/JsonLd";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import {
  buildLegalServiceJsonLd,
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
} from "@/lib/seo/json-ld";

export function PublicLayout() {
  const { firmConfig, overrides } = useSiteConfig();

  return (
    <LiveContentEditorProvider initialOverrides={overrides}>
      <div className="flex min-h-screen flex-col bg-ivory">
        <JsonLd data={buildOrganizationJsonLd(firmConfig)} />
        <JsonLd data={buildLegalServiceJsonLd(firmConfig)} />
        <JsonLd data={buildWebSiteJsonLd(firmConfig)} />

        <Navbar firmName={firmConfig.firmName} />
        <LegalNoticePopup
          firmName={firmConfig.firmName}
          verificationNotice={firmConfig.verificationNotice}
        />
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer config={firmConfig} />
        <InstallAppPrompt />
      </div>
    </LiveContentEditorProvider>
  );
}
