-- OTP Abuse Prevention Schema
-- Prevents burning MSG91 credits on bot attacks

CREATE TABLE IF NOT EXISTS public.otp_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone TEXT NOT NULL,
    requested_at TIMESTAMPTZ DEFAULT now(),
    ip_address TEXT,
    success BOOLEAN DEFAULT true
);

-- Index for fast counts
CREATE INDEX idx_otp_logs_phone_time ON public.otp_logs(phone, requested_at);

-- RLS: Only service role can read/write logs
ALTER TABLE public.otp_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service Role Only" ON public.otp_logs FOR ALL TO service_role USING (true);
