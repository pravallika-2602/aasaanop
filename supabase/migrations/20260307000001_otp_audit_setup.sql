-- OTP Auditing and Brute-Force Features

-- 1. Create a security audit log explicitly for tracking auth flows
CREATE TABLE IF NOT EXISTS public.otp_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone TEXT,
    action TEXT,          -- 'send_otp', 'verify_otp', 'failed_attempt', etc.
    ip_address TEXT,
    status TEXT,          -- 'success', 'rate_limited', 'invalid', 'expired'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.otp_audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service Role Only on Audit Logs" ON public.otp_audit_logs FOR ALL TO service_role USING (true);


-- 2. Increment verify attempts RPC (used by Edge Function to securely block brute force)
CREATE OR REPLACE FUNCTION public.increment_verify_attempts(log_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE public.otp_logs
    SET verify_attempts = verify_attempts + 1
    WHERE id = log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
