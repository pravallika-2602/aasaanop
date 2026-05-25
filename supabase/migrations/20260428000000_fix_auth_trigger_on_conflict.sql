-- Fix handle_new_auth_user: ON CONFLICT (phone) requires UNIQUE (phone) alone,
-- but patients only has UNIQUE (clinic_id, phone). This caused GoTrue to fail
-- with "no unique constraint matching ON CONFLICT specification" on every
-- createUser call, returning a 500 from verify-otp.
-- Fix: use ON CONFLICT (id) DO NOTHING instead.
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.patients (id, phone, name)
  VALUES (
    NEW.id,
    COALESCE(NEW.phone, 'N/A'),
    COALESCE(NEW.raw_user_meta_data->>'name', NULL)
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;
