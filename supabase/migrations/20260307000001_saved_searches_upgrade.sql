-- saved_searches upgrade: structured params + alert tracking fields
--
-- Adds:
--   search_params     JSONB  — structured search parameters for re-running
--   alert_frequency   TEXT   — 'daily' | 'weekly' | 'instant'
--   last_checked_at   TIMESTAMPTZ — when alert engine last ran this search
--
-- Backward compatibility: existing rows keep their flat columns.
-- New rows must always populate search_params.
-- Alert engine falls back to search_query when search_params is NULL.

ALTER TABLE public.saved_searches
  ADD COLUMN IF NOT EXISTS search_params    JSONB,
  ADD COLUMN IF NOT EXISTS alert_frequency  TEXT NOT NULL DEFAULT 'weekly'
    CHECK (alert_frequency IN ('daily', 'instant', 'weekly')),
  ADD COLUMN IF NOT EXISTS last_checked_at  TIMESTAMPTZ;

-- Index for cost-efficient alert scheduling
CREATE INDEX IF NOT EXISTS idx_saved_searches_last_checked
  ON public.saved_searches (last_checked_at);
