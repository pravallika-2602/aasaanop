-- ===================================================
-- AASAANOP - Self-Access RLS & Security Consolidation
-- Replaces insecure JWT metadata references with auth.uid()
-- ===================================================

-- 1. PATIENTS
DROP POLICY IF EXISTS "Patients can view own record" ON public.patients;
DROP POLICY IF EXISTS "Patients can update own record" ON public.patients;

CREATE POLICY "Patients can view own profile" ON public.patients
    FOR SELECT USING (auth.uid() = id OR is_platform_admin());

CREATE POLICY "Patients can update own profile" ON public.patients
    FOR UPDATE USING (auth.uid() = id OR is_platform_admin());

-- 2. DOCTORS
DROP POLICY IF EXISTS "Doctor access own profile" ON public.doctors;
CREATE POLICY "Doctors can manage own profile" ON public.doctors
    FOR ALL USING (auth.uid() = id OR is_platform_admin());

-- 3. BOOKINGS
DROP POLICY IF EXISTS "Patients can view own bookings" ON public.bookings;
DROP POLICY IF EXISTS "Patients can create own bookings" ON public.bookings;
DROP POLICY IF EXISTS "Patients can update own bookings" ON public.bookings;
DROP POLICY IF EXISTS "Doctor view own bookings" ON public.bookings;

CREATE POLICY "Patients access own bookings" ON public.bookings
    FOR ALL USING (patient_id = auth.uid() OR is_platform_admin());

CREATE POLICY "Doctors access own bookings" ON public.bookings
    FOR SELECT USING (doctor_id = auth.uid() OR is_platform_admin());

-- 4. MEDICAL REPORTS
DROP POLICY IF EXISTS "Patients can view own reports" ON public.medical_reports;
DROP POLICY IF EXISTS "Patients can upload own reports" ON public.medical_reports;
DROP POLICY IF EXISTS "Patients can delete own reports" ON public.medical_reports;

CREATE POLICY "Patients manage own reports" ON public.medical_reports
    FOR ALL USING (patient_id = auth.uid() OR is_platform_admin());

-- 5. PRESCRIPTIONS
DROP POLICY IF EXISTS "Patients can view own prescriptions" ON public.prescriptions;
CREATE POLICY "Patients view own prescriptions" ON public.prescriptions
    FOR SELECT USING (patient_id = auth.uid() OR is_platform_admin());

-- 6. SUPPORT TICKETS & MESSAGES
DROP POLICY IF EXISTS "Patients can view own tickets" ON public.support_tickets;
DROP POLICY IF EXISTS "Patients can create own tickets" ON public.support_tickets;
CREATE POLICY "Patients manage own tickets" ON public.support_tickets
    FOR ALL USING (patient_id = auth.uid() OR is_platform_admin());

DROP POLICY IF EXISTS "Patients can view messages on own tickets" ON public.ticket_messages;
DROP POLICY IF EXISTS "Patients can post messages on own tickets" ON public.ticket_messages;
CREATE POLICY "Patients access own ticket messages" ON public.ticket_messages
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.support_tickets st WHERE st.id = ticket_id AND st.patient_id = auth.uid())
        OR is_platform_admin()
    );

-- 7. STORAGE POLICIES (Hardening)
-- Since we use custom JWTs, we must ensure storage bucket policies use auth.uid() correctly
DROP POLICY IF EXISTS "Patients can upload own medical reports" ON storage.objects;
DROP POLICY IF EXISTS "Patients can view own medical reports" ON storage.objects;
DROP POLICY IF EXISTS "Patients can delete own medical reports" ON storage.objects;
DROP POLICY IF EXISTS "Patients can view own prescriptions storage" ON storage.objects;

CREATE POLICY "Patients manage own medical reports storage" ON storage.objects
    FOR ALL USING (
        bucket_id = 'medical-reports'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "Patients view own prescriptions storage" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'prescriptions'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );
