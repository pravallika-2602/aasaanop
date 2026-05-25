-- Schema Alignment for Floating Doctors & Missing Tables
-- 1. Make doctors table columns nullable for true floating doctor support
ALTER TABLE public.doctors ALTER COLUMN hospital_id DROP NOT NULL;
ALTER TABLE public.doctors ALTER COLUMN city_id DROP NOT NULL;

-- 2. Ensure Departments exist
CREATE TABLE IF NOT EXISTS public.departments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 3. Ensure Hospital Services exist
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

-- 4. Ensure Slot Templates exist
CREATE TABLE IF NOT EXISTS public.doctor_slot_templates (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    duration_minutes INTEGER NOT NULL DEFAULT 15,
    max_patients INTEGER NOT NULL DEFAULT 20,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(hospital_id, doctor_id, day_of_week, start_time)
);

-- 5. Ensure Revenue Logs exist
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

-- 6. Add RLS Policies Basics
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospital_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_slot_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revenue_logs ENABLE ROW LEVEL SECURITY;

-- Hospital Admin Policies (Scoped to hospital_id in JWT)
DROP POLICY IF EXISTS "Hosp Admin Depts" ON public.departments;
CREATE POLICY "Hosp Admin Depts" ON public.departments FOR ALL USING ( (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = hospital_id );

DROP POLICY IF EXISTS "Hosp Admin Services" ON public.hospital_services;
CREATE POLICY "Hosp Admin Services" ON public.hospital_services FOR ALL USING ( (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = hospital_id );

DROP POLICY IF EXISTS "Hosp Admin Slots" ON public.doctor_slot_templates;
CREATE POLICY "Hosp Admin Slots" ON public.doctor_slot_templates FOR ALL USING ( (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = hospital_id );

DROP POLICY IF EXISTS "Hosp Admin Revenue" ON public.revenue_logs;
CREATE POLICY "Hosp Admin Revenue" ON public.revenue_logs FOR SELECT USING ( (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = hospital_id );
