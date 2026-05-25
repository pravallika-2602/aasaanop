ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS notification_preferences jsonb NOT NULL DEFAULT '{"booking_confirmation": true, "reminder_24h": true, "reminder_2h": true}'::jsonb;