-- Alert infrastructure tables
--
-- saved_search_seen_listings  — deduplication: tracks which place_ids each
--                               saved search has already seen / alerted on
-- saved_search_alert_events   — audit log of every alert that was sent
-- in_app_notifications        — in-app notification inbox per user

-- ── saved_search_seen_listings ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.saved_search_seen_listings (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  saved_search_id   UUID        NOT NULL
    REFERENCES public.saved_searches(id) ON DELETE CASCADE,
  place_id          TEXT        NOT NULL,
  first_seen_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (saved_search_id, place_id)
);

CREATE INDEX IF NOT EXISTS idx_ssl_saved_search_id
  ON public.saved_search_seen_listings (saved_search_id);

CREATE INDEX IF NOT EXISTS idx_ssl_place_id
  ON public.saved_search_seen_listings (place_id);

-- RLS: users can only see their own via saved_search_id
ALTER TABLE public.saved_search_seen_listings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own seen listings"
  ON public.saved_search_seen_listings
  FOR SELECT
  USING (
    saved_search_id IN (
      SELECT id FROM public.saved_searches WHERE user_id = auth.uid()
    )
  );

-- Edge function (service role) bypasses RLS for writes

-- ── saved_search_alert_events ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.saved_search_alert_events (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  saved_search_id   UUID        NOT NULL
    REFERENCES public.saved_searches(id) ON DELETE CASCADE,
  user_id           UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  new_count         INTEGER     NOT NULL DEFAULT 0,
  listing_ids       JSONB       NOT NULL DEFAULT '[]'::jsonb,
  sent_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  delivery_type     TEXT        NOT NULL DEFAULT 'email'
    CHECK (delivery_type IN ('email', 'in_app'))
);

CREATE INDEX IF NOT EXISTS idx_ssae_saved_search_id
  ON public.saved_search_alert_events (saved_search_id);

CREATE INDEX IF NOT EXISTS idx_ssae_user_id
  ON public.saved_search_alert_events (user_id);

CREATE INDEX IF NOT EXISTS idx_ssae_sent_at
  ON public.saved_search_alert_events (sent_at);

-- RLS: users can read their own alert history
ALTER TABLE public.saved_search_alert_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own alert events"
  ON public.saved_search_alert_events
  FOR SELECT
  USING (auth.uid() = user_id);

-- ── in_app_notifications ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.in_app_notifications (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title             TEXT        NOT NULL,
  body              TEXT        NOT NULL,
  link              TEXT,
  read              BOOLEAN     NOT NULL DEFAULT false,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ian_user_id
  ON public.in_app_notifications (user_id, read, created_at DESC);

-- RLS: users see and manage only their own notifications
ALTER TABLE public.in_app_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own notifications"
  ON public.in_app_notifications
  FOR ALL
  USING  (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
