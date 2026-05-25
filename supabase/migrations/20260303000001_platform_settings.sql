-- ===================================================
-- AASAANOP - Platform Settings for Admin
-- ===================================================

CREATE TABLE IF NOT EXISTS public.platform_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  setting_key TEXT UNIQUE NOT NULL,
  setting_value JSONB NOT NULL,
  description TEXT,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- Reading settings is open to all authenticated users (so the app can use pricing)
CREATE POLICY "Public read access on settings" ON public.platform_settings
  FOR SELECT USING (true);

-- Updating is locked to platform admins
CREATE POLICY "Platform admins can update settings" ON public.platform_settings
  FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin');

-- Insert initial values
INSERT INTO public.platform_settings (setting_key, setting_value, description)
VALUES 
  ('whatsapp_wallet_margin_percentage', '15', 'Percentage markup on Meta base WhatsApp pricing'),
  ('flat_fee_op', '50', 'Flat commission value for normal OP consultations'),
  ('flat_fee_scan', '75', 'Flat commission value for scan/imaging bookings'),
  ('flat_fee_lab', '40', 'Flat commission value for lab tests')
ON CONFLICT (setting_key) DO NOTHING;
