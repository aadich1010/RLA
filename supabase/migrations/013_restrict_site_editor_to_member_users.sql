-- ============================================================================
-- REHMAT LAW ASSOCIATES — RESTRICT LIVE WEBSITE EDITOR TO MEMBER_USERS ONLY
-- Migration: 013_restrict_site_editor_to_member_users.sql
-- Ensures Admin Login (/member/login) live website editing permissions are
-- strictly scoped to active public.member_users accounts (e.g. admin@rehmatlaw.pk)
-- and separated from Counsel Portal (admin_users / superadmin).
-- ============================================================================

CREATE OR REPLACE FUNCTION private.is_site_editor()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.member_users
    WHERE user_id = (SELECT auth.uid())
      AND is_active = TRUE
  );
$$;

REVOKE ALL ON FUNCTION private.is_site_editor() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_site_editor() TO anon, authenticated, service_role;
