-- ============================================================================
-- REHMAT LAW ASSOCIATES — MEMBER LIVE CONTENT EDITOR
-- Migration: 011_member_live_editor.sql
-- Adds:
--   1. public.member_users (authorized member accounts for live inline editing)
--   2. public.site_content_overrides (persisted text edits across the website)
--   3. private.is_site_editor() helper (non-exposed schema, InitPlan-friendly)
--   4. Strict non-overlapping RLS policies + covering indexes + explicit grants
-- ============================================================================

-- 1. Non-exposed private schema for RBAC helper functions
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

-- 2. Member Users table (separate from admin_users for least-privilege access)
CREATE TABLE IF NOT EXISTS public.member_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT 'Member Editor',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.admin_users(user_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_member_users_active
  ON public.member_users (user_id, is_active);

CREATE INDEX IF NOT EXISTS idx_member_users_created_by
  ON public.member_users (created_by);

DROP TRIGGER IF EXISTS trg_member_users_updated_at ON public.member_users;
CREATE TRIGGER trg_member_users_updated_at
  BEFORE UPDATE ON public.member_users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Helper: TRUE if authenticated user is an active admin OR active member editor
CREATE OR REPLACE FUNCTION private.is_site_editor()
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
  )
  OR EXISTS (
    SELECT 1
    FROM public.member_users
    WHERE user_id = (SELECT auth.uid())
      AND is_active = TRUE
  );
$$;

REVOKE ALL ON FUNCTION private.is_site_editor() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_site_editor() TO anon, authenticated, service_role;

-- 3. Site Content Overrides table (live editable text blocks across all public pages)
CREATE TABLE IF NOT EXISTS public.site_content_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_path TEXT NOT NULL CHECK (char_length(trim(page_path)) >= 1 AND char_length(page_path) <= 200),
  block_key TEXT NOT NULL CHECK (char_length(trim(block_key)) >= 1 AND char_length(block_key) <= 400),
  tag_name TEXT NOT NULL DEFAULT 'text' CHECK (char_length(tag_name) <= 40),
  original_text TEXT NOT NULL CHECK (char_length(original_text) <= 10000),
  edited_text TEXT NOT NULL CHECK (char_length(edited_text) <= 10000),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_site_content_overrides_page_block UNIQUE (page_path, block_key)
);

CREATE INDEX IF NOT EXISTS idx_site_content_overrides_updated_by
  ON public.site_content_overrides (updated_by);

DROP TRIGGER IF EXISTS trg_site_content_overrides_updated_at ON public.site_content_overrides;
CREATE TRIGGER trg_site_content_overrides_updated_at
  BEFORE UPDATE ON public.site_content_overrides
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 4. Enable RLS on both tables
ALTER TABLE public.member_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_content_overrides ENABLE ROW LEVEL SECURITY;

-- 5. Explicit table grants for PostgREST Data API access (governed by RLS)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.member_users TO authenticated;
GRANT SELECT ON public.site_content_overrides TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_content_overrides TO authenticated;

-- 6. Strict non-overlapping RLS policies (InitPlan `(SELECT ...)`)
-- member_users
DROP POLICY IF EXISTS "Members and admins can read member records" ON public.member_users;
CREATE POLICY "Members and admins can read member records"
  ON public.member_users
  FOR SELECT
  TO authenticated
  USING (
    (user_id = (SELECT auth.uid()) AND is_active = TRUE)
    OR (SELECT private.is_admin())
  );

DROP POLICY IF EXISTS "Admins can insert member records" ON public.member_users;
CREATE POLICY "Admins can insert member records"
  ON public.member_users
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can update member records" ON public.member_users;
CREATE POLICY "Admins can update member records"
  ON public.member_users
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins can delete member records" ON public.member_users;
CREATE POLICY "Admins can delete member records"
  ON public.member_users
  FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- site_content_overrides
DROP POLICY IF EXISTS "Public can read site content overrides" ON public.site_content_overrides;
CREATE POLICY "Public can read site content overrides"
  ON public.site_content_overrides
  FOR SELECT
  TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Site editors can insert content overrides" ON public.site_content_overrides;
CREATE POLICY "Site editors can insert content overrides"
  ON public.site_content_overrides
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_site_editor()));

DROP POLICY IF EXISTS "Site editors can update content overrides" ON public.site_content_overrides;
CREATE POLICY "Site editors can update content overrides"
  ON public.site_content_overrides
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_site_editor()))
  WITH CHECK ((SELECT private.is_site_editor()));

DROP POLICY IF EXISTS "Site editors can delete content overrides" ON public.site_content_overrides;
CREATE POLICY "Site editors can delete content overrides"
  ON public.site_content_overrides
  FOR DELETE
  TO authenticated
  USING ((SELECT private.is_site_editor()));
