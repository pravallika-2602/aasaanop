-- MASTER DASHBOARD FIX: Repairing tables, RLS, and initialization
-- This script fixes the 400/404/406 errors by ensuring correct schema and permissions.

DO $$
BEGIN
    -- 1. Create Missing WhatsApp Queue
    CREATE TABLE IF NOT EXISTS public.whatsapp_message_queue (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      clinic_id UUID DEFAULT 'c1111111-1111-1111-1111-111111111111',
      doctor_id UUID,
      patient_name TEXT,
      phone TEXT NOT NULL,
      message_type TEXT NOT NULL,
      payload JSONB NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'queued'
        CHECK (status IN ('queued', 'sent', 'expired', 'failed')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      sent_at TIMESTAMPTZ,
      expired_at TIMESTAMPTZ
    );

    -- 2. Repair RLS Policies (Correcting role lookup to app_metadata)
    
    -- Subscriptions
    DROP POLICY IF EXISTS "Clinic staff access own subscription" ON public.clinic_subscriptions;
    CREATE POLICY "Clinic staff access own subscription" ON public.clinic_subscriptions
      FOR ALL USING (
        COALESCE((auth.jwt() -> 'app_metadata' ->> 'role'), (auth.jwt() -> 'user_metadata' ->> 'role')) = 'clinic' 
        AND (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = clinic_id
      );

    -- Wallets
    DROP POLICY IF EXISTS "Clinic staff access own wallet" ON public.clinic_wallets;
    CREATE POLICY "Clinic staff access own wallet" ON public.clinic_wallets
      FOR ALL USING (
        COALESCE((auth.jwt() -> 'app_metadata' ->> 'role'), (auth.jwt() -> 'user_metadata' ->> 'role')) = 'clinic' 
        AND (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = clinic_id
      );

    -- Unified Wallets (The one the dashboard actually uses)
    ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Clinic staff view own unified wallet" ON public.wallets;
    CREATE POLICY "Clinic staff view own unified wallet" ON public.wallets
      FOR SELECT USING (
        COALESCE((auth.jwt() -> 'app_metadata' ->> 'role'), (auth.jwt() -> 'user_metadata' ->> 'role')) = 'clinic' 
        AND entity_type = 'clinic'
        AND (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = entity_id
      );

    -- WhatsApp Queue
    ALTER TABLE public.whatsapp_message_queue ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Clinics view own message queue" ON public.whatsapp_message_queue;
    CREATE POLICY "Clinics view own message queue" ON public.whatsapp_message_queue
      FOR SELECT USING (
        COALESCE((auth.jwt() -> 'app_metadata' ->> 'role'), (auth.jwt() -> 'user_metadata' ->> 'role')) = 'clinic' 
        AND (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = clinic_id
      );

    -- 3. Telemetry Initialization for Murali
    -- Ensure Murali has a subscription
    INSERT INTO public.clinic_subscriptions (clinic_id, plan_tier, status)
    VALUES ('c1111111-1111-1111-1111-111111111111', 'Pro 1999', 'active')
    ON CONFLICT (clinic_id) DO NOTHING;

    -- Ensure Murali has a wallet
    INSERT INTO public.wallets (entity_id, entity_type, balance)
    VALUES ('c1111111-1111-1111-1111-111111111111', 'clinic', 500.00)
    ON CONFLICT (entity_id, entity_type) DO NOTHING;

    -- Ensure Murali has a clinic profile
    INSERT INTO public.clinics (id, name, address, phone)
    VALUES ('c1111111-1111-1111-1111-111111111111', 'Murali Clinic', 'Vizag Main Road', '9876543210')
    ON CONFLICT (id) DO NOTHING;

    RAISE NOTICE 'MASTER DASHBOARD FIX COMPLETE.';
END $$;
