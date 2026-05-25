-- ===================================================
-- AASAANOP - Hospital Doctors Mappings & Departments
-- ===================================================

-- Junction mapping for many-to-many relationship supporting floating doctors
CREATE TABLE IF NOT EXISTS public.hospital_doctors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  mapped_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  is_active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE(hospital_id, doctor_id)
);

ALTER TABLE public.hospital_doctors ENABLE ROW LEVEL SECURITY;

-- Platform Admin full access
CREATE POLICY "Platform Admins full access mappings" ON public.hospital_doctors
  FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin');

-- Hospital Admin can map to their own hospital
CREATE POLICY "Hospital Admins manage their own mappings" ON public.hospital_doctors
  FOR ALL USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'hospital_admin' 
    AND (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = hospital_id
  );

-- Public read for active mappings (to list searching in Patient App)
CREATE POLICY "Active maps publicly readable" ON public.hospital_doctors
  FOR SELECT USING (is_active = true);


-- Departments (Specializations tied to hospital facility config conceptually)
CREATE TABLE IF NOT EXISTS public.departments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Platform Admins full access depts" ON public.departments
  FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin');

CREATE POLICY "Hospital Admins manage their own depts" ON public.departments
  FOR ALL USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'hospital_admin' 
    AND (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = hospital_id
  );

CREATE POLICY "Active depts publicly readable" ON public.departments
  FOR SELECT USING (is_active = true);
