-- ===================================================
-- AASAANOP - Platform Security & Roles Stabilization
-- ===================================================

-- 1. DEFINE RLS HELPERS (Previously missing)
CREATE OR REPLACE FUNCTION public.is_platform_admin() 
RETURNS BOOLEAN AS $$
  SELECT (auth.jwt() -> 'user_metadata' ->> 'role') IN ('platform_admin', 'platform_super_admin');
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_hospital_admin() 
RETURNS BOOLEAN AS $$
  SELECT (auth.jwt() -> 'user_metadata' ->> 'role') = 'hospital_admin';
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_clinic_admin() 
RETURNS BOOLEAN AS $$
  SELECT (auth.jwt() -> 'user_metadata' ->> 'role') = 'clinic';
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- 2. DOCTOR SCHEMA REPAIR
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'doctors' AND column_name = 'phone'
    ) THEN
        ALTER TABLE public.doctors ADD COLUMN phone TEXT UNIQUE;
        ALTER TABLE public.doctors ADD COLUMN role TEXT DEFAULT 'doctor';
        ALTER TABLE public.doctors ADD COLUMN clinic_id UUID REFERENCES public.clinics(id);
    END IF;
END $$;

-- 3. AUDIT REINFORCEMENT
-- Ensure clinic staff use correct role-based pattern
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'clinic_staff' AND column_name = 'hospital_id'
    ) THEN
        ALTER TABLE public.clinic_staff ADD COLUMN hospital_id UUID REFERENCES public.hospitals(id);
    END IF;
END $$;

-- 4. TENANT ACCESS LOGGING
CREATE TABLE IF NOT EXISTS public.auth_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    role TEXT NOT NULL,
    tenant_id UUID,
    ip_address TEXT,
    event TEXT NOT NULL, -- 'login', 'token_refresh', 'logout'
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 5. RLS UPDATES FOR NEW FUNCTIONS
-- Example: Doctors
DROP POLICY IF EXISTS "Active doctors are publicly readable" ON public.doctors;
CREATE POLICY "Public can view active doctors" ON public.doctors
    FOR SELECT USING (is_active = true);

CREATE POLICY "Platform Admin manage doctors" ON public.doctors
    FOR ALL USING (is_platform_admin());

CREATE POLICY "Hospital Admin manage their doctors" ON public.doctors
    FOR ALL USING (
        is_hospital_admin() 
        AND hospital_id = (auth.jwt() -> 'user_metadata' ->> 'tenant_id')::uuid
    );

ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view audit logs" ON public.auth_audit_logs
    FOR SELECT USING (is_platform_admin());
