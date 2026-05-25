-- Fix storage.objects policies for profile-images to use auth.uid() 
-- instead of looking for patient_id at the root of the JWT

DROP POLICY IF EXISTS "Patients can upload profile images" ON storage.objects;
DROP POLICY IF EXISTS "Patients can update own profile images" ON storage.objects;
DROP POLICY IF EXISTS "Patients can delete own profile images" ON storage.objects;

CREATE POLICY "Patients can upload profile images"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (
  bucket_id = 'profile-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Patients can update own profile images"
ON storage.objects FOR UPDATE
TO anon, authenticated
USING (
  bucket_id = 'profile-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Patients can delete own profile images"
ON storage.objects FOR DELETE
TO anon, authenticated
USING (
  bucket_id = 'profile-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
