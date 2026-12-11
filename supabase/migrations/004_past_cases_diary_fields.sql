-- ============================================================================
-- REHMAT LAW ASSOCIATES — PAST CASES AUTO SERIAL, PARTIES, FOR & HEARING DATES
-- Migration: 004_past_cases_diary_fields.sql
-- Adds auto-incrementing serial_number, split party names (petitioner_name,
-- respondent_name), case_for dropdown ('Reply', 'Notice', 'Argument'),
-- previous/current/next hearing dates, and optional location to past_cases.
-- ============================================================================

ALTER TABLE public.past_cases
  ADD COLUMN IF NOT EXISTS serial_number BIGINT GENERATED ALWAYS AS IDENTITY NOT NULL,
  ADD COLUMN IF NOT EXISTS petitioner_name TEXT CHECK (petitioner_name IS NULL OR char_length(petitioner_name) <= 150),
  ADD COLUMN IF NOT EXISTS respondent_name TEXT CHECK (respondent_name IS NULL OR char_length(respondent_name) <= 150),
  ADD COLUMN IF NOT EXISTS case_for TEXT CHECK (case_for IS NULL OR case_for IN ('Reply', 'Notice', 'Argument')),
  ADD COLUMN IF NOT EXISTS previous_hearing_date DATE,
  ADD COLUMN IF NOT EXISTS current_hearing_date DATE,
  ADD COLUMN IF NOT EXISTS next_hearing_date DATE,
  ADD COLUMN IF NOT EXISTS location TEXT CHECK (location IS NULL OR char_length(location) <= 200);

-- Backfill petitioner_name & respondent_name for existing rows containing V/s / VS
UPDATE public.past_cases
SET
  petitioner_name = trim((regexp_match(case_title, '^\s*(.+?)\s+(?:v/s\.?|vs\.?|versus)\s+(.+?)\s*$', 'i'))[1]),
  respondent_name = trim((regexp_match(case_title, '^\s*(.+?)\s+(?:v/s\.?|vs\.?|versus)\s+(.+?)\s*$', 'i'))[2])
WHERE petitioner_name IS NULL
  AND respondent_name IS NULL
  AND case_title ~* '^\s*.+?\s+(?:v/s\.?|vs\.?|versus)\s+.+?\s*$';

CREATE UNIQUE INDEX IF NOT EXISTS idx_past_cases_serial_number
  ON public.past_cases (serial_number);

CREATE INDEX IF NOT EXISTS idx_past_cases_case_for
  ON public.past_cases (case_for);

CREATE INDEX IF NOT EXISTS idx_past_cases_next_hearing_date
  ON public.past_cases (next_hearing_date);
