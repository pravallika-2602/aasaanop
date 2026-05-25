-- ===================================================
-- AASAANOP - Consultation Enhancements
-- ===================================================

-- Add notes and follow-up support to bookings
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS clinical_notes TEXT,
  ADD COLUMN IF NOT EXISTS follow_up_date TIMESTAMP WITH TIME ZONE;

-- Add doctor/hospital context to medical_reports if not exists
-- (Already partly handled in Phase 4 but ensure consistency)
ALTER TABLE public.medical_reports
  ADD COLUMN IF NOT EXISTS doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS hospital_id UUID REFERENCES public.hospitals(id) ON DELETE SET NULL;

-- Ensure Doctor can see history of patients they treated
-- This policy covers BOTH the booking and any reports created in that session
CREATE POLICY "Doctor view histories they treated" ON public.medical_reports
  FOR SELECT USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'doctor' 
    AND doctor_id = (auth.jwt() -> 'user_metadata' ->> 'doctor_id')::uuid
  );

-- Doctor can upload/update reports for consultations they are handling
CREATE POLICY "Doctor can manage clinical outputs" ON public.medical_reports
  FOR INSERT WITH CHECK (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'doctor' 
    AND doctor_id = (auth.jwt() -> 'user_metadata' ->> 'doctor_id')::uuid
  );
