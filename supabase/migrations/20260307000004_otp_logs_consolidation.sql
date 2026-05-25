-- OTP Logs Schema Consolidation & Support
-- Ensures otp_logs has all columns needed for local verification and brute-force protection

DO $$
BEGIN
    -- 1. Add columns to public.otp_logs if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'otp_logs' AND column_name = 'expires_at') THEN
        ALTER TABLE public.otp_logs ADD COLUMN expires_at TIMESTAMPTZ;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'otp_logs' AND column_name = 'verify_attempts') THEN
        ALTER TABLE public.otp_logs ADD COLUMN verify_attempts INTEGER DEFAULT 0;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'otp_logs' AND column_name = 'code') THEN
        ALTER TABLE public.otp_logs ADD COLUMN code TEXT;
    END IF;

    -- Clean up old logs for performance
    DELETE FROM public.otp_logs WHERE requested_at < now() - INTERVAL '48 hours';
END $$;
