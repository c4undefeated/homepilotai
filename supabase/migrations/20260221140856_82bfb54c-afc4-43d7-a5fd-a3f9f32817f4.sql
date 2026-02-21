
-- Add place_id column to property_contacts for Google Places mapping
ALTER TABLE public.property_contacts ADD COLUMN IF NOT EXISTS place_id text;

-- Add index for quick lookup by place_id
CREATE INDEX IF NOT EXISTS idx_property_contacts_place_id ON public.property_contacts (place_id);

-- Allow authenticated users to insert property contacts (for crowdsourced email submissions)
CREATE POLICY "Authenticated users can insert property contacts"
  ON public.property_contacts
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);
