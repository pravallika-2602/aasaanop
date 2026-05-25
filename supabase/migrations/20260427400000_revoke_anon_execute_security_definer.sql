-- ===================================================
-- AASAANOP - Revoke anon/authenticated EXECUTE on SECURITY DEFINER Functions
-- Addresses Supabase linter warnings:
--   lint 0028: anon_security_definer_function_executable
--   lint 0029: authenticated_security_definer_function_executable
--
-- Strategy:
--   1. Revoke EXECUTE from `anon` for ALL SECURITY DEFINER functions.
--      No function should be callable without authentication.
--   2. Revoke EXECUTE from `authenticated` for internal/trigger/admin-only
--      functions that must NOT be callable directly via /rest/v1/rpc/.
--      These functions should only be invoked by Postgres triggers, the
--      postgres superuser role, or Edge Functions using the service_role key.
--   3. Keep EXECUTE for `authenticated` on functions that app users
--      legitimately call (clinic dashboards, slot locking, doctor schedule, etc.)
-- ===================================================


-- ===================================================
-- STEP 1: Revoke EXECUTE from `anon` for ALL flagged functions
--         (anon users must never call any of these directly)
-- ===================================================

REVOKE EXECUTE ON FUNCTION public.adjust_wallet_balance(uuid, text, numeric, text, numeric, jsonb)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.check_for_security_anomalies()
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.deduct_wallet_credit(uuid, numeric, text, uuid, uuid, text, text)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.enforce_subscription_marketplace()
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.enroll_walkin_patient(uuid, uuid, text, text, integer, text, text, numeric)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.generate_monthly_payouts(integer, integer)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.generate_slots_from_templates(uuid, integer)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.get_admin_dashboard_stats()
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.get_auth_clinic_id()
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.get_auth_doctor_id()
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.get_auth_hospital_id()
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.get_auth_role()
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.get_auth_tenant_id()
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.get_clinic_dashboard_stats(uuid)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.get_clinic_revenue_report(uuid, date, date)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.get_doctor_analytics(uuid, integer)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.get_doctor_consultations(uuid, integer, integer)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.get_doctor_earnings(uuid, date, date)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.get_doctor_patient_history_paginated(uuid, text, integer, integer)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.get_doctor_todays_schedule(uuid, uuid)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.get_next_token(uuid, uuid, text)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.get_next_token_formatted(uuid, uuid, text)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.get_todays_appointments(uuid)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.handle_new_auth_user()
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.increment_verify_attempts(uuid)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.is_clinic_admin()
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.is_hospital_admin()
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.is_member_of_tenant(uuid)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.is_platform_admin()
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.lock_slot_atomically(uuid, uuid, integer)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.log_audit_event()
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.log_medical_access(text, uuid, uuid, text, text)
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.log_medical_access_auto()
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.rls_auto_enable()
    FROM anon;

REVOKE EXECUTE ON FUNCTION public.sync_clinic_patients(uuid)
    FROM anon;


-- ===================================================
-- STEP 2: Revoke EXECUTE from `authenticated` for internal/admin-only
--         functions that must not be called directly via REST API.
--         These are:
--           - Financial mutation functions (should only go via Edge Functions)
--           - Admin-only operations (service_role only)
--           - Trigger-only functions
--           - RLS helper functions (used internally by Postgres, not REST)
--           - Security/audit logging (trigger-driven only)
-- ===================================================

-- Financial mutation — must only be called via Edge Functions (service_role)
REVOKE EXECUTE ON FUNCTION public.adjust_wallet_balance(uuid, text, numeric, text, numeric, jsonb)
    FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.deduct_wallet_credit(uuid, numeric, text, uuid, uuid, text, text)
    FROM authenticated;

-- Admin/platform-level operations — service_role/postgres only
REVOKE EXECUTE ON FUNCTION public.check_for_security_anomalies()
    FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.generate_monthly_payouts(integer, integer)
    FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.get_admin_dashboard_stats()
    FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.rls_auto_enable()
    FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.sync_clinic_patients(uuid)
    FROM authenticated;

-- Subscription enforcement — trigger-driven only (called by Postgres triggers)
REVOKE EXECUTE ON FUNCTION public.enforce_subscription_marketplace()
    FROM authenticated;

-- Trigger-only functions — never called via REST
REVOKE EXECUTE ON FUNCTION public.handle_new_auth_user()
    FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.log_audit_event()
    FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.log_medical_access_auto()
    FROM authenticated;

-- RLS helper functions — used internally by Postgres row-level security,
-- not via REST. Revoking REST access does not affect RLS evaluation.
REVOKE EXECUTE ON FUNCTION public.get_auth_clinic_id()
    FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.get_auth_doctor_id()
    FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.get_auth_hospital_id()
    FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.get_auth_role()
    FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.get_auth_tenant_id()
    FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.is_clinic_admin()
    FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.is_hospital_admin()
    FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.is_member_of_tenant(uuid)
    FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.is_platform_admin()
    FROM authenticated;

-- Slot generation — should only be triggered by admin/service_role jobs
REVOKE EXECUTE ON FUNCTION public.generate_slots_from_templates(uuid, integer)
    FROM authenticated;

-- Medical access logging — should be triggered by service_role/Edge Functions only
REVOKE EXECUTE ON FUNCTION public.log_medical_access(text, uuid, uuid, text, text)
    FROM authenticated;


-- ===================================================
-- STEP 3: Grant EXECUTE to `authenticated` only where legitimate direct
--         REST/RPC calls are expected from signed-in app users.
--
--   lock_slot_atomically     - authenticated patients booking slots
--   enroll_walkin_patient    - clinic staff enrolling walk-in patients
--   get_next_token           - clinic staff generating patient tokens
--   get_next_token_formatted - clinic staff generating formatted tokens
--   get_todays_appointments  - clinic staff viewing today's queue
--   get_clinic_dashboard_stats   - clinic admins viewing dashboard
--   get_clinic_revenue_report    - clinic admins viewing revenue
--   get_doctor_todays_schedule   - doctors viewing their schedule
--   get_doctor_analytics         - doctors viewing their analytics
--   get_doctor_consultations     - doctors viewing consultation list
--   get_doctor_earnings          - doctors viewing earnings
--   get_doctor_patient_history_paginated - doctors viewing patient history
--   increment_verify_attempts    - OTP verification flow (anon→authenticated transition)
-- ===================================================

GRANT EXECUTE ON FUNCTION public.lock_slot_atomically(uuid, uuid, integer)
    TO authenticated;

GRANT EXECUTE ON FUNCTION public.enroll_walkin_patient(uuid, uuid, text, text, integer, text, text, numeric)
    TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_next_token(uuid, uuid, text)
    TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_next_token_formatted(uuid, uuid, text)
    TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_todays_appointments(uuid)
    TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_clinic_dashboard_stats(uuid)
    TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_clinic_revenue_report(uuid, date, date)
    TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_doctor_todays_schedule(uuid, uuid)
    TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_doctor_analytics(uuid, integer)
    TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_doctor_consultations(uuid, integer, integer)
    TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_doctor_earnings(uuid, date, date)
    TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_doctor_patient_history_paginated(uuid, text, integer, integer)
    TO authenticated;

-- increment_verify_attempts: needed for OTP verification even before
-- a user is fully authenticated (anon→authenticated transition).
-- Keep for authenticated; the anon grant below handles pre-auth flow.
GRANT EXECUTE ON FUNCTION public.increment_verify_attempts(uuid)
    TO authenticated;

-- Special case: increment_verify_attempts is part of the OTP login flow
-- and is called before a session is established. Grant to anon only for
-- this specific function.
GRANT EXECUTE ON FUNCTION public.increment_verify_attempts(uuid)
    TO anon;
