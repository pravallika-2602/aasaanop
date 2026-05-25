-- ===================================================
-- AASAANOP - Medical Data Access Auditing (HIPAA/Compliance)
-- Tracks every time a sensitive medical record is accessed
-- ===================================================

CREATE TABLE IF NOT EXISTS public.medical_access_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    accessor_id UUID NOT NULL, -- The user/subject ID from auth.uid()
    accessor_role TEXT NOT NULL,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('medical_report', 'prescription')),
    entity_id UUID NOT NULL,
    patient_id UUID NOT NULL,
    action TEXT NOT NULL DEFAULT 'view',
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- RLS: Only admins can view the audit trail
ALTER TABLE public.medical_access_audit ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Platform admins can view medical audit" ON public.medical_access_audit
    FOR SELECT USING (is_platform_admin());

-- Standardize access through a secure function to ensure logging
-- This function can be called by the frontend to get URLs while logging the access
CREATE OR REPLACE FUNCTION public.log_medical_access(
    p_entity_type TEXT,
    p_entity_id UUID,
    p_patient_id UUID,
    p_accessor_role TEXT,
    p_ip_address TEXT DEFAULT NULL
) RETURNS VOID AS $$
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
        p_accessor_role,
        p_entity_type,
        p_entity_id,
        p_patient_id,
        p_ip_address
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
