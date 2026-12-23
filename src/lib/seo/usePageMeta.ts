import { useEffect } from "react";
import {
  CANONICAL_SITE_URL,
  DEFAULT_FIRM_CONFIG,
  DEFAULT_OG_IMAGE_PATH,
} from "@/config/site";

export interface PageMetaOptions {
  /** Short page title (automatically suffixed with `| firmName` unless `fullTitle` is provided). */
  title?: string;
  /** Exact SEO title tag (< 60 chars recommended); takes precedence over `title`. */
  fullTitle?: string;
  /** Persuasive meta description (< 155 chars recommended). */
  description?: string;
  /** Canonical route path (e.g., "/", "/about", "/services"). */
  path?: string;
  firmName?: string;
  siteUrl?: string;
  ogType?: "website" | "article" | "profile";
  ogImage?: string;
  ogImageAlt?: string;
  ogImageWidth?: number;
  ogImageHeight?: number;
  noIndex?: boolean;
}

function upsertMeta(attr: "name" | "property", key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertCanonical(href: string | null): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!href) {
    link?.remove();
    return;
  }
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  link.setAttribute("href", href);
}

function buildCanonicalUrl(siteUrl: string, rawPath?: string): string {
  const base = (siteUrl || CANONICAL_SITE_URL).replace(/\/+$/, "");
  const path =
    rawPath ??
    (typeof window !== "undefined" ? window.location.pathname : "/");
  const cleanPath = path.split("?")[0]?.split("#")[0]?.trim() || "/";
  if (cleanPath === "/" || cleanPath === "") {
    return `${base}/`;
  }
  const normalized = cleanPath.startsWith("/") ? cleanPath : `/${cleanPath}`;
  return `${base}${normalized.replace(/\/+$/, "")}`;
}

function resolveAbsoluteImageUrl(siteUrl: string, rawImage?: string): string {
  const base = (siteUrl || CANONICAL_SITE_URL).replace(/\/+$/, "");
  const image = rawImage?.trim() || DEFAULT_OG_IMAGE_PATH;
  if (/^https?:\/\//i.test(image)) {
    return image;
  }
  const normalized = image.startsWith("/") ? image : `/${image}`;
  return `${base}${normalized}`;
}

export function usePageMeta({
  title,
  fullTitle,
  description,
  path,
  firmName = DEFAULT_FIRM_CONFIG.firmName,
  siteUrl = CANONICAL_SITE_URL,
  ogType = "website",
  ogImage = DEFAULT_OG_IMAGE_PATH,
  ogImageAlt = "Rehmat Law Associates — Advocates & Corporate Legal Consultants in Lahore, Pakistan",
  ogImageWidth = 2560,
  ogImageHeight = 1428,
  noIndex = false,
}: PageMetaOptions): void {
  useEffect(() => {
    const resolvedTitle =
      fullTitle?.trim() ||
      (title ? `${title} | ${firmName}` : DEFAULT_FIRM_CONFIG.seoDefaultTitle);
    const resolvedDescription =
      description?.trim() || DEFAULT_FIRM_CONFIG.seoDefaultDescription;
    const canonicalHref = buildCanonicalUrl(siteUrl, path);
    const resolvedOgImage = resolveAbsoluteImageUrl(siteUrl, ogImage);

    document.title = resolvedTitle;

    upsertMeta("name", "description", resolvedDescription);
    upsertMeta(
      "name",
      "robots",
      noIndex
        ? "noindex, nofollow"
        : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
    );

    upsertCanonical(noIndex ? null : canonicalHref);

    // Open Graph (LinkedIn, Facebook, Slack previews)
    upsertMeta("property", "og:title", resolvedTitle);
    upsertMeta("property", "og:description", resolvedDescription);
    upsertMeta("property", "og:url", canonicalHref);
    upsertMeta("property", "og:site_name", firmName);
    upsertMeta("property", "og:locale", "en_PK");
    upsertMeta("property", "og:type", ogType);
    upsertMeta("property", "og:image", resolvedOgImage);
    upsertMeta("property", "og:image:secure_url", resolvedOgImage);
    upsertMeta("property", "og:image:width", String(ogImageWidth));
    upsertMeta("property", "og:image:height", String(ogImageHeight));
    upsertMeta("property", "og:image:alt", ogImageAlt);

    // Twitter / X Cards
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", resolvedTitle);
    upsertMeta("name", "twitter:description", resolvedDescription);
    upsertMeta("name", "twitter:image", resolvedOgImage);
    upsertMeta("name", "twitter:image:alt", ogImageAlt);
  }, [
    title,
    fullTitle,
    description,
    path,
    firmName,
    siteUrl,
    ogType,
    ogImage,
    ogImageAlt,
    ogImageWidth,
    ogImageHeight,
    noIndex,
  ]);
}
