-- ============================================================================
-- REHMAT LAW ASSOCIATES — LEGAL VIDEOS DIRECT VIDEO UPLOAD & OPTIONAL FIELDS
-- Migration: 014_legal_videos_direct_upload.sql
-- 1. Relaxes strict NOT NULL / length checks on public.legal_videos so admins
--    can attach a YouTube link, upload a direct video file, or both without
--    mandatory field asterisks.
-- 2. Adds video_url & video_storage_path columns to public.legal_videos.
-- 3. Provisions the public `legal-videos` Supabase Storage bucket (50 MB max,
--    mp4/webm/mov/ogg) with strict admin-only write/update/delete RLS policies.
-- ============================================================================

ALTER TABLE public.legal_videos
  DROP CONSTRAINT IF EXISTS legal_videos_title_check,
  DROP CONSTRAINT IF EXISTS legal_videos_youtube_url_check,
  DROP CONSTRAINT IF EXISTS legal_videos_youtube_video_id_check;

ALTER TABLE public.legal_videos
  ALTER COLUMN title SET DEFAULT '',
  ALTER COLUMN youtube_url DROP NOT NULL,
  ALTER COLUMN youtube_video_id DROP NOT NULL;

ALTER TABLE public.legal_videos
  ADD COLUMN IF NOT EXISTS video_url TEXT,
  ADD COLUMN IF NOT EXISTS video_storage_path TEXT;

ALTER TABLE public.legal_videos
  ADD CONSTRAINT legal_videos_title_check
    CHECK (char_length(title) <= 240),
  ADD CONSTRAINT legal_videos_youtube_url_check
    CHECK (youtube_url IS NULL OR char_length(youtube_url) <= 500),
  ADD CONSTRAINT legal_videos_youtube_video_id_check
    CHECK (youtube_video_id IS NULL OR youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  ADD CONSTRAINT legal_videos_video_url_check
    CHECK (video_url IS NULL OR char_length(video_url) <= 1000),
  ADD CONSTRAINT legal_videos_video_storage_path_check
    CHECK (video_storage_path IS NULL OR char_length(video_storage_path) <= 500);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'legal-videos',
  'legal-videos',
  TRUE,
  52428800,
  ARRAY['video/mp4', 'video/webm', 'video/quicktime', 'video/ogg']
)
ON CONFLICT (id) DO UPDATE
SET
  public = TRUE,
  file_size_limit = 52428800,
  allowed_mime_types = ARRAY['video/mp4', 'video/webm', 'video/quicktime', 'video/ogg'];

DROP POLICY IF EXISTS "Public can view legal videos" ON storage.objects;
CREATE POLICY "Public can view legal videos"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'legal-videos');

DROP POLICY IF EXISTS "Admins can upload legal videos" ON storage.objects;
CREATE POLICY "Admins can upload legal videos"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'legal-videos'
    AND (SELECT private.is_admin())
    AND lower(storage.extension(name)) IN ('mp4', 'webm', 'mov', 'ogg', 'm4v')
  );

DROP POLICY IF EXISTS "Admins can update legal videos" ON storage.objects;
CREATE POLICY "Admins can update legal videos"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'legal-videos'
    AND (SELECT private.is_admin())
  )
  WITH CHECK (
    bucket_id = 'legal-videos'
    AND (SELECT private.is_admin())
    AND lower(storage.extension(name)) IN ('mp4', 'webm', 'mov', 'ogg', 'm4v')
  );

DROP POLICY IF EXISTS "Admins can delete legal videos" ON storage.objects;
CREATE POLICY "Admins can delete legal videos"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'legal-videos'
    AND (SELECT private.is_admin())
  );
