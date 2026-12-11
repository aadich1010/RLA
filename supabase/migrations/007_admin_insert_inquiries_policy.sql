-- ============================================================================
-- REHMAT LAW ASSOCIATES — ALLOW AUTHORIZED ADMINS TO INSERT INQUIRIES
-- Migration: 007_admin_insert_inquiries_policy.sql
-- Enables admins to log walk-in/phone consultation inquiries directly in CMS
-- with any workflow status and internal clerk notes.
-- ============================================================================

DROP POLICY IF EXISTS "Admins can insert inquiries" ON public.inquiries;
CREATE POLICY "Admins can insert inquiries"
  ON public.inquiries
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin((select auth.uid())));
