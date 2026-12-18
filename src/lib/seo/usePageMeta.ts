import { useEffect } from "react";
import { DEFAULT_FIRM_CONFIG } from "@/config/site";

interface PageMetaOptions {
  title?: string;
  description?: string;
  firmName?: string;
  noIndex?: boolean;
}

export function usePageMeta({
  title,
  description,
  firmName = DEFAULT_FIRM_CONFIG.firmName,
  noIndex = false,
}: PageMetaOptions): void {
  useEffect(() => {
    document.title = title
      ? `${title} | ${firmName}`
      : DEFAULT_FIRM_CONFIG.seoDefaultTitle;

    if (description) {
      let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
      if (!meta) {
        meta = document.createElement("meta");
        meta.name = "description";
        document.head.appendChild(meta);
      }
      meta.content = description;
    }

    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (noIndex) {
      if (!robots) {
        robots = document.createElement("meta");
        robots.name = "robots";
        document.head.appendChild(robots);
      }
      robots.content = "noindex, nofollow";
    } else if (robots) {
      robots.content = "index, follow";
    }
  }, [title, description, firmName, noIndex]);
}
