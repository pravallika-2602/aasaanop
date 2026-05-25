-- ===================================================
-- AASAANOP - Multi-Tenant RLS Optimization
-- Uses JWT tenant_ids array for O(1) membership checks
-- ===================================================

-- Helper function to check if a tenant_id is in the user's authorized list
CREATE OR REPLACE FUNCTION public.is_member_of_tenant(p_tenant_id UUID) 
RETURNS BOOLEAN AS $$
DECLARE
    auth_tenant_ids JSONB;
BEGIN
    -- Get the array of tenant IDs from the JWT claims
    auth_tenant_ids := (auth.jwt() -> 'user_metadata' -> 'tenant_ids');
    
    -- If the array exists in JWT, use it for a fast check
    IF auth_tenant_ids IS NOT NULL AND jsonb_array_length(auth_tenant_ids) > 0 THEN
        RETURN auth_tenant_ids @> jsonb_build_array(p_tenant_id::text);
    END IF;

    -- Fallback: If JWT doesn't have the array (legacy or platform admin), 
    -- check the memberships table or platform admin status
    RETURN (
        is_platform_admin() OR 
        EXISTS (SELECT 1 FROM public.memberships WHERE user_id = auth.uid() AND tenant_id = p_tenant_id)
    );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- 1. OPTIMIZE BOOKINGS RLS
DROP POLICY IF EXISTS "Tenant members can view tenant bookings" ON public.bookings;
CREATE POLICY "Tenant members access tenant bookings" ON public.bookings
    FOR SELECT USING (
        is_member_of_tenant(tenant_id) 
        OR patient_id = auth.uid()
        OR is_platform_admin()
    );

-- 2. OPTIMIZE MEDICAL REPORTS RLS
DROP POLICY IF EXISTS "Tenant members can view tenant medical reports" ON public.medical_reports;
CREATE POLICY "Tenant members access medical records" ON public.medical_reports
    FOR SELECT USING (
        -- Check if user is a member of the tenant associated with the report's booking
        EXISTS (
            SELECT 1 FROM public.bookings b 
            WHERE b.id = booking_id AND is_member_of_tenant(b.tenant_id)
        )
        OR patient_id = auth.uid()
        OR is_platform_admin()
    );

-- 3. OPTIMIZE CLINIC QUEUES
DROP POLICY IF EXISTS "Clinic Admin full access own queue" ON public.clinic_queues;
CREATE POLICY "Tenant members manage own queue" ON public.clinic_queues
    FOR ALL USING (
        is_member_of_tenant(clinic_id)
        OR is_platform_admin()
    );

-- 4. OPTIMIZE HOSPITALS/CLINICS (OWNERSHIP)
DROP POLICY IF EXISTS "Hospital Admin can update own hospital" ON public.hospitals;
CREATE POLICY "Tenant members manage hospital" ON public.hospitals
    FOR UPDATE USING (is_member_of_tenant(id) OR is_platform_admin());

DROP POLICY IF EXISTS "Clinic Admin access on own clinic" ON public.clinics;
CREATE POLICY "Tenant members manage clinic" ON public.clinics
    FOR ALL USING (is_member_of_tenant(id) OR is_platform_admin());
