-- ===================================================
-- AASAANOP – Platform Admin & System Ledger FINAL SYNC
-- ===================================================

-- 1. Schema Extensions for Administrative Control
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.hospitals ADD COLUMN IF NOT EXISTS is_marketplace_active BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.clinics ADD COLUMN IF NOT EXISTS is_marketplace_active BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS admin_note TEXT;

-- 2. Audit Logs Table (If not already complete)
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID, -- NULL if system
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    old_value JSONB,
    new_value JSONB,
    ip_address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- RLS for Audit Logs
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "platform_admin_full_access_audit" ON public.audit_logs 
FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin');

-- 3. Platforms Settings (Commission Control)
CREATE TABLE IF NOT EXISTS public.platform_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key TEXT UNIQUE NOT NULL,
    setting_value TEXT NOT NULL,
    description TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Initial Settings
INSERT INTO public.platform_settings (setting_key, setting_value, description)
VALUES 
('global_commission_percentage', '10', 'Flat platform fee on GMV'),
('min_payout_threshold', '5000', 'Minimum balance for automatic settlement'),
('whatsapp_session_price', '0.50', 'Meta API cost markup')
ON CONFLICT (setting_key) DO NOTHING;

-- 4. Unified Subscription Plans
CREATE TABLE IF NOT EXISTS public.subscription_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    duration_days INTEGER NOT NULL,
    features TEXT[],
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 5. Active Subscriptions
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id UUID NOT NULL,
    entity_type TEXT CHECK (entity_type IN ('hospital', 'clinic')),
    plan_id UUID REFERENCES public.subscription_plans(id),
    status TEXT DEFAULT 'active',
    starts_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    expires_at TIMESTAMP WITH TIME ZONE,
    cancelled_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- RLS for Admin Tables
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "platform_admin_all" ON public.platform_settings;
CREATE POLICY "platform_admin_all" ON public.platform_settings FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin');

DROP POLICY IF EXISTS "platform_admin_all" ON public.subscription_plans;
CREATE POLICY "platform_admin_all" ON public.subscription_plans FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin');

DROP POLICY IF EXISTS "platform_admin_all" ON public.subscriptions;
CREATE POLICY "platform_admin_all" ON public.subscriptions FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin');

-- 6. Helper for Dashboard Stats
DROP FUNCTION IF EXISTS public.get_admin_dashboard_stats();
CREATE OR REPLACE FUNCTION public.get_admin_dashboard_stats()
RETURNS JSONB AS $$
DECLARE
    stats JSONB;
BEGIN
    SELECT json_build_object(
        'total_revenue', (SELECT COALESCE(SUM(gross_amount), 0) FROM public.revenue_logs),
        'total_commission', (SELECT COALESCE(SUM(commission_amount), 0) FROM public.revenue_logs),
        'active_subscriptions', (SELECT COUNT(*) FROM public.subscriptions WHERE status = 'active'),
        'total_bookings', (SELECT COUNT(*) FROM public.bookings),
        'pending_payouts', (SELECT COALESCE(SUM(amount), 0) FROM public.payout_logs WHERE status = 'pending'),
        'wallet_total_balance', (SELECT COALESCE(SUM(balance), 0) FROM public.wallets)
    )::jsonb INTO stats;
    RETURN stats;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
