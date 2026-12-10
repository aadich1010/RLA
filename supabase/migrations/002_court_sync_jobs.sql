-- ============================================================================
-- REHMAT LAW ASSOCIATES — CHAMBERS COURT SYNC QUEUE & WORKER HEARTBEAT
-- Migration: 002_court_sync_jobs.sql
-- Enables Vercel-hosted Admin CMS & Client Tracker to receive live court data
-- synced by the firm's Pakistan-based Chambers Sync Worker without exposing
-- credentials or bypassing court portal restrictions.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.court_sync_workers (
  worker_id TEXT PRIMARY KEY,
  label TEXT NOT NULL DEFAULT 'Lahore Chambers Sync Worker',
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_court_sync_workers_last_seen
  ON public.court_sync_workers (last_seen_at DESC);

DROP TRIGGER IF EXISTS trg_court_sync_workers_updated_at ON public.court_sync_workers;
CREATE TRIGGER trg_court_sync_workers_updated_at
  BEFORE UPDATE ON public.court_sync_workers
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE IF NOT EXISTS public.court_sync_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  court_code TEXT NOT NULL CHECK (court_code IN ('LHC', 'SCP', 'DSC_LHR')),
  case_number TEXT NOT NULL CHECK (char_length(trim(case_number)) >= 1 AND char_length(case_number) <= 80),
  case_year TEXT NOT NULL CHECK (case_year ~ '^\d{4}$'),
  auto_save BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'not_found', 'failed')),
  result_payload JSONB,
  error_message TEXT,
  requested_by UUID REFERENCES public.admin_users(user_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_court_sync_jobs_status_created
  ON public.court_sync_jobs (status, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_court_sync_jobs_created_at
  ON public.court_sync_jobs (created_at DESC);

DROP TRIGGER IF EXISTS trg_court_sync_jobs_updated_at ON public.court_sync_jobs;
CREATE TRIGGER trg_court_sync_jobs_updated_at
  BEFORE UPDATE ON public.court_sync_jobs
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Strict Row-Level Security (Admin-only; service_role bypasses RLS for server-side public lookup queue)
ALTER TABLE public.court_sync_workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.court_sync_jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view court sync workers" ON public.court_sync_workers;
CREATE POLICY "Admins can view court sync workers"
  ON public.court_sync_workers
  FOR SELECT
  TO authenticated
  USING (public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Admins can manage court sync workers" ON public.court_sync_workers;
CREATE POLICY "Admins can manage court sync workers"
  ON public.court_sync_workers
  FOR ALL
  TO authenticated
  USING (public.is_admin((select auth.uid())))
  WITH CHECK (public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Admins can view court sync jobs" ON public.court_sync_jobs;
CREATE POLICY "Admins can view court sync jobs"
  ON public.court_sync_jobs
  FOR SELECT
  TO authenticated
  USING (public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Admins can insert court sync jobs" ON public.court_sync_jobs;
CREATE POLICY "Admins can insert court sync jobs"
  ON public.court_sync_jobs
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Admins can update court sync jobs" ON public.court_sync_jobs;
CREATE POLICY "Admins can update court sync jobs"
  ON public.court_sync_jobs
  FOR UPDATE
  TO authenticated
  USING (public.is_admin((select auth.uid())))
  WITH CHECK (public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Admins can delete court sync jobs" ON public.court_sync_jobs;
CREATE POLICY "Admins can delete court sync jobs"
  ON public.court_sync_jobs
  FOR DELETE
  TO authenticated
  USING (public.is_admin((select auth.uid())));
