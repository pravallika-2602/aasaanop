-- ===================================================
-- AASAANOP - Unified Wallet Architecture
-- ===================================================

-- Migrating from clinic_wallets to a unified public.wallets table
CREATE TABLE IF NOT EXISTS public.wallets (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    entity_id UUID NOT NULL, -- Hospital ID or Clinic ID
    entity_type TEXT NOT NULL CHECK (entity_type IN ('hospital', 'clinic')),
    balance DECIMAL(12, 4) NOT NULL DEFAULT 0.0000, -- Higher precision for meta costs
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(entity_id, entity_type)
);

-- Wallet Transaction Ledger (Unified)
CREATE TABLE IF NOT EXISTS public.wallet_transactions (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE CASCADE,
    amount DECIMAL(12, 4) NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('credit', 'debit')),
    reason TEXT NOT NULL, -- 'whatsapp', 'sms', 'recharge', 'subscription_payment'
    meta_cost DECIMAL(12, 4), -- External cost from provider
    margin DECIMAL(12, 4),    -- Our markup
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Atomic Wallet Increment/Decrement RPC
CREATE OR REPLACE FUNCTION public.adjust_wallet_balance(
    p_entity_id UUID,
    p_entity_type TEXT,
    p_amount DECIMAL, -- Positive for credit, negative for debit
    p_reason TEXT,
    p_meta_cost DECIMAL DEFAULT 0,
    p_meta_data JSONB DEFAULT '{}'::jsonb
) RETURNS public.wallets AS $$
DECLARE
    v_wallet public.wallets;
    v_margin DECIMAL;
BEGIN
    -- 1. Get and Lock the wallet row
    SELECT * INTO v_wallet 
    FROM public.wallets 
    WHERE entity_id = p_entity_id AND entity_type = p_entity_type
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Wallet not found for entity %', p_entity_id;
    END IF;

    -- 2. Check for sufficient balance on debits
    IF p_amount < 0 AND v_wallet.balance < ABS(p_amount) THEN
        RAISE EXCEPTION 'Insufficient wallet balance. Current: %, Required: %', v_wallet.balance, ABS(p_amount);
    END IF;

    -- 3. Calculate margin if it is a debit (message)
    IF p_amount < 0 THEN
        v_margin := ABS(p_amount) - ABS(p_meta_cost);
    ELSE
        v_margin := 0;
    END IF;

    -- 4. Update balance
    UPDATE public.wallets 
    SET balance = balance + p_amount,
        updated_at = now()
    WHERE id = v_wallet.id
    RETURNING * INTO v_wallet;

    -- 5. Log transaction
    INSERT INTO public.wallet_transactions (
        wallet_id,
        amount,
        type,
        reason,
        meta_cost,
        margin,
        metadata
    ) VALUES (
        v_wallet.id,
        p_amount,
        CASE WHEN p_amount > 0 THEN 'credit' ELSE 'debit' END,
        p_reason,
        p_meta_cost,
        v_margin,
        p_meta_data
    );

    RETURN v_wallet;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RLS
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Entities view own wallet" ON public.wallets
    FOR SELECT USING (
        ((auth.jwt() -> 'user_metadata' ->> 'role') = 'clinic' AND (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = entity_id)
        OR
        ((auth.jwt() -> 'user_metadata' ->> 'role') = 'hospital' AND (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = entity_id)
        OR
        ((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin')
    );
