-- ============================================================================
-- REHMAT LAW ASSOCIATES — RELAX PAST_CASES TITLE CHECK FOR OPTIONAL FORM FIELDS
-- Migration: 005_past_cases_optional_title.sql
-- Allows saving cases when no fields are marked mandatory in the admin form.
-- ============================================================================

ALTER TABLE public.past_cases
  ALTER COLUMN case_title SET DEFAULT '';

ALTER TABLE public.past_cases
  DROP CONSTRAINT IF EXISTS past_cases_case_title_check;

ALTER TABLE public.past_cases
  ADD CONSTRAINT past_cases_case_title_check
  CHECK (char_length(case_title) <= 300);
