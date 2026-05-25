-- ===================================================
-- AASAANOP - Comprehensive Fixes
-- 1. Add created_at to medical_reports (baseline only had uploaded_at)
-- 2. Add all missing columns referenced by application code
-- 3. Re-apply grants for all RPC functions (idempotent safety net)
-- 4. Widen status constraints to match app usage
-- ===================================================

-- -------------------------------------------------------
-- 1. medical_reports: add created_at (was missing; service used uploaded_at)
-- -------------------------------------------------------
ALTER TABLE public.medical_reports
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();

-- Backfill existing rows from uploaded_at
UPDATE public.medical_reports
    SET created_at = uploaded_at
    WHERE created_at IS NULL;

-- Add missing columns referenced by getPrescriptions query
ALTER TABLE public.medical_reports
    ADD COLUMN IF NOT EXISTS uploaded_by_clinic_id UUID REFERENCES public.clinics(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS report_type TEXT DEFAULT 'report',
    ADD COLUMN IF NOT EXISTS report_data JSONB,
    ADD COLUMN IF NOT EXISTS file_url TEXT,
    ADD COLUMN IF NOT EXISTS doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS notes TEXT;

-- -------------------------------------------------------
-- 2. Ensure get_auth_clinic_id() helper exists (idempotent)
--    Defined in security_hardening_v2; repeated here for safety.
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_auth_clinic_id() RETURNS uuid AS $$
    SELECT COALESCE(
        (auth.jwt()->'app_metadata'->>'clinic_id')::uuid,
        (
            SELECT clinic_id
            FROM public.clinic_staff
            WHERE phone = (SELECT phone FROM auth.users WHERE id = auth.uid())
            AND is_active = true
            LIMIT 1
        )
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.get_auth_clinic_id() TO authenticated;

-- -------------------------------------------------------
-- 4. Ensure medical_reports RLS allows clinic uploads
-- -------------------------------------------------------
DROP POLICY IF EXISTS "Clinics can insert prescriptions" ON public.medical_reports;
CREATE POLICY "Clinics can insert prescriptions"
    ON public.medical_reports FOR INSERT
    WITH CHECK (
        uploaded_by_clinic_id = public.get_auth_clinic_id()
    );

DROP POLICY IF EXISTS "Clinics can read own prescriptions" ON public.medical_reports;
CREATE POLICY "Clinics can read own prescriptions"
    ON public.medical_reports FOR SELECT
    USING (
        uploaded_by_clinic_id = public.get_auth_clinic_id()
        OR patient_id IN (
            SELECT id FROM public.patients
            WHERE clinic_id = public.get_auth_clinic_id()
        )
    );

DROP POLICY IF EXISTS "Doctors can read their prescriptions" ON public.medical_reports;
CREATE POLICY "Doctors can read their prescriptions"
    ON public.medical_reports FOR SELECT
    USING (doctor_id = public.get_auth_doctor_id());

-- -------------------------------------------------------
-- 5. Broad grant re-apply (idempotent â€” safe to run multiple times)
-- -------------------------------------------------------
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon;

-- Specific function grants for PostgREST resolution
GRANT EXECUTE ON FUNCTION public.get_clinic_dashboard_stats(UUID)            TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_todays_appointments(UUID)               TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_clinic_revenue_report(UUID, DATE, DATE) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sync_clinic_patients(UUID)                  TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_doctor_todays_schedule(UUID, UUID)      TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_doctor_analytics(UUID, INTEGER)         TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_doctor_patient_history_paginated(UUID, TEXT, INTEGER, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_doctor_earnings(UUID, DATE, DATE)       TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_stats()                 TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_auth_clinic_id()                        TO authenticated;

-- -------------------------------------------------------
-- 6. clinic_queues: widen status constraint to include all app-used statuses
-- -------------------------------------------------------
ALTER TABLE public.clinic_queues DROP CONSTRAINT IF EXISTS clinic_queues_status_check;
ALTER TABLE public.clinic_queues ADD CONSTRAINT clinic_queues_status_check
    CHECK (status IN (
        'waiting', 'called', 'arrived', 'in_consultation',
        'completed', 'cancelled', 'no_show'
    ));

-- -------------------------------------------------------
-- 7. bookings: widen status constraint to include all app-used statuses
-- -------------------------------------------------------
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_status_check
    CHECK (status IN (
        'pending', 'confirmed', 'completed', 'cancelled',
        'payment_failed', 'disputed', 'refund_pending',
        'arrived', 'no_show', 'in_consultation'
    ));

-- -------------------------------------------------------
-- 8. Follow-ups table: ensure source column accepts 'walkin'
-- -------------------------------------------------------
ALTER TABLE public.follow_ups DROP CONSTRAINT IF EXISTS follow_ups_source_check;
ALTER TABLE public.follow_ups ADD CONSTRAINT follow_ups_source_check
    CHECK (source IN ('marketplace', 'walkin'));

-- -------------------------------------------------------
-- 9. Grant table-level SELECT/INSERT access for clinic workflow
-- -------------------------------------------------------
GRANT SELECT, INSERT, UPDATE ON public.medical_reports TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.follow_ups TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.clinic_queues TO authenticated;
GRANT SELECT ON public.clinics TO authenticated;
GRANT SELECT ON public.doctors TO authenticated;
GRANT SELECT ON public.patients TO authenticated;
GRANT SELECT ON public.bookings TO authenticated;
GRANT SELECT ON public.wallets TO authenticated;
GRANT SELECT ON public.clinic_settings TO authenticated;
GRANT INSERT, UPDATE ON public.clinic_settings TO authenticated;

-- -------------------------------------------------------
-- 10. clinic_settings: ensure table exists with required columns
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.clinic_settings (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id   UUID NOT NULL UNIQUE REFERENCES public.clinics(id) ON DELETE CASCADE,
    schedule    JSONB DEFAULT '{}'::jsonb,
    lunch_break JSONB DEFAULT '{}'::jsonb,
    updated_at  TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.clinic_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Clinic staff manage own settings" ON public.clinic_settings;
CREATE POLICY "Clinic staff manage own settings"
    ON public.clinic_settings
    USING (clinic_id = public.get_auth_clinic_id())
    WITH CHECK (clinic_id = public.get_auth_clinic_id());
