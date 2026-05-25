-- ===================================================
-- AASAANOP - Marketplace Visibility & Subscriptions
-- ===================================================

-- 1. Doctors Table Enhancements
ALTER TABLE public.doctors 
  ADD COLUMN IF NOT EXISTS marketplace_visible BOOLEAN NOT NULL DEFAULT true;

-- 2. Clinic Subscriptions Enhancements
-- Adjusting to match the requested doctor-link and naming conventions
ALTER TABLE public.clinic_subscriptions 
  ADD COLUMN IF NOT EXISTS doctor_id UUID REFERENCES public.doctors(id),
  ADD COLUMN IF NOT EXISTS current_period_end TIMESTAMP WITH TIME ZONE;

-- Backfill current_period_end from expires_at if NULL
UPDATE public.clinic_subscriptions 
SET current_period_end = expires_at 
WHERE current_period_end IS NULL;

-- 3. Update enforcement function to use new column if it exists
CREATE OR REPLACE FUNCTION public.enforce_subscription_marketplace()
RETURNS void AS $$
BEGIN
    -- Disable Clinic Marketplace if clinic subscription expired
    UPDATE public.clinics c
    SET is_marketplace_active = false
    FROM public.clinic_subscriptions s
    WHERE c.id = s.clinic_id
      AND (s.current_period_end < now() OR s.expires_at < now()) 
      AND c.is_marketplace_active = true;
      
    -- Also hide all doctors for that clinic if subscription expired
    UPDATE public.doctors d
    SET marketplace_visible = false
    FROM public.clinic_subscriptions s
    WHERE d.hospital_id = s.clinic_id
      AND (s.current_period_end < now() OR s.expires_at < now())
      AND d.marketplace_visible = true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
