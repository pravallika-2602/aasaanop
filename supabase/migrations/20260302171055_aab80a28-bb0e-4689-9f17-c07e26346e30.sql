
-- Add new columns to patients table
ALTER TABLE public.patients 
  ADD COLUMN IF NOT EXISTS blood_type text,
  ADD COLUMN IF NOT EXISTS profile_image text,
  ADD COLUMN IF NOT EXISTS medical_conditions text[] NOT NULL DEFAULT '{}';

-- Create public storage bucket for profile images
INSERT INTO storage.buckets (id, name, public)
VALUES ('profile-images', 'profile-images', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users (with patient_id in JWT) to upload their own profile images
CREATE POLICY "Patients can upload profile images"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (
  bucket_id = 'profile-images'
  AND (storage.foldername(name))[1] = ((current_setting('request.jwt.claims', true)::jsonb ->> 'patient_id'))
);

-- Allow public read access to profile images
CREATE POLICY "Profile images are publicly readable"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'profile-images');

-- Allow patients to update/delete their own profile images
CREATE POLICY "Patients can update own profile images"
ON storage.objects FOR UPDATE
TO anon, authenticated
USING (
  bucket_id = 'profile-images'
  AND (storage.foldername(name))[1] = ((current_setting('request.jwt.claims', true)::jsonb ->> 'patient_id'))
);

CREATE POLICY "Patients can delete own profile images"
ON storage.objects FOR DELETE
TO anon, authenticated
USING (
  bucket_id = 'profile-images'
  AND (storage.foldername(name))[1] = ((current_setting('request.jwt.claims', true)::jsonb ->> 'patient_id'))
);
