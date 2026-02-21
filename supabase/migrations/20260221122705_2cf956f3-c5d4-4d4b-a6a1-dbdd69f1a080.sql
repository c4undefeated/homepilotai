
-- Add new application pipeline stages
ALTER TYPE public.application_status ADD VALUE IF NOT EXISTS 'contacted';
ALTER TYPE public.application_status ADD VALUE IF NOT EXISTS 'tour_requested';

-- Create property_contacts table
CREATE TABLE public.property_contacts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_name TEXT NOT NULL,
  property_address TEXT,
  property_city TEXT,
  property_state TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  property_website TEXT,
  contact_form_url TEXT,
  verified BOOLEAN NOT NULL DEFAULT false,
  source TEXT NOT NULL DEFAULT 'manual',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_updated TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.property_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage property contacts"
  ON public.property_contacts FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Support can view property contacts"
  ON public.property_contacts FOR SELECT
  USING (has_role(auth.uid(), 'support'::app_role));

CREATE POLICY "Support can update property contacts"
  ON public.property_contacts FOR UPDATE
  USING (has_role(auth.uid(), 'support'::app_role));

CREATE POLICY "Support can insert property contacts"
  ON public.property_contacts FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'support'::app_role));

CREATE POLICY "Authenticated users can view property contacts"
  ON public.property_contacts FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- Create inquiries table
CREATE TABLE public.inquiries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  property_contact_id UUID REFERENCES public.property_contacts(id),
  property_name TEXT NOT NULL,
  property_address TEXT,
  inquiry_type TEXT NOT NULL DEFAULT 'availability',
  message_content TEXT,
  tour_type TEXT,
  tour_date DATE,
  tour_time TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  contact_status TEXT NOT NULL DEFAULT 'no_contact',
  contact_email_used TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  admin_notes TEXT
);

ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own inquiries"
  ON public.inquiries FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own inquiries"
  ON public.inquiries FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage all inquiries"
  ON public.inquiries FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Support can view all inquiries"
  ON public.inquiries FOR SELECT
  USING (has_role(auth.uid(), 'support'::app_role));

CREATE POLICY "Support can update inquiries"
  ON public.inquiries FOR UPDATE
  USING (has_role(auth.uid(), 'support'::app_role));

CREATE TRIGGER update_property_contacts_updated_at
  BEFORE UPDATE ON public.property_contacts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
