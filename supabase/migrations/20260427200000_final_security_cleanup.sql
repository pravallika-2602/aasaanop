-- ===================================================
-- AASAANOP - Final Security Cleanup (Idempotent)
-- Resolves Supabase linter WARNs. Safe to run even if
-- prior security migrations partially ran.
--
-- After this migration, remaining WARNs are INTENTIONAL:
--   anon: RLS helpers (return NULL for anon = safe),
--         increment_verify_attempts (OTP pre-auth flow)
--   authenticated: business RPCs (clinic/doctor staff API)
-- ===================================================


-- ===================================================
-- PART 1: Fix follow_ups RLS policies
-- (Prior migration may have failed partway through this table,
--  leaving an old user_metadata-based policy in place.)
-- ===================================================
DROP POLICY IF EXISTS "Clinic staff access follow_ups"  ON public.follow_ups;
DROP POLICY IF EXISTS "Clinic staff manage followups"   ON public.follow_ups;
DROP POLICY IF EXISTS "Clinic staff follow_ups"         ON public.follow_ups;
DROP POLICY IF EXISTS "Doctor access followups"         ON public.follow_ups;
DROP POLICY IF EXISTS "Platform admin manage followups" ON public.follow_ups;

CREATE POLICY "Platform admin manage followups" ON public.follow_ups
    FOR ALL USING (public.get_auth_role() IN ('platform_admin', 'platform_super_admin'));

CREATE POLICY "Clinic staff manage followups" ON public.follow_ups
    FOR ALL USING (clinic_id = public.get_auth_clinic_id())
    WITH CHECK (clinic_id = public.get_auth_clinic_id());

CREATE POLICY "Doctor access followups" ON public.follow_ups
    FOR SELECT USING (doctor_id = public.get_auth_doctor_id());


-- ===================================================
-- PART 2: Revoke anon EXECUTE from all business RPCs
-- ===================================================
REVOKE EXECUTE ON FUNCTION public.adjust_wallet_balance(uuid, text, numeric, text, numeric, jsonb)          FROM anon;
REVOKE EXECUTE ON FUNCTION public.check_for_security_anomalies()                                            FROM anon;
REVOKE EXECUTE ON FUNCTION public.custom_access_token_hook(jsonb)                                           FROM anon;
REVOKE EXECUTE ON FUNCTION public.deduct_wallet_credit(uuid, numeric, text, uuid, uuid, text, text)         FROM anon;
REVOKE EXECUTE ON FUNCTION public.enforce_subscription_marketplace()                                        FROM anon;
REVOKE EXECUTE ON FUNCTION public.enroll_walkin_patient(uuid, uuid, text, text, integer, text, text, numeric) FROM anon;
REVOKE EXECUTE ON FUNCTION public.generate_monthly_payouts(integer, integer)                                FROM anon;
REVOKE EXECUTE ON FUNCTION public.generate_slots_from_templates(uuid, integer)                              FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_admin_dashboard_stats()                                               FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_clinic_dashboard_stats(uuid)                                          FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_clinic_revenue_report(uuid, date, date)                               FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_doctor_analytics(uuid, integer)                                       FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_doctor_consultations(uuid, integer, integer)                          FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_doctor_earnings(uuid, date, date)                                     FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_doctor_patient_history_paginated(uuid, text, integer, integer)        FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_doctor_todays_schedule(uuid, uuid)                                    FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_next_token(uuid, uuid, text)                                          FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_next_token_formatted(uuid, uuid, text)                                FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_todays_appointments(uuid)                                             FROM anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_auth_user()                                                    FROM anon;
REVOKE EXECUTE ON FUNCTION public.lock_slot_atomically(uuid, uuid, integer)                                 FROM anon;
REVOKE EXECUTE ON FUNCTION public.log_audit_event()                                                         FROM anon;
REVOKE EXECUTE ON FUNCTION public.log_medical_access(text, uuid, uuid, text, text)                         FROM anon;
REVOKE EXECUTE ON FUNCTION public.log_medical_access_auto()                                                 FROM anon;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable()                                                         FROM anon;
REVOKE EXECUTE ON FUNCTION public.sms_otp_hook(jsonb)                                                      FROM anon;
REVOKE EXECUTE ON FUNCTION public.sync_clinic_patients(uuid)                                                FROM anon;


-- ===================================================
-- PART 3: Revoke authenticated EXECUTE from internal-only functions
-- (auth hooks, trigger wrappers, scheduled jobs — never called via REST API)
-- ===================================================
REVOKE EXECUTE ON FUNCTION public.check_for_security_anomalies()                   FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.custom_access_token_hook(jsonb)                  FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_subscription_marketplace()               FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.generate_monthly_payouts(integer, integer)       FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_auth_user()                           FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.log_audit_event()                                FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.log_medical_access(text, uuid, uuid, text, text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.log_medical_access_auto()                        FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable()                                FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.sms_otp_hook(jsonb)                             FROM authenticated;


-- ===================================================
-- PART 4: Re-affirm intended grants
-- ===================================================

-- OTP pre-auth flow — must remain accessible to anon
GRANT EXECUTE ON FUNCTION public.increment_verify_attempts(uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.increment_verify_attempts(uuid) TO authenticated;

-- RLS helpers — anon EXECUTE required so unauthenticated queries on public
-- tables (hospitals, doctors, departments) can evaluate RLS policies.
-- These functions return NULL for anon → no privileged rows returned → safe.
GRANT EXECUTE ON FUNCTION public.get_auth_role()           TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_auth_tenant_id()      TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_auth_doctor_id()      TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_auth_clinic_id()      TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_auth_hospital_id()    TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_hospital_admin()       TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_clinic_admin()         TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_platform_admin()       TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_member_of_tenant(uuid) TO anon, authenticated;

-- Business RPCs — authenticated clinic/doctor/hospital/admin staff need these
GRANT EXECUTE ON FUNCTION public.adjust_wallet_balance(uuid, text, numeric, text, numeric, jsonb)    TO authenticated;
GRANT EXECUTE ON FUNCTION public.deduct_wallet_credit(uuid, numeric, text, uuid, uuid, text, text)   TO authenticated;
GRANT EXECUTE ON FUNCTION public.enroll_walkin_patient(uuid, uuid, text, text, integer, text, text, numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.generate_slots_from_templates(uuid, integer)                        TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_stats()                                         TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_clinic_dashboard_stats(uuid)                                    TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_clinic_revenue_report(uuid, date, date)                         TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_doctor_analytics(uuid, integer)                                 TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_doctor_consultations(uuid, integer, integer)                    TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_doctor_earnings(uuid, date, date)                               TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_doctor_patient_history_paginated(uuid, text, integer, integer)  TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_doctor_todays_schedule(uuid, uuid)                              TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_next_token(uuid, uuid, text)                                    TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_next_token_formatted(uuid, uuid, text)                          TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_todays_appointments(uuid)                                       TO authenticated;
GRANT EXECUTE ON FUNCTION public.lock_slot_atomically(uuid, uuid, integer)                           TO authenticated;
GRANT EXECUTE ON FUNCTION public.sync_clinic_patients(uuid)                                          TO authenticated;


-- ===================================================
-- PART 5: Drop storage SELECT policies on public buckets
-- Objects remain accessible via their public URL.
-- Any SELECT policy on a public bucket enables directory listing.
-- ===================================================
DROP POLICY IF EXISTS "Public Read Doctor Images"            ON storage.objects;
DROP POLICY IF EXISTS "Public Read Hospital Images"          ON storage.objects;
DROP POLICY IF EXISTS "Profile images are publicly readable" ON storage.objects;
DROP POLICY IF EXISTS "Public Read Access"                   ON storage.objects;
DROP POLICY IF EXISTS "Authenticated read profile images"    ON storage.objects;
DROP POLICY IF EXISTS "Authenticated read doctor images"     ON storage.objects;
DROP POLICY IF EXISTS "Authenticated read hospital images"   ON storage.objects;
