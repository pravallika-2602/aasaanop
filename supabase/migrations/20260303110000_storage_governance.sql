-- Storage Policies for White-Label Assets
-- Ensures doctor profile photos and hospital images are public

-- 1. Create Buckets if they don't exist
INSERT INTO storage.buckets (id, name, public) 
VALUES ('doctor-profiles', 'doctor-profiles', true)
ON CONFLICT (id) DO UPDATE SET public = true;

INSERT INTO storage.buckets (id, name, public) 
VALUES ('hospital-assets', 'hospital-assets', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 2. Public Read Access
CREATE POLICY "Public Read Access" ON storage.objects FOR SELECT TO public USING (bucket_id IN ('doctor-profiles', 'hospital-assets'));

-- 3. Authenticated Upload (Hospital Admins)
CREATE POLICY "Hospital Admin Upload" ON storage.objects FOR INSERT TO authenticated 
WITH CHECK (
  bucket_id IN ('doctor-profiles', 'hospital-assets') 
  AND (auth.jwt() ->> 'role') IN ('hospital_admin', 'platform_admin')
);
