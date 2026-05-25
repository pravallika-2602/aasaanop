-- ===================================================
-- AASAANOP Wave 5: Diagnostic Subscription & Final Cleanup
-- ===================================================

-- 1. Diagnostic Subscription Table
CREATE TABLE IF NOT EXISTS public.diagnostic_subscriptions (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    center_id UUID NOT NULL REFERENCES public.diagnostic_centers(id) ON DELETE CASCADE,
    plan_tier TEXT NOT NULL DEFAULT 'Standard',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled', 'pending')),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now() + interval '1 month',
    auto_renew BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(center_id)
);

ALTER TABLE public.diagnostic_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Centers view own subscriptions" ON public.diagnostic_subscriptions
    FOR SELECT USING (
        ((auth.jwt() -> 'user_metadata' ->> 'role') = 'hospital' AND (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = center_id)
        OR
        ((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin')
    );

-- 2. Update Enforcement Function to include Diagnostics
CREATE OR REPLACE FUNCTION public.enforce_subscription_marketplace()
RETURNS void AS $$
BEGIN
    -- [HOSPITALS]
    UPDATE public.hospitals h
    SET is_marketplace_active = false
    FROM public.hospital_subscriptions s
    WHERE h.id = s.hospital_id 
      AND s.expires_at < now() 
      AND h.is_marketplace_active = true;

    -- [CLINICS]
    UPDATE public.clinics c
    SET is_marketplace_active = false
    FROM public.clinic_subscriptions s
    WHERE c.id = s.clinic_id
      AND s.expires_at < now() 
      AND c.is_marketplace_active = true;
      
    -- [DIAGNOSTICS]
    UPDATE public.diagnostic_centers d
    SET is_marketplace_active = false
    FROM public.diagnostic_subscriptions s
    WHERE d.id = s.center_id
      AND s.expires_at < now() 
      AND d.is_marketplace_active = true;

    -- Update subscription status to 'expired'
    UPDATE public.hospital_subscriptions SET status = 'expired' WHERE expires_at < now() AND status = 'active';
    UPDATE public.clinic_subscriptions SET status = 'expired' WHERE expires_at < now() AND status = 'active';
    UPDATE public.diagnostic_subscriptions SET status = 'expired' WHERE expires_at < now() AND status = 'active';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
