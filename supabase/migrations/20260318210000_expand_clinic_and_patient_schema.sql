-- Add Twilio config to clinics
ALTER TABLE public.clinics 
  ADD COLUMN IF NOT EXISTS twilio_whatsapp_number TEXT,
  ADD COLUMN IF NOT EXISTS twilio_account_sid TEXT;

-- Upgrade patients table for clinic-specific registry
-- 1. Add clinic_id (nullable for now)
ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS clinic_id UUID REFERENCES public.clinics(id);

-- 2. Add metadata columns
ALTER TABLE public.patients 
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS age INTEGER,
  ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'walk-in',
  ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS last_visit_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  ADD COLUMN IF NOT EXISTS total_visits INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS imported_at TIMESTAMP WITH TIME ZONE;

-- 3. Update Unique constraints
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patients_phone_key') THEN
        ALTER TABLE public.patients DROP CONSTRAINT patients_phone_key;
    END IF;
END $$;

ALTER TABLE public.patients ADD CONSTRAINT patients_clinic_phone_key UNIQUE (clinic_id, phone);

-- 4. RLS for Patients in Clinic Context
DROP POLICY IF EXISTS "Clinic staff access patients" ON public.patients;
CREATE POLICY "Clinic staff access patients" ON public.patients
  FOR ALL USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'clinic' 
    AND (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = clinic_id
  );
