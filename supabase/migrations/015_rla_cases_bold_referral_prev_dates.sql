-- ============================================================================
-- REHMAT LAW ASSOCIATES — RLA CASES: PARTY BOLD FLAGS, REFERRED BY & MULTIPLE
--                         PREVIOUS DATES OF HEARING
-- Migration: 015_rla_cases_bold_referral_prev_dates.sql
-- 1. Adds petitioner_bold and respondent_bold boolean flags so whichever party
--    checkbox is ticked renders bold in the docket, preview, prints, & tracker.
-- 2. Adds referred_by_name and referred_by_phone columns for referral tracking
--    (kept private from anonymous PostgREST reads via column-level grants).
-- 3. Adds previous_hearing_dates (DATE[]) with GIN index to support multiple
--    previous hearing dates per case, backfilled from previous_hearing_date.
-- ============================================================================

ALTER TABLE public.rla_cases
  ADD COLUMN IF NOT EXISTS petitioner_bold BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS respondent_bold BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS referred_by_name TEXT,
  ADD COLUMN IF NOT EXISTS referred_by_phone TEXT,
  ADD COLUMN IF NOT EXISTS previous_hearing_dates DATE[] NOT NULL DEFAULT '{}'::DATE[];

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'rla_cases_referred_by_name_check'
      AND conrelid = 'public.rla_cases'::regclass
  ) THEN
    ALTER TABLE public.rla_cases
      ADD CONSTRAINT rla_cases_referred_by_name_check
      CHECK (referred_by_name IS NULL OR char_length(referred_by_name) <= 160);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'rla_cases_referred_by_phone_check'
      AND conrelid = 'public.rla_cases'::regclass
  ) THEN
    ALTER TABLE public.rla_cases
      ADD CONSTRAINT rla_cases_referred_by_phone_check
      CHECK (referred_by_phone IS NULL OR char_length(referred_by_phone) <= 40);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'rla_cases_previous_hearing_dates_len_check'
      AND conrelid = 'public.rla_cases'::regclass
  ) THEN
    ALTER TABLE public.rla_cases
      ADD CONSTRAINT rla_cases_previous_hearing_dates_len_check
      CHECK (cardinality(previous_hearing_dates) <= 200);
  END IF;
END $$;

-- Backfill existing single previous_hearing_date values into previous_hearing_dates
UPDATE public.rla_cases
SET previous_hearing_dates = ARRAY[previous_hearing_date]
WHERE previous_hearing_date IS NOT NULL
  AND cardinality(previous_hearing_dates) = 0;

CREATE INDEX IF NOT EXISTS idx_rla_cases_previous_hearing_dates
  ON public.rla_cases USING GIN (previous_hearing_dates);

-- Restrict anonymous PostgREST reads so internal referral PII is never exposed publicly
REVOKE SELECT ON public.rla_cases FROM anon;
GRANT SELECT (
  id,
  serial_number,
  court_code,
  court_name,
  case_number,
  case_year,
  year,
  case_title,
  petitioner_name,
  respondent_name,
  petitioner_bold,
  respondent_bold,
  petitioner_vs_respondent,
  location,
  previous_hearing_date,
  previous_hearing_dates,
  current_hearing_date,
  next_hearing_date,
  case_for,
  category,
  summary,
  outcome,
  pdf_url,
  pdf_storage_path,
  is_published,
  bench_judge,
  case_status,
  source_type,
  source_portal_url,
  clerk_notes,
  last_synced_at,
  created_at,
  updated_at
) ON public.rla_cases TO anon;
