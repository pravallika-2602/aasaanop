-- ===================================================
-- AASAANOP - Financial Integrity & Ledger Schema
-- ===================================================

-- 1. Revenue Ledger (Commission Engine)
CREATE TABLE IF NOT EXISTS public.revenue_logs (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
    entity_id UUID NOT NULL, -- UUID of Hospital or Clinic
    entity_type TEXT NOT NULL CHECK (entity_type IN ('hospital', 'clinic')),
    gross_amount DECIMAL(10, 2) NOT NULL,
    commission_amount DECIMAL(10, 2) NOT NULL,
    net_amount DECIMAL(10, 2) NOT NULL,
    commission_rate DECIMAL(5, 2) NOT NULL, -- Store actual rate at time of transaction
    status TEXT NOT NULL DEFAULT 'collected' CHECK (status IN ('collected', 'refunded', 'pending')),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(booking_id)
);

-- 2. Enhanced Wallet Logs (WhatsApp Meta Pricing)
CREATE TABLE IF NOT EXISTS public.wallet_usage_logs (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    wallet_id UUID NOT NULL REFERENCES public.clinic_wallets(id) ON DELETE CASCADE,
    type TEXT NOT NULL DEFAULT 'whatsapp' CHECK (type IN ('whatsapp', 'sms', 'other')),
    meta_cost DECIMAL(10, 4) NOT NULL, -- Cost from Meta/Provider
    charged_amount DECIMAL(10, 4) NOT NULL, -- What we charged the entity
    margin DECIMAL(10, 4) NOT NULL, -- Our profit
    conversation_id TEXT, -- Meta conversation reference
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 3. System-Wide Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    actor_id UUID REFERENCES auth.users(id), -- Admin/Staff who performed action
    action TEXT NOT NULL, -- e.g., 'SUBSCRIPTION_UPGRADE', 'WALLET_TOPUP', 'REFUND_APPROVE'
    target_type TEXT NOT NULL, -- e.g., 'clinic_subscription', 'hospital'
    target_id UUID NOT NULL,
    old_value JSONB,
    new_value JSONB,
    ip_address TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 4. Subscription Enforcement Extensions
-- Ensure we have marketplace active flag on core entities
ALTER TABLE public.hospitals ADD COLUMN IF NOT EXISTS is_marketplace_active BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.clinics ADD COLUMN IF NOT EXISTS is_marketplace_active BOOLEAN NOT NULL DEFAULT true;

-- Indexes for financial performance
CREATE INDEX IF NOT EXISTS idx_revenue_entity ON public.revenue_logs(entity_id);
CREATE INDEX IF NOT EXISTS idx_revenue_status ON public.revenue_logs(status);
CREATE INDEX IF NOT EXISTS idx_audit_target ON public.audit_logs(target_id);

-- RLS for Financial Security
ALTER TABLE public.revenue_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Admins can see everything
CREATE POLICY "Admins full access revenue" ON public.revenue_logs
    FOR ALL USING ((auth.jwt() ->> 'role') = 'service_role' OR (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin');

CREATE POLICY "Entities view own revenue" ON public.revenue_logs
    FOR SELECT USING (
        ((auth.jwt() -> 'user_metadata' ->> 'role') = 'clinic' AND (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = entity_id)
        OR
        ((auth.jwt() -> 'user_metadata' ->> 'role') = 'hospital' AND (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = entity_id)
    );

CREATE POLICY "Admins full access audit" ON public.audit_logs
    FOR ALL USING ((auth.jwt() ->> 'role') = 'service_role' OR (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin');

-- Function to record commission automatically on booking payment
CREATE OR REPLACE FUNCTION public.log_booking_commission()
RETURNS TRIGGER AS $$
DECLARE
    v_commission_rate DECIMAL(5, 2) := 15.00; -- Default 15% flat commission
    v_commission_amt DECIMAL(10, 2);
    v_net_amt DECIMAL(10, 2);
    v_entity_id UUID;
    v_entity_type TEXT;
BEGIN
    -- Only log when status changes to 'confirmed' (paid)
    IF (TG_OP = 'UPDATE' AND NEW.status = 'confirmed' AND OLD.status = 'pending') THEN
        
        -- Determine entity type
        IF NEW.type = 'hospital_op' OR NEW.type = 'hospital_ip' OR NEW.doctor_id IS NOT NULL THEN
            v_entity_id := NEW.hospital_id;
            v_entity_type := 'hospital';
        ELSE
            v_entity_id := NEW.hospital_id; -- In this schema clinics might also use hospital_id field if unified
            v_entity_type := 'clinic';
        END IF;

        v_commission_amt := NEW.amount * (v_commission_rate / 100);
        v_net_amt := NEW.amount - v_commission_amt;

        INSERT INTO public.revenue_logs (
            booking_id,
            entity_id,
            entity_type,
            gross_amount,
            commission_amount,
            net_amount,
            commission_rate
        ) VALUES (
            NEW.id,
            v_entity_id,
            v_entity_type,
            NEW.amount,
            v_commission_amt,
            v_net_amt,
            v_commission_rate
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for commission logging
DROP TRIGGER IF EXISTS tr_log_commission ON public.bookings;
CREATE TRIGGER tr_log_commission
    AFTER UPDATE ON public.bookings
    FOR EACH ROW
    EXECUTE FUNCTION public.log_booking_commission();
