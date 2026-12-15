/**
 * Featured Video Gallery configuration for the homepage `#videos-section`.
 *
 * Easy Data Management:
 * - Add, edit, or reorder items in `FEATURED_GALLERY_VIDEOS` below.
 * - `youtubeVideoId`: Optional 11-character ID from a YouTube URL
 *   (e.g., for `https://www.youtube.com/watch?v=M7lc1UVf-VE`, use `"M7lc1UVf-VE"`).
 * - `videoUrl`: Optional direct uploaded video URL (Supabase Storage MP4/WebM/MOV/OGG).
 * - `thumbnailUrl`: Optional. Provide a local `/images/...` path or external image URL,
 *   or leave empty (`""`) / omit it to automatically load the YouTube video thumbnail.
 *
 * Note: When published videos exist in the Admin CMS (`/admin/videos`), the homepage
 * gallery automatically displays the latest published CMS videos and falls back to
 * this curated list whenever no CMS videos are published yet.
 */
export interface GalleryVideoItem {
  id: string;
  title: string;
  speaker: string;
  youtubeVideoId?: string | null;
  videoUrl?: string | null;
  thumbnailUrl?: string;
}

export const FEATURED_GALLERY_VIDEOS: GalleryVideoItem[] = [
  {
    id: "briefing-writ-jurisdiction",
    title: "Episode 01 – Understanding Writ Jurisdiction Before the Lahore High Court",
    speaker: "REHMAT LAW ASSOCIATES",
    youtubeVideoId: "M7lc1UVf-VE",
    thumbnailUrl: "/images/hero-partners-uhd.jpg",
  },
  {
    id: "briefing-corporate-secp",
    title: "Episode 02 – SECP Governance & Corporate Structuring Essentials in Pakistan",
    speaker: "CORPORATE & COMMERCIAL DESK",
    youtubeVideoId: "M7lc1UVf-VE",
    thumbnailUrl: "/images/hero-chambers.jpg",
  },
  {
    id: "briefing-property-succession",
    title: "Episode 03 – Safeguarding Property Title & Inheritance Rights for Overseas Clients",
    speaker: "CIVIL & PROPERTY CHAMBERS",
    youtubeVideoId: "M7lc1UVf-VE",
    thumbnailUrl: "/images/hero-partners-uhd.jpg",
  },
];
