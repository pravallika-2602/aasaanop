-- ===================================================
-- AASAANOP - Clinic Queue Management
-- ===================================================

CREATE TABLE IF NOT EXISTS public.clinic_doctors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(clinic_id, doctor_id)
);

CREATE TABLE IF NOT EXISTS public.clinic_queues (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  patient_name TEXT NOT NULL,
  patient_phone TEXT NOT NULL,
  token_number INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting', -- 'waiting', 'called', 'completed', 'cancelled'
  whatsapp_sent BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.clinic_doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinic_queues ENABLE ROW LEVEL SECURITY;

-- Staff can access their own clinic data
CREATE POLICY "Clinic staff access clinic_doctors" ON public.clinic_doctors
  FOR ALL USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'clinic' 
    AND (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = clinic_id
  );

CREATE POLICY "Clinic staff access clinic_queues" ON public.clinic_queues
  FOR ALL USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'clinic' 
    AND (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = clinic_id
  );
