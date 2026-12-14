-- ============================================================================
-- REHMAT LAW ASSOCIATES — PUBLIC READ POLICY FOR PUBLISHED RLA CASES
-- Migration: 010_public_read_published_rla_cases.sql
-- Allows the public Previous Cases archive (/cases, /cases/[id], /sitemap.xml)
-- to read explicitly published RLA cases (is_published = TRUE) via RLS while
-- keeping draft/unpublished RLA cases strictly admin-only.
-- ============================================================================

CREATE POLICY "Public can view published RLA cases"
  ON public.rla_cases
  FOR SELECT
  TO anon, authenticated
  USING (is_published = TRUE);

CREATE INDEX IF NOT EXISTS idx_rla_cases_published_created
  ON public.rla_cases (is_published, created_at DESC);
