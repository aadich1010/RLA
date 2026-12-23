import { Outlet } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { InstallAppPrompt } from "@/components/layout/InstallAppPrompt";
import { LegalNoticePopup } from "@/components/layout/LegalNoticePopup";
import { ChambersChatbot } from "@/components/layout/ChambersChatbot";
import {
  StandaloneAppHeader,
  StandaloneBottomNav,
} from "@/components/pwa/StandaloneAppShell";
import { LiveContentEditorProvider } from "@/components/editor/LiveContentEditorProvider";
import { JsonLd } from "@/components/ui/JsonLd";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { usePwaInstall } from "@/contexts/PwaInstallContext";
import {
  buildLegalServiceJsonLd,
  buildWebSiteJsonLd,
} from "@/lib/seo/json-ld";

export function PublicLayout() {
  const { firmConfig, overrides } = useSiteConfig();
  const { isStandalone } = usePwaInstall();

  return (
    <LiveContentEditorProvider initialOverrides={overrides}>
      <div className="flex min-h-screen flex-col bg-ivory">
        <JsonLd
          id="ld-legal-service"
          persist
          data={buildLegalServiceJsonLd(firmConfig)}
        />
        <JsonLd
          id="ld-website"
          persist
          data={buildWebSiteJsonLd(firmConfig)}
        />

        {isStandalone ? (
          <StandaloneAppHeader config={firmConfig} />
        ) : (
          <Navbar firmName={firmConfig.firmName} />
        )}

        <LegalNoticePopup
          firmName={firmConfig.firmName}
          verificationNotice={firmConfig.verificationNotice}
        />

        <main data-pwa-main="true" className="flex-1">
          <Outlet />
        </main>

        {isStandalone ? (
          <StandaloneBottomNav config={firmConfig} />
        ) : (
          <>
            <Footer config={firmConfig} />
            <InstallAppPrompt />
          </>
        )}

        <ChambersChatbot config={firmConfig} isStandalone={isStandalone} />
      </div>
    </LiveContentEditorProvider>
  );
}
