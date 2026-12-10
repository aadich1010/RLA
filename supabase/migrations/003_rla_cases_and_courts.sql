-- ============================================================================
-- REHMAT LAW ASSOCIATES — RLA CASES DOCKET & EXTENDED COURT FORUMS
-- Migration: 003_rla_cases_and_courts.sql
-- Adds the dedicated public.rla_cases table and expands supported court_code
-- values across tracked_cases, court_sync_jobs, and rla_cases.
-- ============================================================================

-- 1. Expand court_code CHECK constraints on tracked_cases & court_sync_jobs
ALTER TABLE public.tracked_cases
  DROP CONSTRAINT IF EXISTS tracked_cases_court_code_check;

ALTER TABLE public.tracked_cases
  ADD CONSTRAINT tracked_cases_court_code_check CHECK (
    court_code IN (
      'LHC',
      'LHC_MULTAN',
      'LHC_RAWALPINDI',
      'SCP',
      'DSC_LHR',
      'PCD_SECRETARY',
      'RCS',
      'DRCS',
      'CRCS',
      'ARCS',
      'SESSION_COURT',
      'CIVIL_COURT',
      'DISTRICT_COURT',
      'MODEL_TOWN_COURT',
      'JUDICIAL_COMPLEX'
    )
  );

ALTER TABLE public.court_sync_jobs
  DROP CONSTRAINT IF EXISTS court_sync_jobs_court_code_check;

ALTER TABLE public.court_sync_jobs
  ADD CONSTRAINT court_sync_jobs_court_code_check CHECK (
    court_code IN (
      'LHC',
      'LHC_MULTAN',
      'LHC_RAWALPINDI',
      'SCP',
      'DSC_LHR',
      'PCD_SECRETARY',
      'RCS',
      'DRCS',
      'CRCS',
      'ARCS',
      'SESSION_COURT',
      'CIVIL_COURT',
      'DISTRICT_COURT',
      'MODEL_TOWN_COURT',
      'JUDICIAL_COMPLEX'
    )
  );

-- 2. Dedicated RLA Cases table (Firm's active added cases docket)
CREATE TABLE IF NOT EXISTS public.rla_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  court_code TEXT NOT NULL DEFAULT 'LHC' CHECK (
    court_code IN (
      'LHC',
      'LHC_MULTAN',
      'LHC_RAWALPINDI',
      'SCP',
      'DSC_LHR',
      'PCD_SECRETARY',
      'RCS',
      'DRCS',
      'CRCS',
      'ARCS',
      'SESSION_COURT',
      'CIVIL_COURT',
      'DISTRICT_COURT',
      'MODEL_TOWN_COURT',
      'JUDICIAL_COMPLEX'
    )
  ),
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
  created_by UUID REFERENCES public.admin_users(user_id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.admin_users(user_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_rla_cases_identifier UNIQUE (court_code, case_number, case_year)
);

CREATE INDEX IF NOT EXISTS idx_rla_cases_court_code ON public.rla_cases (court_code);
CREATE INDEX IF NOT EXISTS idx_rla_cases_updated_at ON public.rla_cases (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_rla_cases_lookup ON public.rla_cases (court_code, case_number, case_year);

DROP TRIGGER IF EXISTS trg_rla_cases_updated_at ON public.rla_cases;
CREATE TRIGGER trg_rla_cases_updated_at
  BEFORE UPDATE ON public.rla_cases
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.rla_cases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view all RLA cases" ON public.rla_cases;
CREATE POLICY "Admins can view all RLA cases"
  ON public.rla_cases
  FOR SELECT
  TO authenticated
  USING (public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Admins can insert RLA cases" ON public.rla_cases;
CREATE POLICY "Admins can insert RLA cases"
  ON public.rla_cases
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Admins can update RLA cases" ON public.rla_cases;
CREATE POLICY "Admins can update RLA cases"
  ON public.rla_cases
  FOR UPDATE
  TO authenticated
  USING (public.is_admin((select auth.uid())))
  WITH CHECK (public.is_admin((select auth.uid())));

DROP POLICY IF EXISTS "Admins can delete RLA cases" ON public.rla_cases;
CREATE POLICY "Admins can delete RLA cases"
  ON public.rla_cases
  FOR DELETE
  TO authenticated
  USING (public.is_admin((select auth.uid())));
