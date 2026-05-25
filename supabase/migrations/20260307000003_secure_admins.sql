-- ===================================================
-- AASAANOP - Secure Admin Management
-- ===================================================

-- 1. ADMIN ACCOUNTS TABLE (Source of Truth for Roles)
CREATE TABLE IF NOT EXISTS public.admin_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('platform_admin', 'platform_super_admin', 'hospital_admin')),
    hospital_id UUID REFERENCES public.hospitals(id), -- Only for hospital_admin
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.admin_accounts ENABLE ROW LEVEL SECURITY;

-- Only platform_super_admin can manage admin accounts
CREATE POLICY "Super Admins manage all admins" ON public.admin_accounts
    FOR ALL USING (
        (auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_super_admin'
    );

-- Admins can view their own record
CREATE POLICY "Admins view own record" ON public.admin_accounts
    FOR SELECT USING (
        email = auth.jwt() ->> 'email'
    );

-- 2. SEED INITIAL SUPER ADMIN
-- Note: You must still sign up this email in Supabase Auth separately
INSERT INTO public.admin_accounts (email, role)
VALUES ('admin@aasaanop.in', 'platform_super_admin')
ON CONFLICT (email) DO NOTHING;

-- 3. RLS FIX FOR CLINIC STAFF (Standardizing Role Claims)
-- Ensure clinic staff login uses the same metadata structure
DROP POLICY IF EXISTS "Clinic Owner manage clinic staff" ON public.clinic_staff;
CREATE POLICY "Clinic Owner manage clinic staff" ON public.clinic_staff
  FOR ALL USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'clinic' 
    AND (auth.jwt() -> 'user_metadata' ->> 'tenant_id')::uuid = clinic_id
  );
