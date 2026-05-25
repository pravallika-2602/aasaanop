-- ===================================================
-- AASAANOP - Security Linter Fixes
-- Resolves all Supabase linter ERRORs and WARNs:
--
-- ERROR: 11 RLS policies referencing user_metadata
--   → Drop old insecure policies; keep secure helper-based ones.
--
-- WARN: anon role can execute SECURITY DEFINER business functions
--   → Revoke anon from all authenticated-only RPCs.
--   → Keep anon on RLS helper functions (needed to evaluate policies
--     on public-accessible tables like hospitals, doctors, departments).
--
-- WARN: public storage buckets allow file listing
--   → Drop broad SELECT policies; objects remain accessible via URL.
-- ===================================================


-- ===================================================
-- PART 1: Fix RLS policies — drop old user_metadata versions
--         The secure helper-based replacements (created by
--         20260313000010_rls_security_refactor.sql and
--         20260425100000_security_hardening_v2.sql) already exist
--         but under different names, so both were coexisting.
-- ===================================================

-- ---- departments ----
DROP POLICY IF EXISTS "Hospital Admin manage depts" ON public.departments;
-- Replacement: "Hosp Admin Depts" already exists via rls_security_refactor.
-- Belt-and-suspenders re-create using get_auth_hospital_id() helper:
DROP POLICY IF EXISTS "Hospital staff manage depts" ON public.departments;
CREATE POLICY "Hospital staff manage depts" ON public.departments
    FOR ALL USING (hospital_id = public.get_auth_tenant_id())
    WITH CHECK (hospital_id = public.get_auth_tenant_id());

-- ---- hospital_services ----
DROP POLICY IF EXISTS "Hospital Admin manage services" ON public.hospital_services;
DROP POLICY IF EXISTS "Hospital staff manage services" ON public.hospital_services;
CREATE POLICY "Hospital staff manage services" ON public.hospital_services
    FOR ALL USING (hospital_id = public.get_auth_tenant_id())
    WITH CHECK (hospital_id = public.get_auth_tenant_id());

-- ---- doctor_slot_templates ----
DROP POLICY IF EXISTS "Hospital Admin manage slots" ON public.doctor_slot_templates;
DROP POLICY IF EXISTS "Hospital staff manage slots" ON public.doctor_slot_templates;
CREATE POLICY "Hospital staff manage slots" ON public.doctor_slot_templates
    FOR ALL USING (hospital_id = public.get_auth_tenant_id())
    WITH CHECK (hospital_id = public.get_auth_tenant_id());

-- ---- revenue_logs — drop both insecure policies ----
DROP POLICY IF EXISTS "Hospital Admin view revenue"  ON public.revenue_logs;
DROP POLICY IF EXISTS "Hosp Admin Revenue"           ON public.revenue_logs;
DROP POLICY IF EXISTS "Clinic Revenue Read"          ON public.revenue_logs;
-- Secure replacements:
DROP POLICY IF EXISTS "Hospital staff view revenue"  ON public.revenue_logs;
CREATE POLICY "Hospital staff view revenue" ON public.revenue_logs
    FOR SELECT USING (
        hospital_id = public.get_auth_tenant_id()
        OR public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    );

DROP POLICY IF EXISTS "Clinic staff view revenue" ON public.revenue_logs;
CREATE POLICY "Clinic staff view revenue" ON public.revenue_logs
    FOR SELECT USING (
        clinic_id = public.get_auth_clinic_id()
        OR public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    );

-- ---- wallets — fix "Entities view own wallet" ----
DROP POLICY IF EXISTS "Entities view own wallet"                  ON public.wallets;
DROP POLICY IF EXISTS "Clinic staff view own unified wallet"      ON public.wallets;
DROP POLICY IF EXISTS "Entities view and manage own wallet"       ON public.wallets;

DROP POLICY IF EXISTS "Entities access own wallet" ON public.wallets;
CREATE POLICY "Entities access own wallet" ON public.wallets
    FOR SELECT USING (
        entity_id = public.get_auth_tenant_id()
        OR entity_id = public.get_auth_clinic_id()
        OR public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    );

-- ---- prescriptions — drop old user_metadata version ----
DROP POLICY IF EXISTS "Doctors manage own prescriptions" ON public.prescriptions;
-- "Doctors manage prescriptions" (uses get_auth_doctor_id) already exists.
-- Ensure it's present:
DROP POLICY IF EXISTS "Doctors manage prescriptions" ON public.prescriptions;
CREATE POLICY "Doctors manage prescriptions" ON public.prescriptions
    FOR ALL USING (doctor_id = public.get_auth_doctor_id())
    WITH CHECK (doctor_id = public.get_auth_doctor_id());

-- ---- referrals ----
DROP POLICY IF EXISTS "Referral parties see referrals" ON public.referrals;
DROP POLICY IF EXISTS "Referral access" ON public.referrals;
CREATE POLICY "Referral access" ON public.referrals
    FOR SELECT USING (
        referrer_doctor_id = public.get_auth_doctor_id()
        OR source_hospital_id = public.get_auth_tenant_id()
        OR target_hospital_id = public.get_auth_tenant_id()
        OR public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    );

-- ---- payout_accounts ----
DROP POLICY IF EXISTS "Entity admins manage payout accounts" ON public.payout_accounts;
-- "Entities manage own payout accounts" already exists via rls_security_refactor.
-- Ensure it uses helpers:
DROP POLICY IF EXISTS "Entities manage own payout accounts" ON public.payout_accounts;
CREATE POLICY "Entities manage own payout accounts" ON public.payout_accounts
    FOR ALL USING (
        entity_id = public.get_auth_tenant_id()
        OR entity_id = public.get_auth_clinic_id()
        OR entity_id = public.get_auth_doctor_id()
    )
    WITH CHECK (
        entity_id = public.get_auth_tenant_id()
        OR entity_id = public.get_auth_clinic_id()
        OR entity_id = public.get_auth_doctor_id()
    );

-- ---- payout_requests ----
DROP POLICY IF EXISTS "Entity admins manage payout requests" ON public.payout_requests;
DROP POLICY IF EXISTS "Entities manage own payouts" ON public.payout_requests;
CREATE POLICY "Entities manage own payouts" ON public.payout_requests
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.wallets w
            WHERE w.id = wallet_id
            AND (
                w.entity_id = public.get_auth_tenant_id()
                OR w.entity_id = public.get_auth_clinic_id()
                OR w.entity_id = public.get_auth_doctor_id()
            )
        )
    );

-- ---- follow_ups ----
DROP POLICY IF EXISTS "Clinic staff access follow_ups"   ON public.follow_ups;
DROP POLICY IF EXISTS "Clinic staff manage followups"    ON public.follow_ups;
DROP POLICY IF EXISTS "Clinic staff follow_ups"          ON public.follow_ups;
DROP POLICY IF EXISTS "Doctor access followups"          ON public.follow_ups;
-- Also drop platform admin policy to recreate cleanly:
DROP POLICY IF EXISTS "Platform admin manage followups"  ON public.follow_ups;

CREATE POLICY "Platform admin manage followups" ON public.follow_ups
    FOR ALL USING (public.get_auth_role() IN ('platform_admin', 'platform_super_admin'));

CREATE POLICY "Clinic staff manage followups" ON public.follow_ups
    FOR ALL USING (clinic_id = public.get_auth_clinic_id())
    WITH CHECK (clinic_id = public.get_auth_clinic_id());

CREATE POLICY "Doctor access followups" ON public.follow_ups
    FOR SELECT USING (doctor_id = public.get_auth_doctor_id());


-- ===================================================
-- PART 2: Revoke anon EXECUTE from authenticated-only functions
--         Auth helper functions keep anon EXECUTE so that RLS
--         policies on public-accessible tables can evaluate them
--         (helpers return NULL for anon → no rows → safe).
-- ===================================================

-- Business RPCs — should require authentication
REVOKE EXECUTE ON FUNCTION public.adjust_wallet_balance(uuid, text, numeric, text, numeric, jsonb) FROM anon;
REVOKE EXECUTE ON FUNCTION public.check_for_security_anomalies()                                   FROM anon;
REVOKE EXECUTE ON FUNCTION public.custom_access_token_hook(jsonb)                                  FROM anon;
REVOKE EXECUTE ON FUNCTION public.deduct_wallet_credit(uuid, numeric, text, uuid, uuid, text, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.enforce_subscription_marketplace()                               FROM anon;
REVOKE EXECUTE ON FUNCTION public.enroll_walkin_patient(uuid, uuid, text, text, integer, text, text, numeric) FROM anon;
REVOKE EXECUTE ON FUNCTION public.generate_monthly_payouts(integer, integer)                       FROM anon;
REVOKE EXECUTE ON FUNCTION public.generate_slots_from_templates(uuid, integer)                     FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_admin_dashboard_stats()                                      FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_clinic_dashboard_stats(uuid)                                 FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_clinic_revenue_report(uuid, date, date)                      FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_doctor_analytics(uuid, integer)                              FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_doctor_consultations(uuid, integer, integer)                 FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_doctor_earnings(uuid, date, date)                            FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_doctor_patient_history_paginated(uuid, text, integer, integer) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_doctor_todays_schedule(uuid, uuid)                           FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_next_token(uuid, uuid, text)                                 FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_next_token_formatted(uuid, uuid, text)                       FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_todays_appointments(uuid)                                    FROM anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_auth_user()                                           FROM anon;
REVOKE EXECUTE ON FUNCTION public.lock_slot_atomically(uuid, uuid, integer)                        FROM anon;
REVOKE EXECUTE ON FUNCTION public.sync_clinic_patients(uuid)                                       FROM anon;

-- Additional internal/trigger functions missed in first pass
REVOKE EXECUTE ON FUNCTION public.log_audit_event()                                                FROM anon;
REVOKE EXECUTE ON FUNCTION public.log_medical_access(text, uuid, uuid, text, text)                FROM anon;
REVOKE EXECUTE ON FUNCTION public.log_medical_access_auto()                                        FROM anon;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable()                                                FROM anon;
REVOKE EXECUTE ON FUNCTION public.sms_otp_hook(jsonb)                                             FROM anon;

-- Internal-only functions: also revoke from authenticated
-- (auth hooks, trigger wrappers, and scheduled jobs must never be called via the API)
REVOKE EXECUTE ON FUNCTION public.check_for_security_anomalies()        FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.custom_access_token_hook(jsonb)        FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_subscription_marketplace()     FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.generate_monthly_payouts(integer, integer) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_auth_user()                 FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.log_audit_event()                      FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.log_medical_access(text, uuid, uuid, text, text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.log_medical_access_auto()              FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable()                      FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.sms_otp_hook(jsonb)                   FROM authenticated;

-- Keep these for authenticated users (re-affirm):
GRANT EXECUTE ON FUNCTION public.adjust_wallet_balance(uuid, text, numeric, text, numeric, jsonb)    TO authenticated;
GRANT EXECUTE ON FUNCTION public.enroll_walkin_patient(uuid, uuid, text, text, integer, text, text, numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_clinic_dashboard_stats(uuid)                                   TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_clinic_revenue_report(uuid, date, date)                        TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_todays_appointments(uuid)                                      TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_doctor_todays_schedule(uuid, uuid)                             TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_doctor_analytics(uuid, integer)                                TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_doctor_earnings(uuid, date, date)                              TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_doctor_patient_history_paginated(uuid, text, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_stats()                                        TO authenticated;
GRANT EXECUTE ON FUNCTION public.lock_slot_atomically(uuid, uuid, integer)                          TO authenticated;
GRANT EXECUTE ON FUNCTION public.sync_clinic_patients(uuid)                                         TO authenticated;

-- OTP verification — must stay accessible to anon (pre-auth flow)
GRANT EXECUTE ON FUNCTION public.increment_verify_attempts(uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.increment_verify_attempts(uuid) TO authenticated;

-- Auth helper functions — keep anon EXECUTE so RLS on public tables works.
-- (They return NULL for anon → safe; revoke would break public table queries.)
GRANT EXECUTE ON FUNCTION public.get_auth_role()        TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_auth_tenant_id()   TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_auth_doctor_id()   TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_auth_clinic_id()   TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_auth_hospital_id() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_hospital_admin()    TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_clinic_admin()      TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_platform_admin()    TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_member_of_tenant(uuid) TO anon, authenticated;


-- ===================================================
-- PART 3: Fix storage bucket listing
--         Drop broad SELECT policies on storage.objects for public
--         buckets. Objects remain accessible via their public URL.
--         Listing all files (directory browsing) is unnecessary.
-- ===================================================

-- doctor-images bucket
DROP POLICY IF EXISTS "Public Read Doctor Images"  ON storage.objects;

-- hospital-images bucket
DROP POLICY IF EXISTS "Public Read Hospital Images" ON storage.objects;

-- profile-images bucket
DROP POLICY IF EXISTS "Profile images are publicly readable" ON storage.objects;
DROP POLICY IF EXISTS "Public Read Access"                   ON storage.objects;

-- Drop the narrowed authenticated SELECT policies too: any broad SELECT on storage.objects
-- for a public bucket still allows directory listing regardless of the role restriction.
-- Public buckets serve object URLs directly without needing a storage.objects SELECT policy.
DROP POLICY IF EXISTS "Authenticated read profile images"  ON storage.objects;
DROP POLICY IF EXISTS "Authenticated read doctor images"   ON storage.objects;
DROP POLICY IF EXISTS "Authenticated read hospital images" ON storage.objects;
-- No replacement policies created — public URL access works without storage.objects SELECT grants.
