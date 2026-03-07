-- Newsletter / digest / email preference system
--
-- email_preferences    — per-user opt-in/out toggles
-- newsletter_campaigns — marketing email content (draft → scheduled → sent)
-- newsletter_sends     — tracks who received each campaign

-- ── email_preferences ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.email_preferences (
  user_id                      UUID    PRIMARY KEY
    REFERENCES auth.users(id) ON DELETE CASCADE,
  saved_search_alerts_enabled  BOOLEAN NOT NULL DEFAULT true,
  newsletter_enabled           BOOLEAN NOT NULL DEFAULT true,
  marketing_enabled            BOOLEAN NOT NULL DEFAULT true,
  digest_frequency             TEXT    NOT NULL DEFAULT 'weekly'
    CHECK (digest_frequency IN ('weekly', 'biweekly', 'never'))
);

-- RLS: users manage only their own preferences
ALTER TABLE public.email_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own email preferences"
  ON public.email_preferences
  FOR ALL
  USING  (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Auto-create a default row for every new user
CREATE OR REPLACE FUNCTION public.create_default_email_preferences()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.email_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_new_user_email_prefs
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.create_default_email_preferences();

-- ── newsletter_campaigns ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.newsletter_campaigns (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  title          TEXT        NOT NULL,
  subject        TEXT        NOT NULL,
  body_html      TEXT        NOT NULL,
  status         TEXT        NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'scheduled', 'sent')),
  scheduled_for  TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS: admins manage, authenticated users have no direct access
ALTER TABLE public.newsletter_campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage newsletter campaigns"
  ON public.newsletter_campaigns
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- ── newsletter_sends ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.newsletter_sends (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id    UUID        NOT NULL
    REFERENCES public.newsletter_campaigns(id) ON DELETE CASCADE,
  user_id        UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sent_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  status         TEXT        NOT NULL DEFAULT 'sent'
    CHECK (status IN ('sent', 'bounced', 'unsubscribed')),
  UNIQUE (campaign_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_ns_campaign_id
  ON public.newsletter_sends (campaign_id);

CREATE INDEX IF NOT EXISTS idx_ns_user_id
  ON public.newsletter_sends (user_id);

-- RLS: admins manage sends; users can read their own
ALTER TABLE public.newsletter_sends ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own newsletter sends"
  ON public.newsletter_sends
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage newsletter sends"
  ON public.newsletter_sends
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );
