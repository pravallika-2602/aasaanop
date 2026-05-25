-- 🛡️ SECURITY & AUTH RECOVERY
-- Fixed Hospital ID: f6ab872d-998c-4824-825d-d009000bd7a2

-- 1. Correct OTP Log Seeds (Fixes 'Invalid OTP' for front-end portals)
-- SHA256 of '123456'
DELETE FROM public.otp_logs WHERE phone IN ('9999999999', '8888888888', '7777777777', '6666666666');
INSERT INTO public.otp_logs (id, phone, code, requested_at, expires_at, success, ip_address)
VALUES 
  (gen_random_uuid(), '9999999999', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', now(), now() + interval '10 years', true, '0.0.0.0'),
  (gen_random_uuid(), '8888888888', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', now(), now() + interval '10 years', true, '0.0.0.0'),
  (gen_random_uuid(), '7777777777', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', now(), now() + interval '10 years', true, '0.0.0.0'),
  (gen_random_uuid(), '6666666666', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', now(), now() + interval '10 years', true, '0.0.0.0');

-- 2. Correct Admin Registry (Fixes '403 Forbidden' for dashboards)
INSERT INTO public.admin_accounts (email, role, hospital_id, is_active)
VALUES 
  ('admin@hospital.com', 'hospital_admin', 'f6ab872d-998c-4824-825d-d009000bd7a2', true),
  ('dev@aasaanop.com', 'platform_admin', NULL, true)
ON CONFLICT (email) DO UPDATE SET is_active = true, role = EXCLUDED.role, hospital_id = EXCLUDED.hospital_id;

-- 3. Transition RLS Helper Functions (Optimized for app_metadata)
CREATE OR REPLACE FUNCTION public.get_auth_role() RETURNS text AS $$
    SELECT COALESCE(
        (auth.jwt()->'app_metadata'->>'role'),
        (SELECT role FROM public.admin_accounts WHERE email = auth.jwt()->>'email' AND is_active = true),
        ''
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.get_auth_tenant_id() RETURNS uuid AS $$
    SELECT COALESCE(
        (auth.jwt()->'app_metadata'->>'tenant_id')::uuid,
        (SELECT hospital_id FROM public.admin_accounts WHERE email = auth.jwt()->>'email' AND is_active = true)
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.get_auth_doctor_id() RETURNS uuid AS $$
    SELECT id FROM public.doctors WHERE phone = (auth.jwt()->>'phone') AND is_active = true;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- 3.1 Hardening search path for critical functions
ALTER FUNCTION public.adjust_wallet_balance(p_entity_id uuid, p_entity_type text, p_amount numeric, p_reason text, p_meta_cost numeric, p_meta_data jsonb) SET search_path = public;

-- 4. Re-apply RLS Policies
DO $$
BEGIN
    DROP POLICY IF EXISTS "Hosp Admin Depts" ON public.departments;
    CREATE POLICY "Hosp Admin Depts" ON public.departments FOR ALL USING (hospital_id = public.get_auth_tenant_id());

    DROP POLICY IF EXISTS "Hosp Admin Services" ON public.hospital_services;
    CREATE POLICY "Hosp Admin Services" ON public.hospital_services FOR ALL USING (hospital_id = public.get_auth_tenant_id());

    DROP POLICY IF EXISTS "Hosp Admin Slots" ON public.doctor_slot_templates;
    CREATE POLICY "Hosp Admin Slots" ON public.doctor_slot_templates FOR ALL USING (hospital_id = public.get_auth_tenant_id());

    DROP POLICY IF EXISTS "Hosp Admin Revenue" ON public.revenue_logs;
    CREATE POLICY "Hosp Admin Revenue" ON public.revenue_logs FOR ALL USING (hospital_id = public.get_auth_tenant_id());

    DROP POLICY IF EXISTS "platform_admin_full_access_audit" ON public.audit_logs;
    CREATE POLICY "platform_admin_full_access_audit" ON public.audit_logs FOR ALL USING (public.get_auth_role() IN ('platform_admin', 'platform_super_admin'));

    DROP POLICY IF EXISTS "platform_admin_all" ON public.platform_settings;
    CREATE POLICY "platform_admin_all" ON public.platform_settings FOR ALL USING (public.get_auth_role() IN ('platform_admin', 'platform_super_admin'));

    DROP POLICY IF EXISTS "platform_admin_all" ON public.subscription_plans;
    CREATE POLICY "platform_admin_all" ON public.subscription_plans FOR ALL USING (public.get_auth_role() IN ('platform_admin', 'platform_super_admin'));

    DROP POLICY IF EXISTS "platform_admin_all" ON public.subscriptions;
    CREATE POLICY "platform_admin_all" ON public.subscriptions FOR ALL USING (public.get_auth_role() IN ('platform_admin', 'platform_super_admin'));

    DROP POLICY IF EXISTS "Doctors manage prescriptions" ON public.prescriptions;
    CREATE POLICY "Doctors manage prescriptions" ON public.prescriptions FOR ALL USING (doctor_id = public.get_auth_doctor_id());

    DROP POLICY IF EXISTS "Entities manage own payout accounts" ON public.payout_accounts;
    CREATE POLICY "Entities manage own payout accounts" ON public.payout_accounts FOR ALL USING (entity_id = public.get_auth_tenant_id() OR entity_id = public.get_auth_doctor_id());

    DROP POLICY IF EXISTS "Entities manage own payouts" ON public.payout_requests;
    CREATE POLICY "Entities manage own payouts" ON public.payout_requests FOR ALL USING (entity_id = public.get_auth_tenant_id() OR entity_id = public.get_auth_doctor_id());
END $$;
