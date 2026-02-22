
-- Add Lemon Squeezy columns to profiles (replace Paddle)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS lemonsqueezy_customer_id text,
  ADD COLUMN IF NOT EXISTS lemonsqueezy_subscription_id text,
  ADD COLUMN IF NOT EXISTS current_period_end timestamptz,
  ADD COLUMN IF NOT EXISTS pro_since timestamptz;

-- Drop old Paddle columns
ALTER TABLE public.profiles
  DROP COLUMN IF EXISTS paddle_customer_id,
  DROP COLUMN IF EXISTS paddle_subscription_id;

-- Create billing_events table
CREATE TABLE IF NOT EXISTS public.billing_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  event_type text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  processed boolean NOT NULL DEFAULT false,
  user_id uuid,
  subscription_id text,
  customer_id text
);

ALTER TABLE public.billing_events ENABLE ROW LEVEL SECURITY;

-- Only admins can view billing events
CREATE POLICY "Admins can manage billing events"
  ON public.billing_events FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- Service role inserts via webhook (no user context), so allow insert for service role
-- The edge function uses service_role key which bypasses RLS
