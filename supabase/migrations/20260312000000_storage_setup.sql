-- 1. Create Storage Buckets
INSERT INTO storage.buckets (id, name, public) 
VALUES 
    ('avatars', 'avatars', true),
    ('hospitals', 'hospitals', true),
    ('doctors', 'doctors', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Storage RLS Policies
-- Allow public read access to all buckets
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
CREATE POLICY "Public Access" ON storage.objects FOR SELECT USING (bucket_id IN ('avatars', 'hospitals', 'doctors'));

-- Allow patients to upload their own avatars
DROP POLICY IF EXISTS "Patient Avatar Upload" ON storage.objects;
CREATE POLICY "Patient Avatar Upload" ON storage.objects FOR INSERT 
WITH CHECK (
    bucket_id = 'avatars' AND 
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'patient' AND
    (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow admins to manage hospital and doctor images
DROP POLICY IF EXISTS "Admin Hospital Management" ON storage.objects;
CREATE POLICY "Admin Hospital Management" ON storage.objects FOR ALL 
USING (
    bucket_id = 'hospitals' AND 
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin'
);

DROP POLICY IF EXISTS "Admin Doctor Management" ON storage.objects;
CREATE POLICY "Admin Doctor Management" ON storage.objects FOR ALL 
USING (
    bucket_id = 'doctors' AND 
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin'
);
