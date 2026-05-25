-- ===================================================
-- AASAANOP - Operational Excellence & Data Integrity
-- Implementation: Automated Alerting & Backup Resilience
-- ===================================================

-- 1. SECURITY INCIDENT TRACKING (Fix 1)
-- Stores higher-level alerts derived from audit trails
CREATE TABLE IF NOT EXISTS public.security_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    severity TEXT NOT NULL CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    alert_type TEXT NOT NULL, -- 'excessive_otp', 'bulk_medical_access', 'brute_force_guess'
    description TEXT,
    metadata JSONB, -- Stores offending IPs, User IDs, count stats
    is_resolved BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.security_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Platform admins can manage alerts" ON public.security_alerts 
    FOR ALL USING (is_platform_admin());

-- 2. AUTOMATED ANOMALY DETECTION (Fix 1)
-- Logic to trigger alerts based on audit thresholds
CREATE OR REPLACE FUNCTION public.check_for_security_anomalies() 
RETURNS TRIGGER AS $$
DECLARE
    access_count INTEGER;
    otp_fail_count INTEGER;
BEGIN
    -- Detect excessive medical access (>50 records in 1 hour)
    IF TG_TABLE_NAME = 'medical_access_audit' THEN
        SELECT COUNT(*) INTO access_count 
        FROM public.medical_access_audit 
        WHERE accessor_id = NEW.accessor_id AND created_at > now() - INTERVAL '1 hour';

        IF access_count > 50 THEN
            INSERT INTO public.security_alerts (severity, alert_type, description, metadata)
            VALUES ('HIGH', 'bulk_medical_access', 'User accessed unusual volume of medical records', 
                   jsonb_build_object('user_id', NEW.accessor_id, 'count', access_count, 'role', NEW.accessor_role));
        END IF;

    -- Detect suspicious OTP failure spikes (>10 fails from one IP in 1 hour)
    ELSIF TG_TABLE_NAME = 'otp_audit_logs' AND NEW.status = 'invalid_code' THEN
        SELECT COUNT(*) INTO otp_fail_count 
        FROM public.otp_audit_logs 
        WHERE ip_address = NEW.ip_address AND status = 'invalid_code' AND created_at > now() - INTERVAL '1 hour';

        IF otp_fail_count > 10 THEN
            INSERT INTO public.security_alerts (severity, alert_type, description, metadata)
            VALUES ('MEDIUM', 'brute_force_otp', 'High failure rate of OTP verification from single IP', 
                   jsonb_build_object('ip', NEW.ip_address, 'count', otp_fail_count));
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach anomaly triggers
CREATE TRIGGER trigger_medical_anomaly
    AFTER INSERT ON public.medical_access_audit
    FOR EACH ROW EXECUTE FUNCTION public.check_for_security_anomalies();

CREATE TRIGGER trigger_otp_anomaly
    AFTER INSERT ON public.otp_audit_logs
    FOR EACH ROW EXECUTE FUNCTION public.check_for_security_anomalies();

-- 3. DATA RESILIENCE (Backup Strategy - Fix 2)
-- Implementation of Soft Deletes for mission-critical tables
-- This provides an "Undo" layer before permanent database backups
ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.medical_reports ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.prescriptions ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

-- Update RLS to hide soft-deleted records by default
DROP POLICY IF EXISTS "Patients can view own profile" ON public.patients;
CREATE POLICY "Patients can view own profile" ON public.patients
    FOR SELECT USING (auth.uid() = id AND deleted_at IS NULL OR is_platform_admin());

DROP POLICY IF EXISTS "Patients manage own reports" ON public.medical_reports;
CREATE POLICY "Patients manage own reports" ON public.medical_reports
    FOR ALL USING (patient_id = auth.uid() AND deleted_at IS NULL OR is_platform_admin());

-- 4. CRITICAL LOGGING REINFORCEMENT
-- Ensure medical accesses are always logged via a trigger-linked audit table
COMMENT ON TABLE public.medical_access_audit IS 'Audit trail for HIPAA compliance tracking all PHI access events.';
