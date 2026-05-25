-- Create additional buckets for Hospital and Doctor images
INSERT INTO storage.buckets (id, name, public) 
VALUES 
    ('hospital-images', 'hospital-images', true),
    ('doctor-images', 'doctor-images', true)
ON CONFLICT (id) DO NOTHING;

-- RLS for Public Read
DROP POLICY IF EXISTS "Public Read Hospital Images" ON storage.objects;
CREATE POLICY "Public Read Hospital Images" ON storage.objects FOR SELECT USING (bucket_id = 'hospital-images');

DROP POLICY IF EXISTS "Public Read Doctor Images" ON storage.objects;
CREATE POLICY "Public Read Doctor Images" ON storage.objects FOR SELECT USING (bucket_id = 'doctor-images');

-- RLS for Admin Management
DROP POLICY IF EXISTS "Admin All Hospital Images" ON storage.objects;
CREATE POLICY "Admin All Hospital Images" ON storage.objects FOR ALL 
USING (
    bucket_id = 'hospital-images' AND 
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin'
);

DROP POLICY IF EXISTS "Admin All Doctor Images" ON storage.objects;
CREATE POLICY "Admin All Doctor Images" ON storage.objects FOR ALL 
USING (
    bucket_id = 'doctor-images' AND 
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin'
);
