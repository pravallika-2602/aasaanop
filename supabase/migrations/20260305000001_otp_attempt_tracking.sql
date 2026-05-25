-- OTP Verify Attempt Tracking
-- Adds expires_at + verify_attempts to otp_logs for full brute-force protection

-- Add expires_at if not present
ALTER TABLE public.otp_logs 
    ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS verify_attempts INT DEFAULT 0;

-- Fast lookup for verify attempt counts
CREATE INDEX IF NOT EXISTS idx_otp_logs_phone_expires 
    ON public.otp_logs(phone, expires_at);
