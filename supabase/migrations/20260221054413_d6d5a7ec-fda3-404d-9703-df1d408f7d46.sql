
-- Add signed_lease to application_status enum
ALTER TYPE public.application_status ADD VALUE IF NOT EXISTS 'signed_lease';

-- Add columns to saved_homes for favorites upgrade
ALTER TABLE public.saved_homes ADD COLUMN IF NOT EXISTS personal_notes text;
ALTER TABLE public.saved_homes ADD COLUMN IF NOT EXISTS pros text[];
ALTER TABLE public.saved_homes ADD COLUMN IF NOT EXISTS cons text[];
ALTER TABLE public.saved_homes ADD COLUMN IF NOT EXISTS rating integer;
ALTER TABLE public.saved_homes ADD COLUMN IF NOT EXISTS compare_selected boolean DEFAULT false;

-- Add tour columns to applications
ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS tour_notes text;
ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS tour_reminder boolean DEFAULT false;

-- Add journey_stage to profiles for progression tracking
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS journey_stage text DEFAULT 'searching';
