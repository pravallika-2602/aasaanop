-- ============================================================
-- Schema Gap Repair
-- Fixes all critical schema issues found during codebase audit
-- ============================================================

-- 1. EXTEND bookings.status CHECK CONSTRAINT
--    Add 'disputed' and 'refund_pending' statuses needed by admin dispute management
-- ------------------------------------------------------------
ALTER TABLE public.bookings 
    DROP CONSTRAINT IF EXISTS bookings_status_check;

ALTER TABLE public.bookings 
    ADD CONSTRAINT bookings_status_check 
    CHECK (status IN (
        'pending',
        'confirmed',
        'completed',
        'cancelled',
        'payment_failed',
        'disputed',
        'refund_pending'
    ));

-- 2. ADD clinic prescription tracking to medical_reports
--    clinic.service.ts uploads prescriptions and records them with a clinic context
-- ------------------------------------------------------------
ALTER TABLE public.medical_reports 
    ADD COLUMN IF NOT EXISTS uploaded_by_clinic_id UUID REFERENCES public.clinics(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_medical_reports_clinic_id 
    ON public.medical_reports(uploaded_by_clinic_id);

-- 3. FIX revenue_logs — ensure hospital_id and clinic_id both exist
--    hospital.service.ts queries revenue_logs.hospital_id
--    admin.service.ts joins revenue_logs with clinics(name) via clinic_id
-- ------------------------------------------------------------
ALTER TABLE public.revenue_logs 
    ADD COLUMN IF NOT EXISTS hospital_id UUID REFERENCES public.hospitals(id) ON DELETE SET NULL;

ALTER TABLE public.revenue_logs 
    ADD COLUMN IF NOT EXISTS clinic_id UUID REFERENCES public.clinics(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_revenue_logs_hospital_id 
    ON public.revenue_logs(hospital_id);

CREATE INDEX IF NOT EXISTS idx_revenue_logs_clinic_id 
    ON public.revenue_logs(clinic_id);

-- 4. FIX payout_requests — add entity_id column
--    hospital/clinic Payouts.tsx page uses entity_id/entity_type pattern
-- ------------------------------------------------------------
ALTER TABLE public.payout_requests 
    ADD COLUMN IF NOT EXISTS entity_id UUID;

ALTER TABLE public.payout_requests 
    ADD COLUMN IF NOT EXISTS entity_type TEXT CHECK (entity_type IN ('hospital', 'clinic'));

CREATE INDEX IF NOT EXISTS idx_payout_requests_entity 
    ON public.payout_requests(entity_id, entity_type);

-- 5. ADD admin_note to bookings (used in BookingsOverride.tsx admin override feature)
-- ------------------------------------------------------------
ALTER TABLE public.bookings 
    ADD COLUMN IF NOT EXISTS admin_note TEXT;

-- 6. ADD clinical_notes and follow_up_date to bookings
--    AppointmentDetail.tsx saves clinical notes and follow-up date on bookings
-- ------------------------------------------------------------
ALTER TABLE public.bookings 
    ADD COLUMN IF NOT EXISTS clinical_notes TEXT;

ALTER TABLE public.bookings 
    ADD COLUMN IF NOT EXISTS follow_up_date DATE;

-- 7. UPDATE RLS policies for revenue_logs to allow hospital admin read
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "Hosp Admin Revenue" ON public.revenue_logs;
CREATE POLICY "Hosp Admin Revenue" ON public.revenue_logs 
    FOR SELECT USING (
        hospital_id = (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid
        OR (auth.jwt() -> 'app_metadata' ->> 'role') IN ('platform_admin', 'platform_super_admin')
    );

-- Allow clinic owners to see their own revenue (message wallet deductions etc.)
DROP POLICY IF EXISTS "Clinic Revenue Read" ON public.revenue_logs;
CREATE POLICY "Clinic Revenue Read" ON public.revenue_logs
    FOR SELECT USING (
        clinic_id = (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid
        OR (auth.jwt() -> 'app_metadata' ->> 'role') IN ('platform_admin', 'platform_super_admin')
    );

-- 9. CREATE VIEWS to resolve entity names in wallets and payout_logs
--    These tables use entity_id/entity_type (no FK) so PostgREST can't auto-join
-- ------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_wallets_named AS
SELECT
    w.id,
    w.entity_id,
    w.entity_type,
    w.balance,
    w.updated_at,
    CASE
        WHEN w.entity_type = 'hospital' THEN h.name
        WHEN w.entity_type = 'clinic' THEN c.name
        ELSE 'Unknown'
    END AS entity_name
FROM public.wallets w
LEFT JOIN public.hospitals h ON (w.entity_type = 'hospital' AND h.id = w.entity_id)
LEFT JOIN public.clinics c ON (w.entity_type = 'clinic' AND c.id = w.entity_id);

CREATE OR REPLACE VIEW public.v_payout_logs_named AS
SELECT
    pl.id,
    pl.entity_id,
    pl.entity_type,
    pl.amount,
    pl.status,
    pl.payment_ref,
    pl.processed_at,
    pl.period_start,
    pl.period_end,
    pl.created_at,
    CASE
        WHEN pl.entity_type = 'hospital' THEN h.name
        WHEN pl.entity_type = 'clinic' THEN c.name
        ELSE 'Unknown'
    END AS entity_name
FROM public.payout_logs pl
LEFT JOIN public.hospitals h ON (pl.entity_type = 'hospital' AND h.id = pl.entity_id)
LEFT JOIN public.clinics c ON (pl.entity_type = 'clinic' AND c.id = pl.entity_id);

-- Grant read on views to authenticated users (admin service reads these)
GRANT SELECT ON public.v_wallets_named TO authenticated;
GRANT SELECT ON public.v_payout_logs_named TO authenticated;
CREATE POLICY "Clinic Rx Upload" ON public.medical_reports
    FOR INSERT WITH CHECK (
        uploaded_by_clinic_id = (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid
    );

DROP POLICY IF EXISTS "Clinic Rx Read" ON public.medical_reports;
CREATE POLICY "Clinic Rx Read" ON public.medical_reports
    FOR SELECT USING (
        uploaded_by_clinic_id = (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid
        OR patient_id = (auth.jwt() -> 'user_metadata' ->> 'patient_id')::uuid
        OR doctor_id = (auth.jwt() -> 'user_metadata' ->> 'doctor_id')::uuid
        OR (auth.jwt() -> 'app_metadata' ->> 'role') IN ('platform_admin', 'platform_super_admin')
    );
