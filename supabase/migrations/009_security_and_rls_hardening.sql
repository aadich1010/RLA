-- ============================================================================
-- REHMAT LAW ASSOCIATES — SECURITY, PRIVATE RBAC SCHEMA & RLS HARDENING
-- Migration: 009_security_and_rls_hardening.sql
-- Resolves all Supabase Security & Performance Advisor findings:
--   1. Moves admin role check to non-exposed `private.is_admin()` (blocks
--      PostgREST `/rest/v1/rpc/is_admin` enumeration by anon/authenticated).
--   2. Switches `public.handle_updated_at()` to SECURITY INVOKER and revokes
--      public/anon/authenticated RPC EXECUTE grants on trigger functions.
--   3. Wraps all auth.uid() / private.is_admin() checks in scalar subqueries
--      `(select ...)` for Postgres InitPlan evaluation (10x+ faster RLS).
--   4. Splits overlapping permissive policies (`site_settings`,
--      `court_sync_workers`, `inquiries`) into non-overlapping role/action rules.
--   5. Adds covering indexes for all 9 foreign-key columns.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. PRIVATE SCHEMA & HARDENED ADMIN CHECK FUNCTION
--    `private` is NOT exposed via PostgREST, preventing external RPC probing.
-- ----------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS private;

REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = (SELECT auth.uid())
      AND is_active = TRUE
  );
$$;

REVOKE ALL ON FUNCTION private.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_admin() TO anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 2. HARDEN TRIGGER FUNCTIONS (Remove unnecessary SECURITY DEFINER / RPC grants)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_updated_at() FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'rls_auto_enable'
  ) THEN
    REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
  END IF;
EXCEPTION
  WHEN insufficient_privilege THEN
    NULL;
END
$$;

-- ----------------------------------------------------------------------------
-- 3. REBUILD ALL RLS POLICIES WITH InitPlan `(select ...)` & ZERO OVERLAP
-- ----------------------------------------------------------------------------

-- admin_users
DROP POLICY IF EXISTS "Admins can read own admin record" ON public.admin_users;
CREATE POLICY "Admins can read own admin record"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()) AND is_active = TRUE);

-- site_settings (split FOR ALL into explicit write policies; no SELECT overlap)
DROP POLICY IF EXISTS "Public can read site settings" ON public.site_settings;
CREATE POLICY "Public can read site settings"
  ON public.site_settings
  FOR SELECT
  TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admins can manage site settings" ON public.site_settings;
DROP POLICY IF EXISTS "Admins can insert site settings" ON public.site_settings;
DROP POLICY IF EXISTS "Admins can update site settings" ON public.site_settings;
DROP POLICY IF EXISTS "Admins can delete site settings" ON public.site_settings;

CREATE POLICY "Admins can insert site settings"
  ON public.site_settings
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins can update site settings"
  ON public.site_settings
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins can delete site settings"
  ON public.site_settings
  FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- inquiries (non-overlapping INSERT policies for anon vs authenticated)
DROP POLICY IF EXISTS "Public can submit consultation inquiries" ON public.inquiries;
DROP POLICY IF EXISTS "Admins can insert inquiries" ON public.inquiries;

CREATE POLICY "Public can submit consultation inquiries"
  ON public.inquiries
  FOR INSERT
  TO anon
  WITH CHECK (status = 'pending' AND reviewed_by IS NULL);

CREATE POLICY "Admins can insert inquiries"
  ON public.inquiries
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT private.is_admin())
    OR (status = 'pending' AND reviewed_by IS NULL)
  );

DROP POLICY IF EXISTS "Admins can view all inquiries" ON public.inquiries;
CREATE POLICY "Admins can view all inquiries"
  ON public.inquiries
  FOR SELECT
  TO authenticated
  USING ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update inquiries" ON public.inquiries;
CREATE POLICY "Admins can update inquiries"
  ON public.inquiries
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete inquiries" ON public.inquiries;
CREATE POLICY "Admins can delete inquiries"
  ON public.inquiries
  FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- past_cases
DROP POLICY IF EXISTS "Public can view published past cases" ON public.past_cases;
CREATE POLICY "Public can view published past cases"
  ON public.past_cases
  FOR SELECT
  TO anon, authenticated
  USING (is_published = TRUE OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert past cases" ON public.past_cases;
CREATE POLICY "Admins can insert past cases"
  ON public.past_cases
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update past cases" ON public.past_cases;
CREATE POLICY "Admins can update past cases"
  ON public.past_cases
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete past cases" ON public.past_cases;
CREATE POLICY "Admins can delete past cases"
  ON public.past_cases
  FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- tracked_cases
DROP POLICY IF EXISTS "Public can view tracked cases" ON public.tracked_cases;
CREATE POLICY "Public can view tracked cases"
  ON public.tracked_cases
  FOR SELECT
  TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admins can insert tracked cases" ON public.tracked_cases;
CREATE POLICY "Admins can insert tracked cases"
  ON public.tracked_cases
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update tracked cases" ON public.tracked_cases;
CREATE POLICY "Admins can update tracked cases"
  ON public.tracked_cases
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete tracked cases" ON public.tracked_cases;
CREATE POLICY "Admins can delete tracked cases"
  ON public.tracked_cases
  FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- legal_videos
DROP POLICY IF EXISTS "Public can view published legal videos" ON public.legal_videos;
CREATE POLICY "Public can view published legal videos"
  ON public.legal_videos
  FOR SELECT
  TO anon, authenticated
  USING (is_published = TRUE OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert legal videos" ON public.legal_videos;
CREATE POLICY "Admins can insert legal videos"
  ON public.legal_videos
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update legal videos" ON public.legal_videos;
CREATE POLICY "Admins can update legal videos"
  ON public.legal_videos
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete legal videos" ON public.legal_videos;
CREATE POLICY "Admins can delete legal videos"
  ON public.legal_videos
  FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- court_sync_workers (split FOR ALL into explicit write policies; no SELECT overlap)
DROP POLICY IF EXISTS "Admins can view court sync workers" ON public.court_sync_workers;
DROP POLICY IF EXISTS "Admins can manage court sync workers" ON public.court_sync_workers;
DROP POLICY IF EXISTS "Admins can insert court sync workers" ON public.court_sync_workers;
DROP POLICY IF EXISTS "Admins can update court sync workers" ON public.court_sync_workers;
DROP POLICY IF EXISTS "Admins can delete court sync workers" ON public.court_sync_workers;

CREATE POLICY "Admins can view court sync workers"
  ON public.court_sync_workers
  FOR SELECT
  TO authenticated
  USING ((SELECT private.is_admin()));

CREATE POLICY "Admins can insert court sync workers"
  ON public.court_sync_workers
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins can update court sync workers"
  ON public.court_sync_workers
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins can delete court sync workers"
  ON public.court_sync_workers
  FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- court_sync_jobs
DROP POLICY IF EXISTS "Admins can view court sync jobs" ON public.court_sync_jobs;
CREATE POLICY "Admins can view court sync jobs"
  ON public.court_sync_jobs
  FOR SELECT
  TO authenticated
  USING ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert court sync jobs" ON public.court_sync_jobs;
CREATE POLICY "Admins can insert court sync jobs"
  ON public.court_sync_jobs
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update court sync jobs" ON public.court_sync_jobs;
CREATE POLICY "Admins can update court sync jobs"
  ON public.court_sync_jobs
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete court sync jobs" ON public.court_sync_jobs;
CREATE POLICY "Admins can delete court sync jobs"
  ON public.court_sync_jobs
  FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- rla_cases (single non-overlapping SELECT policy covering published + admin views)
DROP POLICY IF EXISTS "Admins can view all RLA cases" ON public.rla_cases;
DROP POLICY IF EXISTS "Public can view published RLA cases" ON public.rla_cases;
CREATE POLICY "Public can view published RLA cases"
  ON public.rla_cases
  FOR SELECT
  TO anon, authenticated
  USING (is_published = TRUE OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert RLA cases" ON public.rla_cases;
CREATE POLICY "Admins can insert RLA cases"
  ON public.rla_cases
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update RLA cases" ON public.rla_cases;
CREATE POLICY "Admins can update RLA cases"
  ON public.rla_cases
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete RLA cases" ON public.rla_cases;
CREATE POLICY "Admins can delete RLA cases"
  ON public.rla_cases
  FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- deleted_records
DROP POLICY IF EXISTS "Admins can view deleted records" ON public.deleted_records;
CREATE POLICY "Admins can view deleted records"
  ON public.deleted_records
  FOR SELECT
  TO authenticated
  USING ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can insert deleted records" ON public.deleted_records;
CREATE POLICY "Admins can insert deleted records"
  ON public.deleted_records
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete deleted records" ON public.deleted_records;
CREATE POLICY "Admins can delete deleted records"
  ON public.deleted_records
  FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- storage.objects (case-documents bucket)
DROP POLICY IF EXISTS "Admins can upload case document PDFs" ON storage.objects;
CREATE POLICY "Admins can upload case document PDFs"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'case-documents'
    AND (SELECT private.is_admin())
    AND lower(storage.extension(name)) = 'pdf'
  );

DROP POLICY IF EXISTS "Admins can update case document PDFs" ON storage.objects;
CREATE POLICY "Admins can update case document PDFs"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'case-documents'
    AND (SELECT private.is_admin())
  )
  WITH CHECK (
    bucket_id = 'case-documents'
    AND (SELECT private.is_admin())
    AND lower(storage.extension(name)) = 'pdf'
  );

DROP POLICY IF EXISTS "Admins can delete case document PDFs" ON storage.objects;
CREATE POLICY "Admins can delete case document PDFs"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'case-documents'
    AND (SELECT private.is_admin())
  );

-- Now safe to remove exposed public.is_admin(UUID) after all policies migrated
DROP FUNCTION IF EXISTS public.is_admin(UUID);

-- ----------------------------------------------------------------------------
-- 4. ADD COVERING INDEXES FOR ALL 9 FOREIGN KEYS
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_court_sync_jobs_requested_by
  ON public.court_sync_jobs (requested_by);

CREATE INDEX IF NOT EXISTS idx_deleted_records_deleted_by
  ON public.deleted_records (deleted_by);

CREATE INDEX IF NOT EXISTS idx_inquiries_reviewed_by
  ON public.inquiries (reviewed_by);

CREATE INDEX IF NOT EXISTS idx_legal_videos_created_by
  ON public.legal_videos (created_by);

CREATE INDEX IF NOT EXISTS idx_past_cases_created_by
  ON public.past_cases (created_by);

CREATE INDEX IF NOT EXISTS idx_rla_cases_created_by
  ON public.rla_cases (created_by);

CREATE INDEX IF NOT EXISTS idx_rla_cases_updated_by
  ON public.rla_cases (updated_by);

CREATE INDEX IF NOT EXISTS idx_site_settings_updated_by
  ON public.site_settings (updated_by);

CREATE INDEX IF NOT EXISTS idx_tracked_cases_updated_by
  ON public.tracked_cases (updated_by);
