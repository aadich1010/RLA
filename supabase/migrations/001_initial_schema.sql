-- ============================================================================
-- REHMAT LAW ASSOCIATES — COMPLETE SUPABASE POSTGRESQL SCHEMA
-- Migration: 001_initial_schema.sql
-- Security Model: Strict Row-Level Security (RLS) with Dedicated Admin Roles
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. UPDATED_AT TRIGGER FUNCTION
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 2. ADMIN ROLES TABLE (Role-Based Access Control)
--    IMPORTANT: Do NOT treat every authenticated Supabase user as an admin.
--    Only users explicitly registered and active in public.admin_users are
--    authorized administrators.
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT 'Administrator',
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin', 'clerk')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_users_user_id ON public.admin_users (user_id);
CREATE INDEX IF NOT EXISTS idx_admin_users_active ON public.admin_users (user_id, is_active);

DROP TRIGGER IF EXISTS trg_admin_users_updated_at ON public.admin_users;
CREATE TRIGGER trg_admin_users_updated_at
  BEFORE UPDATE ON public.admin_users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Helper function executed with SECURITY DEFINER so RLS policies across all
-- tables can verify active admin status safely without recursive RLS issues.
CREATE OR REPLACE FUNCTION public.is_admin(check_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = check_user_id
      AND is_active = TRUE
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO anon, authenticated, service_role;

-- ============================================================================
-- 3. SITE SETTINGS TABLE (Editable Firm Configuration — Zero Hardcoded Claims)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.site_settings (
  id TEXT PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
  firm_name TEXT NOT NULL DEFAULT 'Rehmat Law Associates',
  tagline TEXT NOT NULL DEFAULT 'Strategic Legal Counsel. Unwavering Commitment to Justice.',
  phone TEXT NOT NULL DEFAULT '',
  whatsapp_number TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  office_address TEXT NOT NULL DEFAULT 'Office Address Pending Verification — Lahore, Pakistan',
  office_hours TEXT NOT NULL DEFAULT 'Monday – Saturday: 9:00 AM – 6:00 PM (PKT)',
  google_maps_embed_url TEXT NOT NULL DEFAULT '',
  linkedin_url TEXT NOT NULL DEFAULT '',
  facebook_url TEXT NOT NULL DEFAULT '',
  x_url TEXT NOT NULL DEFAULT '',
  youtube_channel_url TEXT NOT NULL DEFAULT '',
  seo_default_title TEXT NOT NULL DEFAULT 'Rehmat Law Associates | Advocates & Corporate Legal Consultants in Lahore',
  seo_default_description TEXT NOT NULL DEFAULT 'Rehmat Law Associates delivers strategic legal representation, corporate advisory, constitutional litigation, and tax counsel in Lahore, Pakistan.',
  verification_notice TEXT NOT NULL DEFAULT 'Office coordinates and professional credentials should be confirmed via Admin Settings.',
  updated_by UUID REFERENCES public.admin_users(user_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

INSERT INTO public.site_settings (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 4. INQUIRIES TABLE (Public Consultation Submissions)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2 AND char_length(full_name) <= 160),
  phone TEXT NOT NULL CHECK (char_length(trim(phone)) >= 7 AND char_length(phone) <= 40),
  email TEXT CHECK (email IS NULL OR email = '' OR char_length(email) <= 254),
  practice_area TEXT CHECK (practice_area IS NULL OR char_length(practice_area) <= 120),
  message TEXT NOT NULL CHECK (char_length(trim(message)) >= 10 AND char_length(message) <= 5000),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'contacted', 'closed')),
  internal_notes TEXT,
  reviewed_by UUID REFERENCES public.admin_users(user_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inquiries_status ON public.inquiries (status);
CREATE INDEX IF NOT EXISTS idx_inquiries_created_at ON public.inquiries (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inquiries_practice_area ON public.inquiries (practice_area);

DROP TRIGGER IF EXISTS trg_inquiries_updated_at ON public.inquiries;
CREATE TRIGGER trg_inquiries_updated_at
  BEFORE UPDATE ON public.inquiries
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 5. PAST CASES TABLE (Published Judgments & Case-Law Archive)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.past_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_title TEXT NOT NULL CHECK (char_length(trim(case_title)) >= 3 AND char_length(case_title) <= 300),
  case_number TEXT CHECK (case_number IS NULL OR char_length(case_number) <= 120),
  year TEXT CHECK (year IS NULL OR year ~ '^\d{4}$'),
  court_name TEXT CHECK (court_name IS NULL OR char_length(court_name) <= 160),
  category TEXT CHECK (category IS NULL OR char_length(category) <= 120),
  summary TEXT CHECK (summary IS NULL OR char_length(summary) <= 4000),
  outcome TEXT CHECK (outcome IS NULL OR char_length(outcome) <= 500),
  pdf_url TEXT,
  pdf_storage_path TEXT,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.admin_users(user_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_past_cases_published_created ON public.past_cases (is_published, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_past_cases_court_name ON public.past_cases (court_name);
CREATE INDEX IF NOT EXISTS idx_past_cases_category ON public.past_cases (category);
CREATE INDEX IF NOT EXISTS idx_past_cases_year ON public.past_cases (year DESC);
CREATE INDEX IF NOT EXISTS idx_past_cases_case_number ON public.past_cases (case_number);

DROP TRIGGER IF EXISTS trg_past_cases_updated_at ON public.past_cases;
CREATE TRIGGER trg_past_cases_updated_at
  BEFORE UPDATE ON public.past_cases
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 6. TRACKED CASES TABLE (Court Case Tracking Cache & Clerk-Maintained Records)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.tracked_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  court_code TEXT NOT NULL DEFAULT 'LHC' CHECK (court_code IN ('LHC', 'SCP', 'DSC_LHR')),
  court_name TEXT NOT NULL CHECK (char_length(trim(court_name)) >= 2 AND char_length(court_name) <= 160),
  case_number TEXT NOT NULL CHECK (char_length(trim(case_number)) >= 1 AND char_length(case_number) <= 80),
  case_year TEXT NOT NULL CHECK (case_year ~ '^\d{4}$'),
  case_title TEXT,
  petitioner_vs_respondent TEXT,
  next_hearing_date TEXT,
  bench_judge TEXT,
  case_status TEXT,
  source_type TEXT NOT NULL DEFAULT 'manual' CHECK (source_type IN ('manual', 'court_portal')),
  source_portal_url TEXT,
  clerk_notes TEXT,
  last_synced_at TIMESTAMPTZ,
  updated_by UUID REFERENCES public.admin_users(user_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_tracked_cases_identifier UNIQUE (court_code, case_number, case_year)
);

CREATE INDEX IF NOT EXISTS idx_tracked_cases_lookup ON public.tracked_cases (court_code, case_number, case_year);
CREATE INDEX IF NOT EXISTS idx_tracked_cases_court_name ON public.tracked_cases (court_name);
CREATE INDEX IF NOT EXISTS idx_tracked_cases_updated_at ON public.tracked_cases (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_tracked_cases_last_synced ON public.tracked_cases (last_synced_at DESC);

DROP TRIGGER IF EXISTS trg_tracked_cases_updated_at ON public.tracked_cases;
CREATE TRIGGER trg_tracked_cases_updated_at
  BEFORE UPDATE ON public.tracked_cases
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 7. LEGAL VIDEOS TABLE (YouTube Legal Media Library)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.legal_videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 3 AND char_length(title) <= 240),
  youtube_url TEXT NOT NULL CHECK (char_length(trim(youtube_url)) >= 10 AND char_length(youtube_url) <= 500),
  youtube_video_id TEXT NOT NULL CHECK (youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  category TEXT CHECK (category IS NULL OR char_length(category) <= 120),
  description TEXT CHECK (description IS NULL OR char_length(description) <= 3000),
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.admin_users(user_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_legal_videos_published_created ON public.legal_videos (is_published, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_legal_videos_category ON public.legal_videos (category);
CREATE INDEX IF NOT EXISTS idx_legal_videos_video_id ON public.legal_videos (youtube_video_id);

DROP TRIGGER IF EXISTS trg_legal_videos_updated_at ON public.legal_videos;
CREATE TRIGGER trg_legal_videos_updated_at
  BEFORE UPDATE ON public.legal_videos
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 8. ROW-LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on EVERY table
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.past_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracked_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legal_videos ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- admin_users policies
-- Only authenticated admins can inspect their own admin record; super_admins
-- can view all admin records. Modifications happen via SQL / service_role.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins can read own admin record" ON public.admin_users;
CREATE POLICY "Admins can read own admin record"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() AND is_active = TRUE);

-- ----------------------------------------------------------------------------
-- site_settings policies
-- Public can read non-sensitive site settings; only active admins can update.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can read site settings" ON public.site_settings;
CREATE POLICY "Public can read site settings"
  ON public.site_settings
  FOR SELECT
  TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admins can manage site settings" ON public.site_settings;
CREATE POLICY "Admins can manage site settings"
  ON public.site_settings
  FOR ALL
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- inquiries policies
-- Public may ONLY INSERT inquiries with initial 'pending' status (no SELECT!).
-- Only active admins have full SELECT / UPDATE / DELETE access.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can submit consultation inquiries" ON public.inquiries;
CREATE POLICY "Public can submit consultation inquiries"
  ON public.inquiries
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'pending' AND reviewed_by IS NULL);

DROP POLICY IF EXISTS "Admins can view all inquiries" ON public.inquiries;
CREATE POLICY "Admins can view all inquiries"
  ON public.inquiries
  FOR SELECT
  TO authenticated
  USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can update inquiries" ON public.inquiries;
CREATE POLICY "Admins can update inquiries"
  ON public.inquiries
  FOR UPDATE
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can delete inquiries" ON public.inquiries;
CREATE POLICY "Admins can delete inquiries"
  ON public.inquiries
  FOR DELETE
  TO authenticated
  USING (public.is_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- past_cases policies
-- Public can SELECT published cases. Active admins have full CRUD.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view published past cases" ON public.past_cases;
CREATE POLICY "Public can view published past cases"
  ON public.past_cases
  FOR SELECT
  TO anon, authenticated
  USING (is_published = TRUE OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can insert past cases" ON public.past_cases;
CREATE POLICY "Admins can insert past cases"
  ON public.past_cases
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can update past cases" ON public.past_cases;
CREATE POLICY "Admins can update past cases"
  ON public.past_cases
  FOR UPDATE
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can delete past cases" ON public.past_cases;
CREATE POLICY "Admins can delete past cases"
  ON public.past_cases
  FOR DELETE
  TO authenticated
  USING (public.is_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- tracked_cases policies
-- Public can SELECT tracked cases. Active admins have full CRUD.
-- ----------------------------------------------------------------------------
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
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can update tracked cases" ON public.tracked_cases;
CREATE POLICY "Admins can update tracked cases"
  ON public.tracked_cases
  FOR UPDATE
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can delete tracked cases" ON public.tracked_cases;
CREATE POLICY "Admins can delete tracked cases"
  ON public.tracked_cases
  FOR DELETE
  TO authenticated
  USING (public.is_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- legal_videos policies
-- Public can SELECT published videos. Active admins have full CRUD.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view published legal videos" ON public.legal_videos;
CREATE POLICY "Public can view published legal videos"
  ON public.legal_videos
  FOR SELECT
  TO anon, authenticated
  USING (is_published = TRUE OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can insert legal videos" ON public.legal_videos;
CREATE POLICY "Admins can insert legal videos"
  ON public.legal_videos
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can update legal videos" ON public.legal_videos;
CREATE POLICY "Admins can update legal videos"
  ON public.legal_videos
  FOR UPDATE
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can delete legal videos" ON public.legal_videos;
CREATE POLICY "Admins can delete legal videos"
  ON public.legal_videos
  FOR DELETE
  TO authenticated
  USING (public.is_admin(auth.uid()));

-- ============================================================================
-- 9. SUPABASE STORAGE BUCKET & POLICIES (case-documents)
--    Public read access for published judgment PDFs; strictly admin-only write,
--    update, and delete with PDF MIME type and 10 MB file size cap.
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'case-documents',
  'case-documents',
  TRUE,
  10485760, -- 10 MB limit
  ARRAY['application/pdf']::text[]
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can read case document PDFs" ON storage.objects;
CREATE POLICY "Public can read case document PDFs"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'case-documents');

DROP POLICY IF EXISTS "Admins can upload case document PDFs" ON storage.objects;
CREATE POLICY "Admins can upload case document PDFs"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'case-documents'
    AND public.is_admin(auth.uid())
    AND lower(storage.extension(name)) = 'pdf'
  );

DROP POLICY IF EXISTS "Admins can update case document PDFs" ON storage.objects;
CREATE POLICY "Admins can update case document PDFs"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'case-documents'
    AND public.is_admin(auth.uid())
  )
  WITH CHECK (
    bucket_id = 'case-documents'
    AND public.is_admin(auth.uid())
    AND lower(storage.extension(name)) = 'pdf'
  );

DROP POLICY IF EXISTS "Admins can delete case document PDFs" ON storage.objects;
CREATE POLICY "Admins can delete case document PDFs"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'case-documents'
    AND public.is_admin(auth.uid())
  );

-- ============================================================================
-- 10. INITIAL ADMIN BOOTSTRAP EXAMPLE (Run after creating Auth user)
-- ============================================================================
-- Step 1: Create your first administrator account in Supabase Dashboard:
--         Authentication -> Users -> Add User (email + strong password, Auto Confirm)
-- Step 2: Copy the generated User UID and run the statement below in SQL Editor:
--
-- INSERT INTO public.admin_users (user_id, email, full_name, role, is_active)
-- VALUES (
--   '00000000-0000-0000-0000-000000000000', -- Replace with real auth.users.id UUID
--   'admin@rehmatlaw.com',                   -- Replace with real admin email
--   'Managing Partner',                      -- Replace with real full name
--   'super_admin',
--   TRUE
-- );
