-- ============================================================================
-- REHMAT LAW ASSOCIATES — EXPAND COURT_CODES FOR BOR, SPECIALIZED TRIBUNALS,
--                         BAHAWALPUR BENCH (LHC), AND OTHER COURTS
-- Migration: 016_expand_court_codes.sql
-- Adds 10 new court/tribunal codes to tracked_cases and court_sync_jobs CHECK
-- constraints:
--   LHC_BAHAWALPUR, FCC, BOR, RACS, DEFAMATION_TRIBUNAL, LABOUR_COURT,
--   PST, FST, DRUGS_COURT, OTHER_COURTS
-- ============================================================================

ALTER TABLE public.tracked_cases
  DROP CONSTRAINT IF EXISTS tracked_cases_court_code_check;

ALTER TABLE public.tracked_cases
  ADD CONSTRAINT tracked_cases_court_code_check CHECK (
    court_code IN (
      'LHC',
      'LHC_MULTAN',
      'LHC_RAWALPINDI',
      'LHC_BAHAWALPUR',
      'SCP',
      'FCC',
      'DSC_LHR',
      'BOR',
      'PCD_SECRETARY',
      'RACS',
      'RCS',
      'DRCS',
      'CRCS',
      'ARCS',
      'SESSION_COURT',
      'CIVIL_COURT',
      'DISTRICT_COURT',
      'MODEL_TOWN_COURT',
      'JUDICIAL_COMPLEX',
      'DEFAMATION_TRIBUNAL',
      'LABOUR_COURT',
      'PST',
      'FST',
      'DRUGS_COURT',
      'OTHER_COURTS'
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
      'LHC_BAHAWALPUR',
      'SCP',
      'FCC',
      'DSC_LHR',
      'BOR',
      'PCD_SECRETARY',
      'RACS',
      'RCS',
      'DRCS',
      'CRCS',
      'ARCS',
      'SESSION_COURT',
      'CIVIL_COURT',
      'DISTRICT_COURT',
      'MODEL_TOWN_COURT',
      'JUDICIAL_COMPLEX',
      'DEFAMATION_TRIBUNAL',
      'LABOUR_COURT',
      'PST',
      'FST',
      'DRUGS_COURT',
      'OTHER_COURTS'
    )
  );
