
-- Add safety score columns to properties_enriched
ALTER TABLE public.properties_enriched
  ADD COLUMN IF NOT EXISTS safety_score numeric,
  ADD COLUMN IF NOT EXISTS safety_label text,
  ADD COLUMN IF NOT EXISTS safety_last_updated timestamp with time zone,
  ADD COLUMN IF NOT EXISTS safety_override boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS safety_override_value numeric;

-- Create index for future filtering by safety_score
CREATE INDEX IF NOT EXISTS idx_properties_enriched_safety_score ON public.properties_enriched (safety_score);
