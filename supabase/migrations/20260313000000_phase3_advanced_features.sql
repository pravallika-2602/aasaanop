-- ===================================================
-- AASAANOP - Phase 3 Advanced Features
-- e-Rx, Queue Tracking, Referrals, Payouts
-- ===================================================

-- 1. Optimization: Missing Indices
CREATE INDEX IF NOT EXISTS idx_bookings_hospital_id ON public.bookings(hospital_id);
CREATE INDEX IF NOT EXISTS idx_bookings_patient_id ON public.bookings(patient_id);
CREATE INDEX IF NOT EXISTS idx_bookings_slot_id ON public.bookings(slot_id);
CREATE INDEX IF NOT EXISTS idx_wallets_entity_id_type ON public.wallets(entity_id, entity_type);

-- 2. Electronic Prescriptions (e-Rx) extension
-- We use a dedicated table for structured medication data
CREATE TABLE IF NOT EXISTS public.prescriptions (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    booking_id UUID REFERENCES public.bookings(id),
    patient_id UUID NOT NULL REFERENCES public.patients(id),
    doctor_id UUID NOT NULL REFERENCES public.doctors(id),
    hospital_id UUID REFERENCES public.hospitals(id),
    diagnosis TEXT,
    vitals JSONB DEFAULT '{}'::jsonb, -- {bp: "120/80", weight: "70kg", etc}
    medications JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of {name, dosage, freq, duration, instructions}
    notes TEXT,
    is_delivered BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 3. Live Queue Tracking
-- Add queue status to bookings
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'queue_status') THEN
        CREATE TYPE public.queue_status AS ENUM ('scheduled', 'arrived', 'in_consultation', 'completed', 'cancelled');
    END IF;
END $$;

ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS queue_status public.queue_status DEFAULT 'scheduled';
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS token_number INTEGER; -- Token for the day

-- 4. Referral Management
CREATE TABLE IF NOT EXISTS public.referrals (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    referrer_doctor_id UUID NOT NULL REFERENCES public.doctors(id),
    source_hospital_id UUID NOT NULL REFERENCES public.hospitals(id),
    target_hospital_id UUID NOT NULL REFERENCES public.hospitals(id), -- Usually a Diagnostic Center
    patient_id UUID NOT NULL REFERENCES public.patients(id),
    service_requested TEXT, -- e.g. "MRI Brain", "Blood Test"
    status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'expired')) DEFAULT 'pending',
    commission_settled BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 5. Advanced Revenue Payouts
CREATE TABLE IF NOT EXISTS public.payout_accounts (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    entity_id UUID NOT NULL, 
    entity_type TEXT NOT NULL CHECK (entity_type IN ('hospital', 'clinic')),
    bank_name TEXT NOT NULL,
    account_number_encrypted TEXT NOT NULL,
    ifsc_code TEXT NOT NULL,
    is_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(entity_id, entity_type)
);

CREATE TABLE IF NOT EXISTS public.payout_requests (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    wallet_id UUID NOT NULL REFERENCES public.wallets(id),
    amount DECIMAL(12, 2) NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pending', 'processed', 'failed', 'cancelled')) DEFAULT 'pending',
    processed_at TIMESTAMP WITH TIME ZONE,
    transaction_ref TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.payout_requests ADD COLUMN IF NOT EXISTS wallet_id UUID REFERENCES public.wallets(id);

-- 6. RLS Policies
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payout_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payout_requests ENABLE ROW LEVEL SECURITY;

-- Patients see their own prescriptions
DROP POLICY IF EXISTS "Patients view own prescriptions" ON public.prescriptions;
CREATE POLICY "Patients view own prescriptions" ON public.prescriptions
    FOR SELECT USING (auth.uid() = patient_id);

-- Doctors manage their prescriptions
DROP POLICY IF EXISTS "Doctors manage own prescriptions" ON public.prescriptions;
CREATE POLICY "Doctors manage own prescriptions" ON public.prescriptions
    FOR ALL USING (
        (auth.jwt() -> 'user_metadata' ->> 'doctor_id')::uuid = doctor_id
    );

-- Referral visibility
DROP POLICY IF EXISTS "Referral parties see referrals" ON public.referrals;
CREATE POLICY "Referral parties see referrals" ON public.referrals
    FOR SELECT USING (
        (auth.jwt() -> 'user_metadata' ->> 'doctor_id')::uuid = referrer_doctor_id
        OR
        (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid IN (source_hospital_id, target_hospital_id)
    );

-- Payout Security
DROP POLICY IF EXISTS "Entity admins manage payout accounts" ON public.payout_accounts;
CREATE POLICY "Entity admins manage payout accounts" ON public.payout_accounts
    FOR ALL USING (
        (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = entity_id
        OR
        (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = entity_id
    );

DROP POLICY IF EXISTS "Entity admins manage payout requests" ON public.payout_requests;
CREATE POLICY "Entity admins manage payout requests" ON public.payout_requests
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.wallets w 
            WHERE w.id = wallet_id 
            AND (
                (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = w.entity_id
                OR
                (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = w.entity_id
            )
        )
    );
