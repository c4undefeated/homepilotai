-- Create rental_profiles table
-- One row per user (user_id is the PK), upserted on save

CREATE TABLE IF NOT EXISTS public.rental_profiles (
  user_id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Personal Info
  full_name          TEXT,
  phone              TEXT,
  email              TEXT,
  date_of_birth      TEXT,

  -- Employment / Income
  employer_name      TEXT,
  job_title          TEXT,
  monthly_income     NUMERIC(10, 2),
  employment_type    TEXT,
  employer_phone     TEXT,
  employer_address   TEXT,

  -- Rental History
  current_address        TEXT,
  current_landlord_name  TEXT,
  current_landlord_phone TEXT,
  current_landlord_email TEXT,
  monthly_rent           NUMERIC(10, 2),
  move_in_date           TEXT,
  reason_for_leaving     TEXT,
  previous_address       TEXT,
  previous_landlord_name  TEXT,
  previous_landlord_phone TEXT,

  -- References
  reference1_name         TEXT,
  reference1_phone        TEXT,
  reference1_email        TEXT,
  reference1_relationship TEXT,
  reference2_name         TEXT,
  reference2_phone        TEXT,
  reference2_email        TEXT,
  reference2_relationship TEXT,

  -- Metadata
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Row-Level Security
ALTER TABLE public.rental_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "rental_profiles_select_own"
  ON public.rental_profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "rental_profiles_insert_own"
  ON public.rental_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "rental_profiles_update_own"
  ON public.rental_profiles FOR UPDATE
  USING (auth.uid() = user_id);

-- Auto-update updated_at on every row change
CREATE OR REPLACE FUNCTION public.set_rental_profiles_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER rental_profiles_updated_at
  BEFORE UPDATE ON public.rental_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_rental_profiles_updated_at();
