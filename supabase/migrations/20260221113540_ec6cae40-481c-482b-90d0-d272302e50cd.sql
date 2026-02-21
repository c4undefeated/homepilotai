
-- Add is_disabled column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_disabled boolean NOT NULL DEFAULT false;

-- Allow admins to update any profile (for disabling users)
CREATE POLICY "Admins can update all profiles"
ON public.profiles
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Allow support to view all profiles
CREATE POLICY "Support can view all profiles"
ON public.profiles
FOR SELECT
USING (public.has_role(auth.uid(), 'support'::app_role));

-- Allow support to update all profiles (for disabling users)
CREATE POLICY "Support can update all profiles"
ON public.profiles
FOR UPDATE
USING (public.has_role(auth.uid(), 'support'::app_role));

-- Allow support to view all roles
CREATE POLICY "Support can view all roles"
ON public.user_roles
FOR SELECT
USING (public.has_role(auth.uid(), 'support'::app_role));
