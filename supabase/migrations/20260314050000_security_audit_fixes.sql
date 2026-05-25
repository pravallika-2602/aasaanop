-- ===================================================
-- AASAANOP - Comprehensive Security & Audit Fixes
-- This migration addresses all Supabase Linter warnings:
-- 1. Fixed RLS referencing user_metadata (Security Error)
-- 2. Fixed Function Search Path Mismatch (Security Warning)
-- 3. Fixed Table RLS Enabled but no policies (Info)
-- ===================================================

-- 1. HARDEN FUNCTION SEARCH PATHS
-- Standardizing signatures and setting search_path to 'public' to prevent hijacking.
ALTER FUNCTION public.increment_verify_attempts(log_id uuid) SET search_path = public;
ALTER FUNCTION public.get_admin_dashboard_stats() SET search_path = public;
ALTER FUNCTION public.generate_monthly_payouts(p_year integer, p_month integer) SET search_path = public;
ALTER FUNCTION public.check_for_security_anomalies() SET search_path = public;
ALTER FUNCTION public.generate_slots_from_templates(p_hospital_id uuid, p_days_ahead integer) SET search_path = public;
ALTER FUNCTION public.log_medical_access_auto() SET search_path = public;
ALTER FUNCTION public.log_audit_event() SET search_path = public;
ALTER FUNCTION public.custom_access_token_hook(event jsonb) SET search_path = public;
ALTER FUNCTION public.adjust_wallet_balance(p_entity_id uuid, p_entity_type text, p_amount numeric, p_reason text, p_meta_cost numeric, p_meta_data jsonb) SET search_path = public;

-- 2. SECURE RLS POLICIES (REMOVE USER_METADATA DEPENDENCIES)
-- We switch to app_metadata (set by hooks) or our helper functions which are SECURE DEFINER.

-- 2.1 Audit Logs
DROP POLICY IF EXISTS "Admins view all logs" ON public.audit_logs;
DROP POLICY IF EXISTS "platform_admin_full_access_audit" ON public.audit_logs;
DROP POLICY IF EXISTS "platform_admin_audit_access" ON public.audit_logs;
CREATE POLICY "platform_admin_audit_access" ON public.audit_logs 
FOR SELECT USING (public.get_auth_role() IN ('platform_admin', 'platform_super_admin'));

-- 2.2 Payout Accounts
DROP POLICY IF EXISTS "Entities view own payout accounts" ON public.payout_accounts;
DROP POLICY IF EXISTS "Entities manage own payout accounts" ON public.payout_accounts;
CREATE POLICY "Entities view own payout accounts" ON public.payout_accounts 
FOR SELECT USING (
    entity_id = public.get_auth_tenant_id() OR 
    entity_id = public.get_auth_doctor_id()
);
CREATE POLICY "Entities manage own payout accounts" ON public.payout_accounts 
FOR ALL USING (
    entity_id = public.get_auth_tenant_id() OR 
    entity_id = public.get_auth_doctor_id()
);

-- 2.3 Payout Requests
DROP POLICY IF EXISTS "Entities manage own payouts" ON public.payout_requests;
CREATE POLICY "Entities manage own payouts" ON public.payout_requests 
FOR ALL USING (
    entity_id = public.get_auth_tenant_id() OR 
    entity_id = public.get_auth_doctor_id()
);

-- 2.4 Referrals
DROP POLICY IF EXISTS "Doctors manage own referrals" ON public.referrals;
DROP POLICY IF EXISTS "Hospitals view incoming referrals" ON public.referrals;
CREATE POLICY "Doctors manage own referrals" ON public.referrals 
FOR ALL USING (referrer_doctor_id = public.get_auth_doctor_id());
CREATE POLICY "Hospitals view incoming referrals" ON public.referrals 
FOR SELECT USING (target_hospital_id = public.get_auth_tenant_id());

-- 2.5 Prescriptions & Medical Reports
DROP POLICY IF EXISTS "Doctors manage prescriptions" ON public.prescriptions;
DROP POLICY IF EXISTS "Doctor view histories they treated" ON public.medical_reports;
DROP POLICY IF EXISTS "Doctor can manage clinical outputs" ON public.medical_reports;

CREATE POLICY "Doctors manage prescriptions" ON public.prescriptions 
FOR ALL USING (doctor_id = public.get_auth_doctor_id());

CREATE POLICY "Doctor view histories they treated" ON public.medical_reports
FOR SELECT USING (doctor_id = public.get_auth_doctor_id());

CREATE POLICY "Doctor can manage clinical outputs" ON public.medical_reports
FOR INSERT WITH CHECK (doctor_id = public.get_auth_doctor_id());

-- 2.6 Departments & Hospital Doctors
DROP POLICY IF EXISTS "Hospital Admins manage their own mappings" ON public.hospital_doctors;
DROP POLICY IF EXISTS "Hosp Admin Dept Mappings" ON public.hospital_doctors;
DROP POLICY IF EXISTS "Hosp Admin Depts" ON public.departments;
DROP POLICY IF EXISTS "Hospital Admins manage their own depts" ON public.departments;

CREATE POLICY "Hosp Admin Dept Mappings" ON public.hospital_doctors 
FOR ALL USING (hospital_id = public.get_auth_tenant_id());

CREATE POLICY "Hosp Admin Depts" ON public.departments 
FOR ALL USING (hospital_id = public.get_auth_tenant_id());

-- 3. ENSURE POLICIES EXIST FOR TABLES WITH RLS ENABLED
-- 3.1 Payout Logs
ALTER TABLE public.payout_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Entities view own payout logs" ON public.payout_logs;
CREATE POLICY "Entities view own payout logs" ON public.payout_logs
FOR SELECT USING (
    entity_id = public.get_auth_tenant_id() OR 
    entity_id = public.get_auth_doctor_id()
);

-- 3.2 Global Access to active entities (to avoid breaking public features)
-- hospital_doctors is already set but reinforced
DROP POLICY IF EXISTS "Active maps publicly readable" ON public.hospital_doctors;
CREATE POLICY "Active maps publicly readable" ON public.hospital_doctors
FOR SELECT USING (is_active = true);
