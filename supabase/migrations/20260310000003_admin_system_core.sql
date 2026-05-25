-- ===================================================
-- AASAANOP – Platform Admin & System Ledger Schema
-- ===================================================

-- 1. Subscription Plans
CREATE TABLE IF NOT EXISTS public.subscription_plans (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    price DECIMAL(12, 2) NOT NULL,
    duration_days INTEGER NOT NULL DEFAULT 30,
    features TEXT[] DEFAULT '{}',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 1.1. Active Subscriptions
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

-- 2. Payout Logs (For Settlements to Hospitals/Clinics)
CREATE TABLE IF NOT EXISTS public.payout_logs (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    entity_id UUID NOT NULL, -- Hospital or Clinic
    entity_type TEXT NOT NULL CHECK (entity_type IN ('hospital', 'clinic')),
    amount DECIMAL(12, 2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'paid', 'failed'
    payment_ref TEXT,
    processed_at TIMESTAMP WITH TIME ZONE,
    period_start DATE,
    period_end DATE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 3. Platform Settings (Global Commission % etc)
CREATE TABLE IF NOT EXISTS public.platform_settings (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    setting_key TEXT NOT NULL UNIQUE,
    setting_value TEXT NOT NULL,
    description TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 4. RPC: Get Admin Dashboard Stats
DROP FUNCTION IF EXISTS public.get_admin_dashboard_stats();
CREATE OR REPLACE FUNCTION public.get_admin_dashboard_stats()
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'total_revenue', (SELECT COALESCE(SUM(gross_amount), 0) FROM public.revenue_logs),
        'total_commission', (SELECT COALESCE(SUM(commission_amount), 0) FROM public.revenue_logs),
        'active_subscriptions', (SELECT COUNT(*) FROM public.subscriptions WHERE status = 'active'),
        'total_bookings', (SELECT COUNT(*) FROM public.bookings),
        'pending_payouts', (SELECT COALESCE(SUM(amount), 0) FROM public.payout_logs WHERE status = 'pending'),
        'wallet_total_balance', (SELECT COALESCE(SUM(balance), 0) FROM public.wallets)
    ) INTO result;
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. RPC: Generate Monthly Payouts (Simplified mock logic)
CREATE OR REPLACE FUNCTION public.generate_monthly_payouts(p_year INTEGER, p_month INTEGER)
RETURNS VOID AS $$
BEGIN
    -- This would normally calculate based on revenue_logs
    -- For now, it's a stub to support the Admin UI action
    INSERT INTO public.payout_logs (entity_id, entity_type, amount, status, period_start, period_end)
    SELECT 
        hospital_id, 
        'hospital', 
        SUM(net_amount), 
        'pending', 
        (MAKE_DATE(p_year, p_month, 1)), 
        (MAKE_DATE(p_year, p_month, 1) + interval '1 month' - interval '1 day')
    FROM public.revenue_logs
    WHERE hospital_id IS NOT NULL
    GROUP BY hospital_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Initial Data
INSERT INTO public.platform_settings (setting_key, setting_value, description)
VALUES 
('global_commission_percentage', '10', 'Default flat commission percentage'),
('min_withdrawal_amount', '1000', 'Minimum balance to trigger payout'),
('whatsapp_cost_per_session', '0.50', 'Meta conversation based pricing cost')
ON CONFLICT (setting_key) DO NOTHING;

INSERT INTO public.subscription_plans (name, price, duration_days, features)
VALUES 
('Growth', 6999, 180, '{"Marketplace Visibility", "Unified Slot Engine", "Financial Dashboard"}'),
('Pro', 12999, 365, '{"All features", "Priority Search Ranking", "Custom Reports"}')
ON CONFLICT DO NOTHING;
