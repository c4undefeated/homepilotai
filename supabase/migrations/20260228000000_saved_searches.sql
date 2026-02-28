-- saved_searches: persist user search filters for alert notifications
--
-- Free users: 1 saved search max, weekly digest email
-- Pro users:  unlimited saved searches, hourly instant alerts
--
-- Alert scheduling: Supabase Dashboard → Edge Functions → check-saved-searches → Schedule
-- Recommended cron: "0 * * * *"  (every hour)
-- The edge function applies Free (168h) vs Pro (1h) frequency gating internally.

CREATE TABLE IF NOT EXISTS public.saved_searches (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  search_query        TEXT        NOT NULL,   -- raw query text, used to re-run search & for display
  city                TEXT,
  state               TEXT,
  max_budget          INTEGER,
  bedrooms            INTEGER,
  pet_friendly        BOOLEAN     NOT NULL DEFAULT false,
  commute_address     TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_alert_sent_at  TIMESTAMPTZ
);

-- Fast look-ups by owner
CREATE INDEX IF NOT EXISTS idx_saved_searches_user_id
  ON public.saved_searches (user_id);

-- Efficient scheduling queries (find searches due for an alert)
CREATE INDEX IF NOT EXISTS idx_saved_searches_last_alert
  ON public.saved_searches (last_alert_sent_at);

-- RLS: users see and manage only their own saved searches
ALTER TABLE public.saved_searches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own saved searches"
  ON public.saved_searches
  FOR ALL
  USING  (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
