-- Seeding Admin System with Mock Data for Demo
-- 1. Mock Revenue Logs (hospital_id only, no clinic_id column)
INSERT INTO public.revenue_logs (hospital_id, gross_amount, commission_amount, net_amount, transaction_ref, created_at)
VALUES 
('88888888-8888-8888-8888-888888888888', 25000.00, 2500.00, 22500.00, 'SETTLE-DEMO-001', now() - interval '2 days'),
('88888888-8888-8888-8888-888888888888', 12000.00, 1200.00, 10800.00, 'SETTLE-DEMO-002', now() - interval '1 day')
ON CONFLICT DO NOTHING;

-- 2. Mock Payout Logs (entity_id, entity_type, amount, status, period_start, period_end)
INSERT INTO public.payout_logs (entity_id, entity_type, amount, status, period_start, period_end, created_at)
VALUES 
('88888888-8888-8888-8888-888888888888', 'hospital', 45000.00, 'pending', '2026-02-01', '2026-02-28', now() - interval '3 days'),
('a1111111-1111-1111-1111-111111111111', 'clinic', 12000.00, 'paid', '2026-02-01', '2026-02-28', now() - interval '10 days')
ON CONFLICT DO NOTHING;

-- Seed a test patient for support tickets
ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS name TEXT;
INSERT INTO public.patients (id, name, phone)
VALUES ('11111111-1111-1111-1111-111111111111', 'Demo Patient', '9000000000')
ON CONFLICT (id) DO NOTHING;

-- 3. Mock Support Tickets
INSERT INTO public.support_tickets (id, patient_id, category, subject, status, created_at)
VALUES 
('e1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'billing', 'Refund Request', 'open', now() - interval '1 day'),
('e2222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'technical', 'Slot Booking Error', 'in_progress', now() - interval '2 days')
ON CONFLICT (id) DO NOTHING;

-- 4. Initial Global Subscriptions for Demo
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id UUID NOT NULL,
    entity_type TEXT CHECK (entity_type IN ('hospital', 'clinic')),
    plan_id UUID, -- Will be referenced below if column exists
    status TEXT DEFAULT 'active',
    starts_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    expires_at TIMESTAMP WITH TIME ZONE,
    cancelled_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS plan_id UUID REFERENCES public.subscription_plans(id);
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS starts_at TIMESTAMP WITH TIME ZONE DEFAULT now();
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT now();

INSERT INTO public.subscriptions (entity_id, entity_type, plan_id, status, starts_at, expires_at)
VALUES 
('88888888-8888-8888-8888-888888888888', 'hospital', (SELECT id FROM public.subscription_plans WHERE name = 'Growth' LIMIT 1), 'active', now(), now() + interval '180 days'),
('a1111111-1111-1111-1111-111111111111', 'clinic', (SELECT id FROM public.subscription_plans WHERE name = 'Growth' LIMIT 1), 'active', now(), now() + interval '180 days')
ON CONFLICT DO NOTHING;

-- 5. Audit logs for setup
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS actor_id UUID;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS action TEXT;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS target_type TEXT;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS target_id TEXT;
ALTER TABLE public.audit_logs ALTER COLUMN target_id TYPE TEXT;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS new_value JSONB;

INSERT INTO public.audit_logs (actor_id, action, target_type, target_id, new_value)
VALUES 
(NULL, 'SYSTEM_INIT', 'platform', 'global', '{"message": "Platform core architecture established"}'::jsonb),
(NULL, 'MIGRATION_EXEC', 'database', 'schema_v10', '{"version": "1.0.3"}'::jsonb)
ON CONFLICT DO NOTHING;
