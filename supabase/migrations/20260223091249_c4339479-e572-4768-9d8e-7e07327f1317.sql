
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS net_income numeric NULL,
ADD COLUMN IF NOT EXISTS monthly_bills numeric NULL,
ADD COLUMN IF NOT EXISTS car_payment numeric NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS car_insurance numeric NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS recommended_max_rent numeric NULL;
