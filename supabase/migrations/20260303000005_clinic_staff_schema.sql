-- ===================================================
-- AASAANOP - Clinic Staff & Management
-- ===================================================

CREATE TABLE IF NOT EXISTS public.clinic_staff (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  phone TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'receptionist', -- 'owner', 'receptionist'
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.clinic_staff ENABLE ROW LEVEL SECURITY;

-- Platform Admin has full access
CREATE POLICY "Platform Admin manage staff" ON public.clinic_staff
  FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin');

-- Staff can view their own data
CREATE POLICY "Staff view own profile" ON public.clinic_staff
  FOR SELECT USING (phone = (auth.jwt() ->> 'phone'));

-- Clinic Owner can manage staff in their clinic
CREATE POLICY "Clinic Owner manage clinic staff" ON public.clinic_staff
  FOR ALL USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'clinic' 
    AND (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = clinic_id
  );
