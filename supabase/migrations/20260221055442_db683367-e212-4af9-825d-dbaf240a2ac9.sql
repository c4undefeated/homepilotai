
-- Add onboarding fields to profiles
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS onboarding_completed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS preferred_location text,
  ADD COLUMN IF NOT EXISTS budget_max numeric,
  ADD COLUMN IF NOT EXISTS beds_preference text,
  ADD COLUMN IF NOT EXISTS property_type_preferences text[],
  ADD COLUMN IF NOT EXISTS lifestyle_preferences text[];
