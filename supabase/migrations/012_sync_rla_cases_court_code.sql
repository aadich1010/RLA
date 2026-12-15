-- ============================================================================
-- REHMAT LAW ASSOCIATES — SYNC RLA_CASES COURT_CODE WITH COURT_NAME
-- Migration: 012_sync_rla_cases_court_code.sql
-- 1. Removes the legacy DEFAULT 'LHC' on public.rla_cases.court_code so cases
--    in other forums (DRCS, PCD Secretary, Session Court, etc.) are never
--    silently tagged as LHC.
-- 2. Backfills public.rla_cases.court_code from public.rla_cases.court_name.
-- 3. Adds case-insensitive court_name lookup indexes on rla_cases and past_cases.
-- ============================================================================

ALTER TABLE public.rla_cases
  ALTER COLUMN court_code DROP DEFAULT;

UPDATE public.rla_cases
SET court_code = CASE lower(trim(coalesce(court_name, '')))
  WHEN 'lahore high court' THEN 'LHC'
  WHEN 'multan bench (lhc)' THEN 'LHC_MULTAN'
  WHEN 'rawalpindi bench (lhc)' THEN 'LHC_RAWALPINDI'
  WHEN 'supreme court of pakistan' THEN 'SCP'
  WHEN 'district & sessions courts lahore' THEN 'DSC_LHR'
  WHEN 'pcd secretary court' THEN 'PCD_SECRETARY'
  WHEN 'rcs court' THEN 'RCS'
  WHEN 'drcs court' THEN 'DRCS'
  WHEN 'crcs court' THEN 'CRCS'
  WHEN 'arcs court' THEN 'ARCS'
  WHEN 'session court' THEN 'SESSION_COURT'
  WHEN 'civil court' THEN 'CIVIL_COURT'
  WHEN 'district court' THEN 'DISTRICT_COURT'
  WHEN 'model town court' THEN 'MODEL_TOWN_COURT'
  WHEN 'judicial complex' THEN 'JUDICIAL_COMPLEX'
  ELSE NULL
END;

CREATE INDEX IF NOT EXISTS idx_rla_cases_lower_court_name
  ON public.rla_cases (lower(court_name));

CREATE INDEX IF NOT EXISTS idx_past_cases_lower_court_name
  ON public.past_cases (lower(court_name));
