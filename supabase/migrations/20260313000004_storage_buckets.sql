-- ===================================================
-- AASAANOP - Storage Infrastructure & Bucket Configuration
-- ===================================================

-- 1. Create Essential Buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
    ('medical-reports', 'medical-reports', false, 5242880, '{application/pdf,image/jpeg,image/png,image/webp}'),
    ('doctor-profiles', 'doctor-profiles', true, 2097152, '{image/*}'),
    ('hospital-assets', 'hospital-assets', true, 5242880, '{image/*}'),
    ('patient-assets', 'patient-assets', false, 2097152, '{image/*}')
ON CONFLICT (id) DO UPDATE SET 
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Storage RLS Policies
-- Medical Reports (Private)
DO $$ BEGIN
    DROP POLICY IF EXISTS "Users can view own reports" ON storage.objects;
    CREATE POLICY "Users can view own reports" ON storage.objects 
    FOR SELECT TO authenticated 
    USING (
        bucket_id = 'medical-reports' AND 
        (
            auth.uid() = owner OR 
            (auth.jwt() -> 'user_metadata' ->> 'doctor_id')::uuid IS NOT NULL OR 
            (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid IS NOT NULL
        )
    );

    DROP POLICY IF EXISTS "Doctors can upload reports" ON storage.objects;
    CREATE POLICY "Doctors can upload reports" ON storage.objects 
    FOR INSERT TO authenticated 
    WITH CHECK (
        bucket_id = 'medical-reports' AND 
        (auth.jwt() -> 'user_metadata' ->> 'doctor_id')::uuid IS NOT NULL
    );
END $$;

-- Public Assets
DO $$ BEGIN
    DROP POLICY IF EXISTS "Public view assets" ON storage.objects;
    CREATE POLICY "Public view assets" ON storage.objects 
    FOR SELECT TO public 
    USING (bucket_id IN ('doctor-profiles', 'hospital-assets'));
END $$;
