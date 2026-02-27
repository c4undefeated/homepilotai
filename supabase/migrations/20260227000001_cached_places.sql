-- cached_places: persistent DB-level cache for Google Place Details
--
-- Purpose: Avoid re-fetching Google Place Details API for places that were
-- recently looked up. Each place is keyed by place_id (Google's stable ID).
-- Edge functions check this table before calling Google API; cache expires
-- after 30 days so data stays reasonably fresh.
--
-- This is the primary Google API cost-reduction mechanism.

CREATE TABLE IF NOT EXISTS public.cached_places (
  place_id            TEXT        PRIMARY KEY,
  name                TEXT        NOT NULL,
  formatted_address   TEXT,
  vicinity            TEXT,
  lat                 NUMERIC(10, 7) NOT NULL,
  lng                 NUMERIC(10, 7) NOT NULL,
  rating              NUMERIC(3, 1),
  user_ratings_total  INTEGER,
  -- Place Details fields (only available after a Details API call)
  phone               TEXT,
  website             TEXT,
  opening_hours       JSONB,        -- weekday_text string array
  photo_references    JSONB,        -- array of photo_reference strings (no API key embedded)
  -- Cache management
  last_fetched        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for fast staleness checks
CREATE INDEX IF NOT EXISTS idx_cached_places_last_fetched
  ON public.cached_places (last_fetched);

-- Index for approximate geo-proximity queries (future use)
CREATE INDEX IF NOT EXISTS idx_cached_places_lat_lng
  ON public.cached_places (lat, lng);

-- Enable RLS — this table is accessed exclusively via service-role edge
-- functions. No authenticated-user policies are added intentionally.
ALTER TABLE public.cached_places ENABLE ROW LEVEL SECURITY;
