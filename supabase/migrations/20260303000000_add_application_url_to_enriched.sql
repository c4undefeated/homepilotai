-- Add application_url column to properties_enriched table
ALTER TABLE public.properties_enriched
  ADD COLUMN IF NOT EXISTS application_url text;
