-- ===================================================
-- AASAANOP - Payout Accounts & RLS Refinement
-- ===================================================

-- 1. Payout Accounts for Bank Details
CREATE TABLE IF NOT EXISTS public.payout_accounts (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    entity_id UUID NOT NULL,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('hospital', 'clinic')),
    bank_name TEXT NOT NULL,
    account_number_encrypted TEXT NOT NULL,
    ifsc_code TEXT NOT NULL,
    is_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(entity_id, entity_type)
);

-- RLS for Payout Accounts
ALTER TABLE public.payout_accounts ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Entities view own payout accounts" ON public.payout_accounts;
    CREATE POLICY "Entities view own payout accounts" ON public.payout_accounts 
    FOR SELECT USING (
        (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = entity_id OR 
        (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = entity_id
    );

    DROP POLICY IF EXISTS "Entities manage own payout accounts" ON public.payout_accounts;
    CREATE POLICY "Entities manage own payout accounts" ON public.payout_accounts 
    FOR ALL USING (
        (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = entity_id OR 
        (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = entity_id
    );
END $$;

-- 2. Refine Payout Requests RLS
DO $$ BEGIN
    DROP POLICY IF EXISTS "Entities manage own payouts" ON public.payout_requests;
    CREATE POLICY "Entities manage own payouts" ON public.payout_requests 
    FOR ALL USING (
        (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = entity_id OR 
        (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = entity_id
    );
END $$;

-- 3. Refine Referrals RLS
DO $$ BEGIN
    DROP POLICY IF EXISTS "Doctors manage own referrals" ON public.referrals;
    CREATE POLICY "Doctors manage own referrals" ON public.referrals 
    FOR ALL USING (
        (auth.jwt() -> 'user_metadata' ->> 'doctor_id')::uuid = referrer_doctor_id
    );

    DROP POLICY IF EXISTS "Hospitals view incoming referrals" ON public.referrals;
    CREATE POLICY "Hospitals view incoming referrals" ON public.referrals 
    FOR SELECT USING (
        (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = target_hospital_id
    );
END $$;
