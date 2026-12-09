import type { Metadata } from "next";
import { DEFAULT_FIRM_CONFIG } from "@/config/site";
import type { ResolvedFirmConfig } from "@/types";

export function buildPageMetadata(options: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  config?: ResolvedFirmConfig;
  noIndex?: boolean;
}): Metadata {
  const cfg = options.config ?? DEFAULT_FIRM_CONFIG;
  const siteUrl = cfg.siteUrl;
  const canonicalPath = options.path.startsWith("/") ? options.path : `/${options.path}`;
  const canonicalUrl = `${siteUrl}${canonicalPath === "/" ? "" : canonicalPath}`;

  return {
    title: options.title,
    description: options.description,
    keywords: options.keywords ?? [
      "Law Firm in Lahore",
      "Lawyers in Lahore",
      "Corporate Lawyer Lahore",
      "Civil Lawyer Lahore",
      "Property Lawyer Lahore",
      "Constitutional Lawyer Pakistan",
      "Tax Lawyer Lahore",
      "Legal Consultation Lahore",
      "Rehmat Law Associates",
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    robots: options.noIndex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        },
    openGraph: {
      title: `${options.title} | ${cfg.firmName}`,
      description: options.description,
      url: canonicalUrl,
      siteName: cfg.firmName,
      locale: "en_PK",
      type: "website",
      images: [
        {
          url: `${siteUrl}/images/hero-chambers.jpg`,
          width: 1200,
          height: 630,
          alt: `${cfg.firmName} — Legal Chambers in Lahore, Pakistan`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${options.title} | ${cfg.firmName}`,
      description: options.description,
      images: [`${siteUrl}/images/hero-chambers.jpg`],
    },
  };
}
