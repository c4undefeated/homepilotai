
-- Properties Enriched table (admin-managed data tied to Google place_id)
CREATE TABLE public.properties_enriched (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  place_id text NOT NULL UNIQUE,
  leasing_email text,
  secondary_email text,
  contact_name text,
  contact_phone_override text,
  contact_notes text,
  verified_email boolean NOT NULL DEFAULT false,
  internal_tags text[] DEFAULT '{}',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Property Floorplans table
CREATE TABLE public.property_floorplans (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  place_id text NOT NULL,
  label text NOT NULL,
  beds integer,
  baths numeric,
  sqft_min integer,
  sqft_max integer,
  rent_min integer,
  rent_max integer,
  url text NOT NULL,
  is_all_floorplans boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX idx_property_floorplans_place_id ON public.property_floorplans(place_id);
CREATE INDEX idx_properties_enriched_place_id ON public.properties_enriched(place_id);

-- Enable RLS
ALTER TABLE public.properties_enriched ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_floorplans ENABLE ROW LEVEL SECURITY;

-- RLS for properties_enriched: Admin full access, authenticated read
CREATE POLICY "Admins can manage enriched properties"
  ON public.properties_enriched FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated users can view enriched properties"
  ON public.properties_enriched FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- RLS for property_floorplans: Admin full access, authenticated read
CREATE POLICY "Admins can manage floorplans"
  ON public.property_floorplans FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated users can view active floorplans"
  ON public.property_floorplans FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- Trigger for updated_at on properties_enriched
CREATE TRIGGER update_properties_enriched_updated_at
  BEFORE UPDATE ON public.properties_enriched
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
