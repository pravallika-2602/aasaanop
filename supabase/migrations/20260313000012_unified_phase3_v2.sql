-- ===================================================
-- AASAANOP - Unified Architecture Fix & Advanced Features
-- ===================================================

-- 1. FIX: Harmonize Wallets Table
-- If wallets table exists with patient_id, we evolve it to the unified polymorphic model
DO $$ 
BEGIN 
    -- Add entity_id and entity_type if they don't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wallets' AND column_name = 'entity_id') THEN
        ALTER TABLE public.wallets ADD COLUMN entity_id UUID;
        ALTER TABLE public.wallets ADD COLUMN entity_type TEXT CHECK (entity_type IN ('hospital', 'clinic', 'patient'));
        
        -- Migrate existing patient data
        UPDATE public.wallets SET entity_id = patient_id, entity_type = 'patient' WHERE patient_id IS NOT NULL;
        
        -- Make columns mandatory for future rows
        -- We can't immediately enforce NOT NULL if there are legacy NULL rows, 
        -- but we'll enforce it for future data via constraints.
    END IF;
END $$;

-- Wallet Transaction Ledger (Unified)
CREATE TABLE IF NOT EXISTS public.wallet_transactions (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE CASCADE,
    amount DECIMAL(12, 4) NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('credit', 'debit')),
    reason TEXT NOT NULL, 
    meta_cost DECIMAL(12, 4),
    margin DECIMAL(12, 4),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Atomic Wallet Adjustment Function
CREATE OR REPLACE FUNCTION public.adjust_wallet_balance(
    p_entity_id UUID,
    p_entity_type TEXT,
    p_amount DECIMAL,
    p_reason TEXT,
    p_meta_cost DECIMAL DEFAULT 0,
    p_meta_data JSONB DEFAULT '{}'::jsonb
) RETURNS public.wallets AS $$
DECLARE
    v_wallet public.wallets;
    v_margin DECIMAL;
BEGIN
    SELECT * INTO v_wallet 
    FROM public.wallets 
    WHERE entity_id = p_entity_id AND entity_type = p_entity_type
    FOR UPDATE;

    IF NOT FOUND THEN
        -- Auto-create wallet if it doesn't exist (Platform facilitation)
        INSERT INTO public.wallets (entity_id, entity_type, balance)
        VALUES (p_entity_id, p_entity_type, 0)
        RETURNING * INTO v_wallet;
    END IF;

    IF p_amount < 0 AND v_wallet.balance < ABS(p_amount) THEN
        RAISE EXCEPTION 'Insufficient wallet balance. Current: %, Required: %', v_wallet.balance, ABS(p_amount);
    END IF;

    IF p_amount < 0 THEN
        v_margin := ABS(p_amount) - ABS(p_meta_cost);
    ELSE
        v_margin := 0;
    END IF;

    UPDATE public.wallets 
    SET balance = balance + p_amount,
        updated_at = now()
    WHERE id = v_wallet.id
    RETURNING * INTO v_wallet;

    INSERT INTO public.wallet_transactions (
        wallet_id, amount, type, reason, meta_cost, margin, metadata
    ) VALUES (
        v_wallet.id, p_amount, CASE WHEN p_amount > 0 THEN 'credit' ELSE 'debit' END,
        p_reason, p_meta_cost, v_margin, p_meta_data
    );

    RETURN v_wallet;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. e-Prescriptions
CREATE TABLE IF NOT EXISTS public.prescriptions (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    booking_id UUID REFERENCES public.bookings(id),
    patient_id UUID NOT NULL REFERENCES public.patients(id),
    doctor_id UUID NOT NULL REFERENCES public.doctors(id),
    hospital_id UUID REFERENCES public.hospitals(id),
    diagnosis TEXT,
    medications JSONB NOT NULL DEFAULT '[]'::jsonb,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 3. Live Queue
DO $$ BEGIN 
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'queue_status') THEN
        CREATE TYPE public.queue_status AS ENUM ('scheduled', 'arrived', 'in_consultation', 'completed', 'cancelled');
    END IF;
END $$;

ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS queue_status public.queue_status DEFAULT 'scheduled';
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS token_number INTEGER;

-- 4. Referrals
CREATE TABLE IF NOT EXISTS public.referrals (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    referrer_doctor_id UUID NOT NULL REFERENCES public.doctors(id),
    source_hospital_id UUID NOT NULL REFERENCES public.hospitals(id),
    target_hospital_id UUID NOT NULL REFERENCES public.hospitals(id),
    patient_id UUID NOT NULL REFERENCES public.patients(id),
    service_requested TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 5. Revenue Payouts
CREATE TABLE IF NOT EXISTS public.payout_requests (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    entity_id UUID NOT NULL,
    entity_type TEXT NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    bank_details JSONB NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payout_requests ENABLE ROW LEVEL SECURITY;
-- Wallets RLS should already be enabled but we'll ensure it
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;

-- Basic Policies
DROP POLICY IF EXISTS "Patients view own prescriptions" ON public.prescriptions;
CREATE POLICY "Patients view own prescriptions" ON public.prescriptions FOR SELECT USING (auth.uid() = patient_id);

DROP POLICY IF EXISTS "Doctors manage prescriptions" ON public.prescriptions;
CREATE POLICY "Doctors manage prescriptions" ON public.prescriptions FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'doctor_id')::uuid = doctor_id);
