import type { ReactNode } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LegalNoticePopup } from "@/components/layout/LegalNoticePopup";
import { LiveContentEditorProvider } from "@/components/editor/LiveContentEditorProvider";
import { JsonLd } from "@/components/ui/JsonLd";
import {
  getPublicContentOverrides,
  getPublicFirmConfig,
} from "@/lib/data/public";
import {
  buildLegalServiceJsonLd,
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
} from "@/lib/seo/json-ld";

export default async function PublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [firmConfig, contentOverrides] = await Promise.all([
    getPublicFirmConfig(),
    getPublicContentOverrides(),
  ]);

  return (
    <LiveContentEditorProvider initialOverrides={contentOverrides}>
      <div className="flex min-h-screen flex-col bg-ivory">
        <JsonLd data={buildOrganizationJsonLd(firmConfig)} />
        <JsonLd data={buildLegalServiceJsonLd(firmConfig)} />
        <JsonLd data={buildWebSiteJsonLd(firmConfig)} />

        <Navbar firmName={firmConfig.firmName} />
        <LegalNoticePopup
          firmName={firmConfig.firmName}
          verificationNotice={firmConfig.verificationNotice}
        />
        <main className="flex-1">{children}</main>
        <Footer config={firmConfig} />
      </div>
    </LiveContentEditorProvider>
  );
}
