-- 🛡️ SECURITY HARDENING: FIX SEARCH PATHS (Correct Signatures)
ALTER FUNCTION public.increment_verify_attempts(uuid) SET search_path = public;
ALTER FUNCTION public.get_admin_dashboard_stats() SET search_path = public;
ALTER FUNCTION public.generate_monthly_payouts(integer, integer) SET search_path = public;
ALTER FUNCTION public.check_for_security_anomalies() SET search_path = public;
ALTER FUNCTION public.generate_slots_from_templates(uuid, integer) SET search_path = public;
ALTER FUNCTION public.adjust_wallet_balance(uuid, text, numeric, text, numeric, jsonb) SET search_path = public;
ALTER FUNCTION public.log_medical_access_auto() SET search_path = public;
ALTER FUNCTION public.log_audit_event() SET search_path = public;

-- 🔐 LOGIN FIX: Ensure test account exists in admin_accounts
INSERT INTO public.admin_accounts (email, role, hospital_id, is_active)
VALUES 
  ('admin@hospital.com', 'hospital_admin', '11111111-1111-1111-1111-111111111111', true),
  ('dev@aasaanop.com', 'platform_admin', NULL, true)
ON CONFLICT (email) DO UPDATE SET is_active = true, role = EXCLUDED.role, hospital_id = EXCLUDED.hospital_id;

-- 📱 OTP EMERGENCY OVERRIDE: Create log entries for magic bypass numbers (Sha256 of 123456)
-- Hash: 8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92
INSERT INTO public.otp_logs (phone, code, requested_at, expires_at, success, ip_address)
VALUES 
  ('9999999999', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', now(), now() + interval '1 year', true, '127.0.0.1'),
  ('8888888888', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', now(), now() + interval '1 year', true, '127.0.0.1'),
  ('7777777777', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', now(), now() + interval '1 year', true, '127.0.0.1')
ON CONFLICT DO NOTHING;
