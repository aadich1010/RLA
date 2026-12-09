const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

const ALLOWED_YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
  "www.youtu.be",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

export function isValidYouTubeId(id: string | null | undefined): id is string {
  return typeof id === "string" && YOUTUBE_ID_REGEX.test(id.trim());
}

/**
 * Extracts and validates an 11-character YouTube video ID from all standard formats:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 * - https://www.youtube-nocookie.com/embed/VIDEO_ID
 */
export function extractYouTubeId(input: string): string | null {
  if (!input || typeof input !== "string") {
    return null;
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  // Allow direct 11-char ID only if explicitly checked elsewhere; here parse URLs safely
  let parsed: URL;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    parsed = new URL(withProtocol);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  let candidate: string | null = null;

  if (host === "youtu.be" || host === "www.youtu.be") {
    const firstSegment = parsed.pathname.split("/").filter(Boolean)[0];
    candidate = firstSegment ?? null;
  } else {
    const segments = parsed.pathname.split("/").filter(Boolean);
    if (segments[0] === "watch") {
      candidate = parsed.searchParams.get("v");
    } else if (
      (segments[0] === "embed" || segments[0] === "shorts" || segments[0] === "live") &&
      segments[1]
    ) {
      candidate = segments[1];
    } else if (parsed.searchParams.get("v")) {
      candidate = parsed.searchParams.get("v");
    }
  }

  if (candidate && isValidYouTubeId(candidate)) {
    return candidate;
  }

  return null;
}

export function getYouTubeEmbedUrl(videoId: string): string {
  if (!isValidYouTubeId(videoId)) {
    throw new Error("Invalid YouTube video ID.");
  }
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`;
}

export function getYouTubeWatchUrl(videoId: string): string {
  if (!isValidYouTubeId(videoId)) {
    throw new Error("Invalid YouTube video ID.");
  }
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function getYouTubeThumbnailUrl(
  videoId: string,
  quality: "hqdefault" | "mqdefault" | "sddefault" | "maxresdefault" = "hqdefault"
): string {
  if (!isValidYouTubeId(videoId)) {
    return "";
  }
  return `https://i.ytimg.com/vi/${videoId}/${quality}.jpg`;
}
