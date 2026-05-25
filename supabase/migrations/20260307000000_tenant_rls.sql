-- =========================================================================
-- RLS ENFORCEMENT: Tenant ID & Super Admin Overrides
-- =========================================================================

-- 1. PATIENTS
-- Platform Admin can do anything
CREATE POLICY "Platform Admins have full access to patients" ON public.patients
FOR ALL USING (is_platform_admin());

-- Hospital Admin can only view patients who have bookings with their hospital
CREATE POLICY "Hospital Admins can view their patients" ON public.patients
FOR SELECT USING (
    is_hospital_admin() AND id IN (
        SELECT patient_id FROM public.bookings WHERE hospital_id = (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid
    )
);

-- Clinic Admin can only view patients who have bookings with their clinic (tenant_id mapping)
CREATE POLICY "Clinic Admins can view their patients" ON public.patients
FOR SELECT USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'clinic' AND id IN (
        SELECT patient_id FROM public.bookings WHERE hospital_id = (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid
        -- In our schema, clinic_id might be mapped inside hospital_id for diagnostic centers/clinics,
        -- or directly via diagnostic_center_id / clinic_id relations.
    )
);

-- 2. BOOKINGS
-- Add Clinic tenant support for bookings 
CREATE POLICY "Clinic Admin view bookings" ON public.bookings
FOR ALL USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'clinic' 
    AND (auth.jwt() -> 'user_metadata' ->> 'tenant_id')::uuid = hospital_id
);

-- 3. MEDICAL REPORTS
CREATE POLICY "Platform Admin view all medical reports" ON public.medical_reports
FOR ALL USING (is_platform_admin());

CREATE POLICY "Hospital Admin view tenant medical reports" ON public.medical_reports
FOR SELECT USING (
    is_hospital_admin() AND booking_id IN (
        SELECT id FROM public.bookings WHERE hospital_id = (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid
    )
);

-- 4. PRESCRIPTIONS
CREATE POLICY "Platform Admin view all prescriptions" ON public.prescriptions
FOR ALL USING (is_platform_admin());

CREATE POLICY "Hospital Admin view tenant prescriptions" ON public.prescriptions
FOR SELECT USING (
    is_hospital_admin() AND booking_id IN (
        SELECT id FROM public.bookings WHERE hospital_id = (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid
    )
);

CREATE POLICY "Doctors can view own prescriptions" ON public.prescriptions
FOR ALL USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'doctor' 
    AND doctor_id = (auth.jwt() -> 'user_metadata' ->> 'doctor_id')::uuid
);



-- 6. QUEUES (Clinic Queues)
CREATE POLICY "Platform Admin full access clinic queues" ON public.clinic_queues
FOR ALL USING (is_platform_admin());

CREATE POLICY "Clinic Admin full access own queue" ON public.clinic_queues
FOR ALL USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'clinic' 
    AND clinic_id = (auth.jwt() -> 'user_metadata' ->> 'tenant_id')::uuid
);

