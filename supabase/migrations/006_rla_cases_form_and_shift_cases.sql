-- ============================================================================
-- REHMAT LAW ASSOCIATES — ALIGN RLA_CASES WITH NEW RLA CASE FORM & SHIFT CASES
-- Migration: 006_rla_cases_form_and_shift_cases.sql
-- 1. Updates public.rla_cases to support all new case diary form fields
--    (auto serial_number, split party names, court dropdown, location,
--    previous/current/next hearing dates, case_for, category, year, summary,
--    outcome, PDF attachment, and visibility) with no mandatory constraints.
-- 2. Shifts all existing user-entered cases from public.past_cases into
--    public.rla_cases in original serial order.
-- ============================================================================

-- 1. Relax legacy strict constraints on public.rla_cases
ALTER TABLE public.rla_cases
  DROP CONSTRAINT IF EXISTS uq_rla_cases_identifier,
  DROP CONSTRAINT IF EXISTS rla_cases_case_number_check,
  DROP CONSTRAINT IF EXISTS rla_cases_case_year_check,
  DROP CONSTRAINT IF EXISTS rla_cases_court_code_check,
  DROP CONSTRAINT IF EXISTS rla_cases_court_name_check;

ALTER TABLE public.rla_cases
  ALTER COLUMN court_code DROP NOT NULL,
  ALTER COLUMN court_name DROP NOT NULL,
  ALTER COLUMN case_number DROP NOT NULL,
  ALTER COLUMN case_year DROP NOT NULL,
  ALTER COLUMN case_title SET DEFAULT '';

-- Convert next_hearing_date from TEXT to DATE safely
ALTER TABLE public.rla_cases
  ALTER COLUMN next_hearing_date TYPE DATE
  USING CASE
    WHEN next_hearing_date ~ '^\d{4}-\d{2}-\d{2}$' THEN next_hearing_date::DATE
    ELSE NULL
  END;

-- 2. Add full case diary & attachment columns to public.rla_cases
ALTER TABLE public.rla_cases
  ADD COLUMN IF NOT EXISTS serial_number BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  ADD COLUMN IF NOT EXISTS petitioner_name TEXT CHECK (petitioner_name IS NULL OR char_length(petitioner_name) <= 150),
  ADD COLUMN IF NOT EXISTS respondent_name TEXT CHECK (respondent_name IS NULL OR char_length(respondent_name) <= 150),
  ADD COLUMN IF NOT EXISTS location TEXT CHECK (location IS NULL OR char_length(location) <= 200),
  ADD COLUMN IF NOT EXISTS previous_hearing_date DATE,
  ADD COLUMN IF NOT EXISTS current_hearing_date DATE,
  ADD COLUMN IF NOT EXISTS case_for TEXT CHECK (case_for IS NULL OR case_for IN ('Reply', 'Notice', 'Argument')),
  ADD COLUMN IF NOT EXISTS category TEXT CHECK (category IS NULL OR char_length(category) <= 120),
  ADD COLUMN IF NOT EXISTS year TEXT CHECK (year IS NULL OR year ~ '^\d{4}$'),
  ADD COLUMN IF NOT EXISTS summary TEXT CHECK (summary IS NULL OR char_length(summary) <= 4000),
  ADD COLUMN IF NOT EXISTS outcome TEXT CHECK (outcome IS NULL OR char_length(outcome) <= 500),
  ADD COLUMN IF NOT EXISTS pdf_url TEXT,
  ADD COLUMN IF NOT EXISTS pdf_storage_path TEXT,
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE public.rla_cases
  DROP CONSTRAINT IF EXISTS rla_cases_case_title_check;

ALTER TABLE public.rla_cases
  ADD CONSTRAINT rla_cases_case_title_check
  CHECK (case_title IS NULL OR char_length(case_title) <= 300);

CREATE UNIQUE INDEX IF NOT EXISTS idx_rla_cases_serial_number
  ON public.rla_cases (serial_number);

CREATE INDEX IF NOT EXISTS idx_rla_cases_case_for
  ON public.rla_cases (case_for);

CREATE INDEX IF NOT EXISTS idx_rla_cases_next_hearing_date
  ON public.rla_cases (next_hearing_date);

-- 3. Atomically shift all existing cases added via Add Case (past_cases) into rla_cases
WITH moved AS (
  DELETE FROM public.past_cases
  RETURNING
    case_number,
    case_title,
    petitioner_name,
    respondent_name,
    court_name,
    location,
    previous_hearing_date,
    current_hearing_date,
    next_hearing_date,
    case_for,
    category,
    year,
    summary,
    outcome,
    pdf_url,
    pdf_storage_path,
    is_published,
    created_by,
    created_at,
    updated_at,
    serial_number AS old_serial
)
INSERT INTO public.rla_cases (
  case_number,
  case_year,
  year,
  case_title,
  petitioner_name,
  respondent_name,
  petitioner_vs_respondent,
  court_name,
  location,
  previous_hearing_date,
  current_hearing_date,
  next_hearing_date,
  case_for,
  category,
  summary,
  outcome,
  pdf_url,
  pdf_storage_path,
  is_published,
  source_type,
  created_by,
  updated_by,
  created_at,
  updated_at
)
SELECT
  m.case_number,
  m.year,
  m.year,
  COALESCE(m.case_title, ''),
  m.petitioner_name,
  m.respondent_name,
  NULLIF(m.case_title, ''),
  m.court_name,
  m.location,
  m.previous_hearing_date,
  m.current_hearing_date,
  m.next_hearing_date,
  m.case_for,
  m.category,
  m.summary,
  m.outcome,
  m.pdf_url,
  m.pdf_storage_path,
  m.is_published,
  'manual',
  m.created_by,
  m.created_by,
  m.created_at,
  m.updated_at
FROM moved m
ORDER BY m.old_serial ASC, m.created_at ASC;

-- Reset past_cases identity sequence cleanly if empty
SELECT setval(
  pg_get_serial_sequence('public.past_cases', 'serial_number'),
  COALESCE((SELECT MAX(serial_number) FROM public.past_cases), 1),
  EXISTS (SELECT 1 FROM public.past_cases)
);
