-- Add index for OTP performance
-- Priority: (phone, requested_at DESC)
CREATE INDEX IF NOT EXISTS idx_otp_logs_phone_time_desc
ON public.otp_logs(phone, requested_at DESC);

-- Add index for expiration checks
CREATE INDEX IF NOT EXISTS idx_otp_logs_expires_at
ON public.otp_logs(expires_at);
