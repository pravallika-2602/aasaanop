-- ===================================================
-- AASAANOP - Performance & JWT Optimization
-- Implementation: Membership Indexing and Access Hardening
-- ===================================================

-- 1. SCALABLE INDEXING (Fix 2)
-- Guarantees O(log N) performance for membership lookups
-- This speeds up BOTH our DB RLS fallback and our application-layer lookups
CREATE INDEX IF NOT EXISTS memberships_user_tenant_idx 
    ON public.memberships (user_id, tenant_id);

-- 2. PROFILE ACCESS HARDENING
-- Ensure that even for profiles, users cannot view other profiles without reason
DROP POLICY IF EXISTS "Profiles: View own or by tenant membership" ON public.profiles;

CREATE POLICY "Profiles are viewable by tenant members" ON public.profiles
    FOR SELECT USING (
        auth.uid() = id -- Self
        OR EXISTS (
            -- Members of the same tenant can view each other
            SELECT 1 FROM public.memberships m1
            JOIN public.memberships m2 ON m1.tenant_id = m2.tenant_id
            WHERE m1.user_id = auth.uid() AND m2.user_id = profiles.id
        )
        OR is_platform_admin()
    );

-- 3. MEDICAL ACCESS LOGGING (Auto-Inject IP)
-- Enhance the logging function to capture request context more reliably
CREATE OR REPLACE FUNCTION public.log_medical_access_auto() 
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.medical_access_audit (
        accessor_id,
        accessor_role,
        entity_type,
        entity_id,
        patient_id,
        ip_address
    ) VALUES (
        auth.uid(),
        (auth.jwt() -> 'user_metadata' ->> 'role'),
        TG_ARGV[0], -- 'medical_report' or 'prescription'
        NEW.id,
        NEW.patient_id,
        current_setting('request.headers', true)::jsonb ->> 'x-forwarded-for'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
