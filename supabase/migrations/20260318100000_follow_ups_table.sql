-- ===================================================
-- AASAANOP - Follow-ups & Prescription Data
-- ===================================================

-- 1. Create Follow-ups Table
CREATE TABLE IF NOT EXISTS public.follow_ups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  patient_name TEXT NOT NULL,
  patient_phone TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'walkin' CHECK (source IN ('marketplace', 'walkin')),
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  queue_id UUID REFERENCES public.clinic_queues(id) ON DELETE SET NULL,
  follow_up_date DATE NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'attended', 'missed', 'rescheduled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Add structured data column to medical_reports for medicines
ALTER TABLE public.medical_reports ADD COLUMN IF NOT EXISTS report_data JSONB DEFAULT '{}';

-- 3. Indices
CREATE INDEX IF NOT EXISTS idx_follow_ups_clinic_date ON public.follow_ups(clinic_id, follow_up_date);
CREATE INDEX IF NOT EXISTS idx_follow_ups_status ON public.follow_ups(clinic_id, status);

-- 4. RLS policies
ALTER TABLE public.follow_ups ENABLE ROW LEVEL SECURITY;

-- Platform Admin has full access
DROP POLICY IF EXISTS "Platform Admin manage followups" ON public.follow_ups;
CREATE POLICY "Platform Admin manage followups" ON public.follow_ups
  FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin');

-- Clinic staff access own clinic data
DROP POLICY IF EXISTS "Clinic staff manage followups" ON public.follow_ups;
CREATE POLICY "Clinic staff manage followups" ON public.follow_ups
  FOR ALL USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'clinic' 
    AND (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = clinic_id
  );

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_follow_ups_updated_at ON public.follow_ups;
CREATE TRIGGER update_follow_ups_updated_at 
BEFORE UPDATE ON public.follow_ups 
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
