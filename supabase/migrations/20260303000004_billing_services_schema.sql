-- ===================================================
-- AASAANOP - Hospital Ancillary Services & Billing
-- ===================================================

CREATE TYPE service_type_enum AS ENUM ('lab', 'scan', 'other');

CREATE TABLE IF NOT EXISTS public.hospital_services (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  service_type service_type_enum NOT NULL DEFAULT 'lab',
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.hospital_services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Platform Admins full access services" ON public.hospital_services
  FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin');

CREATE POLICY "Hospital Admins manage their own services" ON public.hospital_services
  FOR ALL USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'hospital_admin' 
    AND (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = hospital_id
  );

CREATE POLICY "Active services publicly readable" ON public.hospital_services
  FOR SELECT USING (is_active = true);


-- Subscriptions
CREATE TABLE IF NOT EXISTS public.hospital_subscriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  plan_tier TEXT NOT NULL DEFAULT 'Growth', -- 'Growth', 'Base 6999', 'Pro 12999'
  status TEXT NOT NULL DEFAULT 'active', -- 'active', 'expired', 'cancelled'
  auto_renew BOOLEAN NOT NULL DEFAULT true,
  current_period_start TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  current_period_end TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now() + interval '6 months',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(hospital_id)
);

ALTER TABLE public.hospital_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Platform Admins full access subscriptions" ON public.hospital_subscriptions
  FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin');

CREATE POLICY "Hospital Admins view and update own auto_renew" ON public.hospital_subscriptions
  FOR SELECT USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'hospital_admin' 
    AND (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = hospital_id
  );

CREATE POLICY "Hospital Admins update own subscriptions" ON public.hospital_subscriptions
  FOR UPDATE USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'hospital_admin' 
    AND (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = hospital_id
  );

-- Billing Invoices (Immutable logs created by platform webhooks)
CREATE TABLE IF NOT EXISTS public.hospital_billing_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  amount DECIMAL(10, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  description TEXT NOT NULL,
  invoice_url TEXT,
  status TEXT NOT NULL DEFAULT 'paid', -- 'paid', 'pending', 'failed'
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.hospital_billing_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Platform Admins full access billing" ON public.hospital_billing_history
  FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin');

CREATE POLICY "Hospital Admins readonly billing" ON public.hospital_billing_history
  FOR SELECT USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'hospital_admin' 
    AND (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = hospital_id
  );
