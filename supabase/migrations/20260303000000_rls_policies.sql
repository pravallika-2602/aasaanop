-- ===================================================
-- AASAANOP - Global RLS Policies for Roles
-- ===================================================

-- Create clinics table if not exists (since Phase 1 needs it for RLS)
CREATE TABLE IF NOT EXISTS public.clinics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  city_id UUID NOT NULL REFERENCES public.cities(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.clinics ENABLE ROW LEVEL SECURITY;

-- 1. HOSPITALS
-- Platform Admin has full access
CREATE POLICY "Platform Admin full access on hospitals" ON public.hospitals
  FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin');

-- Hospital Admin can update own hospital
CREATE POLICY "Hospital Admin can update own hospital" ON public.hospitals
  FOR UPDATE USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'hospital_admin' 
    AND (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = id
  );

-- 2. CLINICS
-- Platform Admin has full access
CREATE POLICY "Platform Admin full access on clinics" ON public.clinics
  FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin');

-- Clinic Admin can view and update own clinic
CREATE POLICY "Clinic Admin access on own clinic" ON public.clinics
  FOR ALL USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'clinic' 
    AND (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = id
  );

-- Clinics are publicly readable
CREATE POLICY "Active clinics are publicly readable" ON public.clinics
  FOR SELECT USING (is_active = true);

-- 3. DOCTORS
-- Platform Admin has full access
CREATE POLICY "Platform Admin full access on doctors" ON public.doctors
  FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin');

-- Hospital Admin can manage their hospital's doctors
CREATE POLICY "Hospital Admin access on doctors" ON public.doctors
  FOR ALL USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'hospital_admin' 
    AND (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = hospital_id
  );

-- Doctor can view/update their own profile
CREATE POLICY "Doctor access own profile" ON public.doctors
  FOR UPDATE USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'doctor' 
    AND id = (auth.jwt() -> 'user_metadata' ->> 'doctor_id')::uuid
  );

-- 4. BOOKINGS (Appointments)
-- Platform Admin has full access
CREATE POLICY "Platform Admin full access on bookings" ON public.bookings
  FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin');

-- Hospital Admin can view their hospital's bookings
CREATE POLICY "Hospital Admin view bookings" ON public.bookings
  FOR SELECT USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'hospital_admin' 
    AND (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = hospital_id
  );

-- Doctor can view their own bookings
CREATE POLICY "Doctor view own bookings" ON public.bookings
  FOR SELECT USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'doctor' 
    AND (auth.jwt() -> 'user_metadata' ->> 'doctor_id')::uuid = doctor_id
  );
