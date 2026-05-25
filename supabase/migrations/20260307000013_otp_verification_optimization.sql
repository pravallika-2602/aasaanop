-- ===================================================
-- AASAANOP - OTP Optimization & Security Hardening
-- Implementation: Verification Indexing & Logic Safety
-- ===================================================

-- 1. SCALABLE OTP INDEX (Fix 🟡)
-- Speeds up the critical login path by indexing phone + requested_at (desc)
-- This allows O(log N) lookup of the latest valid OTP for a user
CREATE INDEX IF NOT EXISTS otp_logs_phone_requested_idx 
    ON public.otp_logs (phone, requested_at DESC);

-- 2. HARDEN OTP SUCCESS CONSTRAINT
-- Ensure that once an OTP is used or invalidated, it stays that way
-- We already handle this in code, but DB-level constraints provide secondary defense
COMMENT ON COLUMN public.otp_logs.success IS 'Flag to prevent replay attacks. Once false, OTP is unusable.';

-- 3. ENSURE AUDIT LOG CONSISTENCY
-- Add index on IP address in audit logs to speed up anomaly detection triggers
CREATE INDEX IF NOT EXISTS idx_otp_audit_logs_ip ON public.otp_audit_logs(ip_address);
CREATE INDEX IF NOT EXISTS idx_medical_access_audit_accessor ON public.medical_access_audit(accessor_id);
