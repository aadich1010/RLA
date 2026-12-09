import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { fontVariables } from "@/lib/fonts";
import { DEFAULT_FIRM_CONFIG } from "@/config/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(DEFAULT_FIRM_CONFIG.siteUrl),
  title: {
    default: DEFAULT_FIRM_CONFIG.seoDefaultTitle,
    template: `%s | ${DEFAULT_FIRM_CONFIG.firmName}`,
  },
  description: DEFAULT_FIRM_CONFIG.seoDefaultDescription,
  applicationName: DEFAULT_FIRM_CONFIG.firmName,
  authors: [{ name: DEFAULT_FIRM_CONFIG.firmName }],
  creator: DEFAULT_FIRM_CONFIG.firmName,
  publisher: DEFAULT_FIRM_CONFIG.firmName,
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#0A1128",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="min-h-screen bg-ivory font-sans text-midnight antialiased">
        {children}
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{
            className: "font-sans text-sm",
          }}
        />
      </body>
    </html>
  );
}
