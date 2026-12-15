-- ============================================================================
-- REHMAT LAW ASSOCIATES — EXPAND RLA_CASES CASE_FOR PURPOSE OPTIONS
-- Migration: 017_expand_case_for_options.sql
-- Adds Proclamation, Evidence Plaintiff, Evidence Defendant,
-- Cross Examination, and 12(2) CPC to public.rla_cases.case_for CHECK constraint.
-- ============================================================================

ALTER TABLE public.rla_cases
  DROP CONSTRAINT IF EXISTS rla_cases_case_for_check;

ALTER TABLE public.rla_cases
  ADD CONSTRAINT rla_cases_case_for_check CHECK (
    case_for IS NULL OR case_for IN (
      'Reply',
      'Notice',
      'Argument',
      'Proclamation',
      'Evidence Plaintiff',
      'Evidence Defendant',
      'Cross Examination',
      '12(2) CPC'
    )
  );

DO $$
BEGIN
  IF to_regclass('public.past_cases') IS NOT NULL THEN
    ALTER TABLE public.past_cases
      DROP CONSTRAINT IF EXISTS past_cases_case_for_check;

    ALTER TABLE public.past_cases
      ADD CONSTRAINT past_cases_case_for_check CHECK (
        case_for IS NULL OR case_for IN (
          'Reply',
          'Notice',
          'Argument',
          'Proclamation',
          'Evidence Plaintiff',
          'Evidence Defendant',
          'Cross Examination',
          '12(2) CPC'
        )
      );
  END IF;
END $$;
