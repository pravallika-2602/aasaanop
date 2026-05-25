-- ===================================================
-- AASAANOP - Comprehensive Security & Linter Resilience
-- Fixes: 0015 (User Metadata) & 0011 (Search Path)
-- ===================================================

-- 1. HARDEN CORE HELPERS
CREATE OR REPLACE FUNCTION public.is_platform_admin() 
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (auth.jwt() -> 'user_metadata' ->> 'role') IN ('platform_admin', 'platform_super_admin');
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_hospital_admin() 
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (auth.jwt() -> 'user_metadata' ->> 'role') = 'hospital_admin';
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_clinic_admin() 
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (auth.jwt() -> 'user_metadata' ->> 'role') = 'clinic';
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- 2. SECURE CLAIM EXTRACTORS
CREATE OR REPLACE FUNCTION public.get_auth_tenant_id() RETURNS UUID AS $$
  SELECT (auth.jwt() -> 'user_metadata' ->> 'tenant_id')::uuid;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.get_auth_hospital_id() RETURNS UUID AS $$
  SELECT (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.get_auth_doctor_id() RETURNS UUID AS $$
  SELECT (auth.jwt() -> 'user_metadata' ->> 'doctor_id')::uuid;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- 3. FIX BOOKINGS
DROP POLICY IF EXISTS "Hospital admins can view hospital bookings" ON public.bookings;
DROP POLICY IF EXISTS "Diagnostic admins can view center bookings" ON public.bookings;
DROP POLICY IF EXISTS "Clinic staff can view clinic bookings" ON public.bookings;
DROP POLICY IF EXISTS "Clinic Admin view bookings" ON public.bookings;

CREATE POLICY "Hospital admins can view hospital bookings" ON public.bookings
    FOR SELECT USING (hospital_id = get_auth_hospital_id() OR is_platform_admin());

CREATE POLICY "Clinic staff can view clinic bookings" ON public.bookings
    FOR SELECT USING (hospital_id = get_auth_tenant_id() OR is_platform_admin());

-- 4. FIX HOSPITALS
DROP POLICY IF EXISTS "Hospital admins can view their own hospital" ON public.hospitals;
CREATE POLICY "Hospital admins can view their own hospital" ON public.hospitals
    FOR SELECT USING (id = get_auth_hospital_id() OR is_platform_admin());

-- 5. FIX DOCTORS
DROP POLICY IF EXISTS "Hospital admins can view their own doctors" ON public.doctors;
CREATE POLICY "Hospital admins can view their own doctors" ON public.doctors
    FOR SELECT USING (hospital_id = get_auth_hospital_id() OR is_platform_admin());

DROP POLICY IF EXISTS "Hospital Admin manage their doctors" ON public.doctors;
CREATE POLICY "Hospital Admin manage their doctors" ON public.doctors
    FOR ALL USING ((hospital_id = get_auth_hospital_id() AND is_hospital_admin()) OR is_platform_admin());

-- 6. FIX PATIENTS
DROP POLICY IF EXISTS "Hospital Admins can view their patients" ON public.patients;
DROP POLICY IF EXISTS "Clinic Admins can view their patients" ON public.patients;

CREATE POLICY "Hospital Admins can view their patients" ON public.patients
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.bookings b WHERE b.patient_id = patients.id AND b.hospital_id = get_auth_hospital_id())
        OR is_platform_admin()
    );

-- 7. FIX MEDICAL REPORTS & PRESCRIPTIONS
DROP POLICY IF EXISTS "Hospital Admin view tenant medical reports" ON public.medical_reports;
CREATE POLICY "Hospital Admin view tenant medical reports" ON public.medical_reports
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND b.hospital_id = get_auth_hospital_id())
        OR is_platform_admin()
    );

DROP POLICY IF EXISTS "Hospital Admin view tenant prescriptions" ON public.prescriptions;
DROP POLICY IF EXISTS "Doctors can view own prescriptions" ON public.prescriptions;

CREATE POLICY "Hospital Admin view tenant prescriptions" ON public.prescriptions
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND b.hospital_id = get_auth_hospital_id())
        OR is_platform_admin()
    );

CREATE POLICY "Doctors can view own prescriptions" ON public.prescriptions
    FOR SELECT USING (doctor_id = get_auth_doctor_id() OR is_platform_admin());

-- 8. FIX CLINIC STAFF
DROP POLICY IF EXISTS "Clinic Owner manage clinic staff" ON public.clinic_staff;
CREATE POLICY "Clinic Owner manage clinic staff" ON public.clinic_staff
    FOR ALL USING (clinic_id = get_auth_tenant_id() OR is_platform_admin());

-- 9. FIX ADMIN ACCOUNTS
DROP POLICY IF EXISTS "Super Admins manage all admins" ON public.admin_accounts;
CREATE POLICY "Super Admins manage all admins" ON public.admin_accounts
    FOR ALL USING (is_platform_admin());
