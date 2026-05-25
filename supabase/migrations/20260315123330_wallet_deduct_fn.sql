-- ===================================================
-- AASAANOP - Atomic Wallet Deduction & Schema Patch
-- ===================================================

-- 1. PATCH: Harmonize wallet_transactions schema
-- Adding context columns to the unified table for high-granularity auditing
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wallet_transactions' AND column_name = 'clinic_id') THEN
        ALTER TABLE public.wallet_transactions ADD COLUMN clinic_id UUID REFERENCES public.clinics(id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wallet_transactions' AND column_name = 'doctor_id') THEN
        ALTER TABLE public.wallet_transactions ADD COLUMN doctor_id UUID REFERENCES public.doctors(id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wallet_transactions' AND column_name = 'description') THEN
        ALTER TABLE public.wallet_transactions ADD COLUMN description TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wallet_transactions' AND column_name = 'patient_name') THEN
        ALTER TABLE public.wallet_transactions ADD COLUMN patient_name TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wallet_transactions' AND column_name = 'message_type') THEN
        ALTER TABLE public.wallet_transactions ADD COLUMN message_type TEXT;
    END IF;
END $$;

-- 2. FUNCTION: deduct_wallet_credit
-- Atomic balance check and deduction with transaction logging
CREATE OR REPLACE FUNCTION public.deduct_wallet_credit(
  p_wallet_id UUID,
  p_amount NUMERIC,
  p_description TEXT,
  p_clinic_id UUID,
  p_doctor_id UUID,
  p_patient_name TEXT,
  p_message_type TEXT
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_new_balance NUMERIC;
BEGIN
  -- Atomic deduction with balance guard (prevents going negative)
  UPDATE public.wallets
  SET balance = balance - p_amount,
      updated_at = now()
  WHERE id = p_wallet_id
    AND balance >= p_amount
  RETURNING balance INTO v_new_balance;

  -- If no row updated, balance was insufficient
  IF NOT FOUND THEN
    RAISE EXCEPTION 'insufficient_balance';
  END IF;

  -- Log the transaction
  INSERT INTO public.wallet_transactions (
    wallet_id,
    clinic_id,
    doctor_id,
    amount,
    type,
    description,
    patient_name,
    message_type,
    reason,
    created_at
  ) VALUES (
    p_wallet_id,
    p_clinic_id,
    p_doctor_id,
    -p_amount,
    'debit',
    p_description,
    p_patient_name,
    p_message_type,
    'whatsapp',
    now()
  );

  RETURN jsonb_build_object(
    'success', true,
    'new_balance', v_new_balance
  );
END;
$$;

-- Secure the function path
ALTER FUNCTION public.deduct_wallet_credit SET search_path = public;
