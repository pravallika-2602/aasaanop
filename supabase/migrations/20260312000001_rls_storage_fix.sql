-- 1. Correcting Patient RLS Policies to use auth.uid()
DROP POLICY IF EXISTS "Patients can view own record" ON public.patients;
DROP POLICY IF EXISTS "Patients can update own record" ON public.patients;

CREATE POLICY "Patients can view own record" ON public.patients
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Patients can update own record" ON public.patients
  FOR UPDATE USING (auth.uid() = id);

-- 2. Ensure Storage Buckets match patientService usage
INSERT INTO storage.buckets (id, name, public) 
VALUES 
    ('profile-images', 'profile-images', true),
    ('medical-reports', 'medical-reports', false),
    ('prescriptions', 'prescriptions', false)
ON CONFLICT (id) DO NOTHING;

-- 3. Storage RLS for profile-images (public read)
DROP POLICY IF EXISTS "Public Read Access" ON storage.objects;
CREATE POLICY "Public Read Access" ON storage.objects FOR SELECT USING (bucket_id = 'profile-images');

DROP POLICY IF EXISTS "Patient Upload Avatar" ON storage.objects;
CREATE POLICY "Patient Upload Avatar" ON storage.objects FOR INSERT 
WITH CHECK (
    bucket_id = 'profile-images' AND 
    (storage.foldername(name))[1] = auth.uid()::text
);

-- 4. Storage RLS for medical-reports (private, owner only)
DROP POLICY IF EXISTS "Patient Read Own Reports" ON storage.objects;
CREATE POLICY "Patient Read Own Reports" ON storage.objects FOR SELECT 
USING (
    bucket_id = 'medical-reports' AND 
    (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Patient Upload Own Reports" ON storage.objects;
CREATE POLICY "Patient Upload Own Reports" ON storage.objects FOR INSERT 
WITH CHECK (
    bucket_id = 'medical-reports' AND 
    (storage.foldername(name))[1] = auth.uid()::text
);
