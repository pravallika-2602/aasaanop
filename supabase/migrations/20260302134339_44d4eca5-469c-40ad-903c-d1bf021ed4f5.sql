
-- ===================================================
-- AASAANOP v1.0 – Full Schema Migration
-- ===================================================

-- Helper: updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- ===================================================
-- 1. CITIES
-- ===================================================
CREATE TABLE public.cities (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  state TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Cities are publicly readable" ON public.cities FOR SELECT USING (is_active = true);

-- ===================================================
-- 2. PATIENTS
-- ===================================================
CREATE TABLE public.patients (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  phone TEXT NOT NULL UNIQUE,
  name TEXT,
  dob DATE,
  gender TEXT CHECK (gender IN ('male','female','other')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Patients can view own record" ON public.patients
  FOR SELECT USING ((current_setting('request.jwt.claims', true)::jsonb->>'patient_id')::uuid = id);
CREATE POLICY "Patients can update own record" ON public.patients
  FOR UPDATE USING ((current_setting('request.jwt.claims', true)::jsonb->>'patient_id')::uuid = id);
CREATE TRIGGER update_patients_updated_at BEFORE UPDATE ON public.patients
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ===================================================
-- 3. HOSPITALS
-- ===================================================
CREATE TABLE public.hospitals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  city_id UUID NOT NULL REFERENCES public.cities(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  specialties TEXT[] NOT NULL DEFAULT '{}',
  rating NUMERIC(3,2) DEFAULT 0,
  images TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.hospitals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active hospitals are publicly readable" ON public.hospitals FOR SELECT USING (is_active = true);
CREATE TRIGGER update_hospitals_updated_at BEFORE UPDATE ON public.hospitals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX idx_hospitals_city_id ON public.hospitals(city_id);

-- ===================================================
-- 4. DOCTORS
-- ===================================================
CREATE TABLE public.doctors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE RESTRICT,
  city_id UUID NOT NULL REFERENCES public.cities(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  specialty TEXT NOT NULL,
  experience_years INTEGER NOT NULL DEFAULT 0,
  rating NUMERIC(3,2) DEFAULT 0,
  consultation_fee NUMERIC(10,2) NOT NULL DEFAULT 0,
  bio TEXT,
  image TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active doctors are publicly readable" ON public.doctors FOR SELECT USING (is_active = true);
CREATE TRIGGER update_doctors_updated_at BEFORE UPDATE ON public.doctors
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX idx_doctors_hospital_id ON public.doctors(hospital_id);
CREATE INDEX idx_doctors_city_id ON public.doctors(city_id);
CREATE INDEX idx_doctors_specialty ON public.doctors(specialty);

-- ===================================================
-- 5. SLOTS
-- ===================================================
CREATE TABLE public.slots (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('doctor','scan','lab')),
  entity_id UUID NOT NULL,
  date DATE NOT NULL,
  time TIME NOT NULL,
  is_locked BOOLEAN NOT NULL DEFAULT false,
  locked_by_patient_id UUID REFERENCES public.patients(id) ON DELETE SET NULL,
  lock_expires_at TIMESTAMP WITH TIME ZONE,
  is_booked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.slots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Slots are publicly readable" ON public.slots FOR SELECT USING (true);
CREATE POLICY "Authenticated patients can lock slots" ON public.slots
  FOR UPDATE USING ((current_setting('request.jwt.claims', true)::jsonb->>'patient_id') IS NOT NULL);
CREATE INDEX idx_slots_entity ON public.slots(entity_type, entity_id, date);
CREATE INDEX idx_slots_lock_expires ON public.slots(lock_expires_at) WHERE is_locked = true;

-- ===================================================
-- 6. COUPONS
-- ===================================================
CREATE TABLE public.coupons (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percent','fixed')),
  discount_value NUMERIC(10,2) NOT NULL,
  max_uses INTEGER,
  used_count INTEGER NOT NULL DEFAULT 0,
  service_type TEXT CHECK (service_type IN ('op','scan','lab')),
  hospital_id UUID REFERENCES public.hospitals(id) ON DELETE SET NULL,
  city_id UUID REFERENCES public.cities(id) ON DELETE SET NULL,
  valid_until TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated patients can read active coupons" ON public.coupons
  FOR SELECT USING (is_active = true AND (current_setting('request.jwt.claims', true)::jsonb->>'patient_id') IS NOT NULL);

-- ===================================================
-- 7. BOOKINGS
-- ===================================================
CREATE TABLE public.bookings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  type TEXT NOT NULL CHECK (type IN ('op','scan','lab')),
  slot_id UUID NOT NULL REFERENCES public.slots(id) ON DELETE RESTRICT,
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE RESTRICT,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  chief_complaint TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','completed','cancelled','payment_failed')),
  amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  coupon_id UUID REFERENCES public.coupons(id) ON DELETE SET NULL,
  payment_ref TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Patients can view own bookings" ON public.bookings
  FOR SELECT USING ((current_setting('request.jwt.claims', true)::jsonb->>'patient_id')::uuid = patient_id);
CREATE POLICY "Patients can create own bookings" ON public.bookings
  FOR INSERT WITH CHECK ((current_setting('request.jwt.claims', true)::jsonb->>'patient_id')::uuid = patient_id);
CREATE POLICY "Patients can update own bookings" ON public.bookings
  FOR UPDATE USING ((current_setting('request.jwt.claims', true)::jsonb->>'patient_id')::uuid = patient_id);
CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX idx_bookings_patient_id ON public.bookings(patient_id);
CREATE INDEX idx_bookings_status ON public.bookings(status);

-- ===================================================
-- 8. REVIEWS
-- ===================================================
CREATE TABLE public.reviews (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  doctor_rating INTEGER CHECK (doctor_rating BETWEEN 1 AND 5),
  hospital_rating INTEGER NOT NULL CHECK (hospital_rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reviews are publicly readable" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "Patients can insert own reviews" ON public.reviews
  FOR INSERT WITH CHECK ((current_setting('request.jwt.claims', true)::jsonb->>'patient_id')::uuid = patient_id);
CREATE INDEX idx_reviews_doctor_id ON public.reviews(doctor_id);
CREATE INDEX idx_reviews_hospital_id ON public.reviews(hospital_id);

-- ===================================================
-- 9. MEDICAL REPORTS
-- ===================================================
CREATE TABLE public.medical_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  uploaded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.medical_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Patients can view own reports" ON public.medical_reports
  FOR SELECT USING ((current_setting('request.jwt.claims', true)::jsonb->>'patient_id')::uuid = patient_id);
CREATE POLICY "Patients can upload own reports" ON public.medical_reports
  FOR INSERT WITH CHECK ((current_setting('request.jwt.claims', true)::jsonb->>'patient_id')::uuid = patient_id);
CREATE POLICY "Patients can delete own reports" ON public.medical_reports
  FOR DELETE USING ((current_setting('request.jwt.claims', true)::jsonb->>'patient_id')::uuid = patient_id);
CREATE INDEX idx_medical_reports_patient_id ON public.medical_reports(patient_id);

-- ===================================================
-- 10. PRESCRIPTIONS
-- ===================================================
CREATE TABLE public.prescriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  uploaded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Patients can view own prescriptions" ON public.prescriptions
  FOR SELECT USING ((current_setting('request.jwt.claims', true)::jsonb->>'patient_id')::uuid = patient_id);
CREATE INDEX idx_prescriptions_patient_id ON public.prescriptions(patient_id);

-- ===================================================
-- 11. SUPPORT TICKETS
-- ===================================================
CREATE TABLE public.support_tickets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  subject TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','resolved')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Patients can view own tickets" ON public.support_tickets
  FOR SELECT USING ((current_setting('request.jwt.claims', true)::jsonb->>'patient_id')::uuid = patient_id);
CREATE POLICY "Patients can create own tickets" ON public.support_tickets
  FOR INSERT WITH CHECK ((current_setting('request.jwt.claims', true)::jsonb->>'patient_id')::uuid = patient_id);
CREATE TRIGGER update_support_tickets_updated_at BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX idx_support_tickets_patient_id ON public.support_tickets(patient_id);

-- ===================================================
-- 12. TICKET MESSAGES
-- ===================================================
CREATE TABLE public.ticket_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('patient','support')),
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.ticket_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Patients can view messages on own tickets" ON public.ticket_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.support_tickets st
      WHERE st.id = ticket_id
        AND (current_setting('request.jwt.claims', true)::jsonb->>'patient_id')::uuid = st.patient_id
    )
  );
CREATE POLICY "Patients can post messages on own tickets" ON public.ticket_messages
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.support_tickets st
      WHERE st.id = ticket_id
        AND (current_setting('request.jwt.claims', true)::jsonb->>'patient_id')::uuid = st.patient_id
    )
  );
CREATE INDEX idx_ticket_messages_ticket_id ON public.ticket_messages(ticket_id);

-- ===================================================
-- 13. WHATSAPP SESSIONS
-- ===================================================
CREATE TABLE public.whatsapp_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  phone TEXT NOT NULL UNIQUE,
  state TEXT NOT NULL DEFAULT 'idle',
  data JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.whatsapp_sessions ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER update_whatsapp_sessions_updated_at BEFORE UPDATE ON public.whatsapp_sessions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ===================================================
-- STORAGE BUCKETS
-- ===================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('medical-reports', 'medical-reports', false, 5242880, ARRAY['application/pdf','image/jpeg','image/jpg','image/png']),
  ('prescriptions', 'prescriptions', false, 10485760, NULL);

-- Storage RLS: medical-reports
CREATE POLICY "Patients can upload own medical reports" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'medical-reports'
    AND (current_setting('request.jwt.claims', true)::jsonb->>'patient_id') IS NOT NULL
    AND (storage.foldername(name))[1] = (current_setting('request.jwt.claims', true)::jsonb->>'patient_id')
  );
CREATE POLICY "Patients can view own medical reports" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'medical-reports'
    AND (storage.foldername(name))[1] = (current_setting('request.jwt.claims', true)::jsonb->>'patient_id')
  );
CREATE POLICY "Patients can delete own medical reports" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'medical-reports'
    AND (storage.foldername(name))[1] = (current_setting('request.jwt.claims', true)::jsonb->>'patient_id')
  );

-- Storage RLS: prescriptions (read-only for patients, written by service role)
CREATE POLICY "Patients can view own prescriptions storage" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'prescriptions'
    AND (storage.foldername(name))[1] = (current_setting('request.jwt.claims', true)::jsonb->>'patient_id')
  );
