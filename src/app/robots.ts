import type { MetadataRoute } from "next";
import { DEFAULT_FIRM_CONFIG } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = DEFAULT_FIRM_CONFIG.siteUrl;

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/admin/", "/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
