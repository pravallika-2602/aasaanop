-- 1. Departments Schema
CREATE TABLE IF NOT EXISTS public.departments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 2. Services Schema
DO $$ BEGIN
    CREATE TYPE service_type_enum AS ENUM ('lab', 'scan', 'other');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS public.hospital_services (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  service_type service_type_enum NOT NULL DEFAULT 'lab',
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 3. Slot Templates Schema
CREATE TABLE IF NOT EXISTS public.doctor_slot_templates (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Sunday
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    duration_minutes INTEGER NOT NULL DEFAULT 15,
    max_patients INTEGER NOT NULL DEFAULT 20,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(hospital_id, doctor_id, day_of_week, start_time)
);

-- 4. Revenue Logs Schema
CREATE TABLE IF NOT EXISTS public.revenue_logs (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    hospital_id UUID REFERENCES public.hospitals(id) ON DELETE SET NULL,
    booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
    gross_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    commission_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    net_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    transaction_ref TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 5. RLS Policies
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospital_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_slot_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revenue_logs ENABLE ROW LEVEL SECURITY;

-- Hospital Admin Policies
DROP POLICY IF EXISTS "Hospital Admin manage depts" ON public.departments;
CREATE POLICY "Hospital Admin manage depts" ON public.departments 
FOR ALL USING ( (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = hospital_id );

DROP POLICY IF EXISTS "Hospital Admin manage services" ON public.hospital_services;
CREATE POLICY "Hospital Admin manage services" ON public.hospital_services 
FOR ALL USING ( (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = hospital_id );

DROP POLICY IF EXISTS "Hospital Admin manage slots" ON public.doctor_slot_templates;
CREATE POLICY "Hospital Admin manage slots" ON public.doctor_slot_templates 
FOR ALL USING ( (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = hospital_id );

DROP POLICY IF EXISTS "Hospital Admin view revenue" ON public.revenue_logs;
CREATE POLICY "Hospital Admin view revenue" ON public.revenue_logs 
FOR SELECT USING ( (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = hospital_id );

-- Public read access
DROP POLICY IF EXISTS "Active items readable" ON public.departments;
CREATE POLICY "Active items readable" ON public.departments FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Active services readable" ON public.hospital_services;
CREATE POLICY "Active services readable" ON public.hospital_services FOR SELECT USING (is_active = true);

-- 6. Add Demo Profiles for Vizag (2 more Doctors and 1 Clinic)
-- Sunshine Family Clinic
INSERT INTO public.clinics (id, name, phone, city_id, address, is_active)
VALUES ('c2222222-2222-2222-2222-222222222222', 'Sunshine Family Clinic', '9876500001', '77777777-7777-7777-7777-777777777777', 'Gajuwaka Main Road, Vizag', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.clinic_staff (id, clinic_id, phone, role, is_active)
VALUES ('d2222222-2222-2222-2222-222222222222', 'c2222222-2222-2222-2222-222222222222', '9876500000', 'clinic', true)
ON CONFLICT (phone) DO NOTHING;

INSERT INTO public.wallets (entity_id, entity_type, balance)
VALUES ('c2222222-2222-2222-2222-222222222222', 'clinic', 500.00)
ON CONFLICT (entity_id, entity_type) DO NOTHING;

-- New Doctors for Care Hospitals Vizag
INSERT INTO public.doctors (id, name, specialty, experience_years, rating, consultation_fee, is_active, bio)
VALUES 
(
    '33333333-3333-3333-3333-333333333333', 
    'Dr. Ananya Rao', 
    'Gynaecologist', 
    12, 
    4.8, 
    600, 
    true,
    'Specialist in maternal-fetal medicine and reproductive endocrinology.'
),
(
    '44444444-4444-4444-4444-444444444444', 
    'Dr. Karthik S', 
    'Orthopaedic Surgeon', 
    10, 
    4.6, 
    700, 
    true,
    'Expert in joint replacement surgery and sports medicine.'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.hospital_doctors (hospital_id, doctor_id, is_active)
VALUES 
('88888888-8888-8888-8888-888888888888', '33333333-3333-3333-3333-333333333333', true),
('88888888-8888-8888-8888-888888888888', '44444444-4444-4444-4444-444444444444', true)
ON CONFLICT (hospital_id, doctor_id) DO NOTHING;

-- Map Dr. Ananya to Sunshine Clinic as well (Shared Doctor)
INSERT INTO public.clinic_doctors (clinic_id, doctor_id, is_active)
VALUES 
('c2222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', true)
ON CONFLICT (clinic_id, doctor_id) DO NOTHING;
