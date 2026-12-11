-- ============================================================================
-- REHMAT LAW ASSOCIATES — DELETED CASES & RECORDS ARCHIVE FOLDER
-- Migration: 008_deleted_records_archive.sql
-- Stores password-verified deleted cases and records in a separate admin-only
-- folder so deleted items can be previewed, printed, restored, or purged.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.deleted_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_table TEXT NOT NULL CHECK (
    source_table IN ('rla_cases', 'past_cases', 'tracked_cases', 'inquiries', 'legal_videos')
  ),
  source_record_id UUID NOT NULL,
  serial_number BIGINT,
  case_number TEXT,
  title TEXT NOT NULL DEFAULT '',
  court_name TEXT,
  location TEXT,
  record_data JSONB NOT NULL,
  deleted_by UUID REFERENCES public.admin_users(user_id) ON DELETE SET NULL,
  deleted_by_email TEXT,
  deleted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_deleted_records_deleted_at
  ON public.deleted_records (deleted_at DESC);

CREATE INDEX IF NOT EXISTS idx_deleted_records_source_table
  ON public.deleted_records (source_table, deleted_at DESC);

ALTER TABLE public.deleted_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view deleted records"
  ON public.deleted_records
  FOR SELECT
  TO authenticated
  USING (public.is_admin((select auth.uid())));

CREATE POLICY "Admins can insert deleted records"
  ON public.deleted_records
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin((select auth.uid())));

CREATE POLICY "Admins can delete deleted records"
  ON public.deleted_records
  FOR DELETE
  TO authenticated
  USING (public.is_admin((select auth.uid())));
