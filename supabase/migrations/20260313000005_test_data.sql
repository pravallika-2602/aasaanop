-- ===================================================
-- AASAANOP - Test Environment Bootstrapping (Fixed)
-- ===================================================

-- 1. Create a Master Test Hospital
INSERT INTO public.hospitals (id, name, address, city_id, is_marketplace_active)
VALUES 
    ('11111111-1111-1111-1111-111111111111', 'Aasaanop General Hospital (TEST)', 'Hyderabad Main Road', 'bb1cda9f-179a-4629-9412-982a646e7947', true)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

-- 2. Create a Master Test Clinic
INSERT INTO public.clinics (id, name, address, phone, city_id, is_active)
VALUES 
    ('22222222-2222-2222-2222-222222222222', 'Aasaanop Clinic Hub (TEST)', 'Guntur Center', '7777777777', 'bb1cda9f-179a-4629-9412-982a646e7947', true)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, phone = EXCLUDED.phone;

-- 3. Create a Master Test Doctor (Magic #8888888888)
INSERT INTO public.doctors (id, name, phone, specialty, hospital_id, is_active)
VALUES 
    ('33333333-3333-3333-3333-333333333333', 'Dr. Demo Aasaanop', '8888888888', 'General Physician', '11111111-1111-1111-1111-111111111111', true)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, phone = EXCLUDED.phone;

-- 4. Create a Master Clinic Staff (Magic #7777777777)
INSERT INTO public.clinic_staff (id, clinic_id, phone, role)
VALUES 
    ('44444444-4444-4444-4444-444444444444', '22222222-2222-2222-2222-222222222222', '7777777777', 'admin')
ON CONFLICT (id) DO UPDATE SET phone = EXCLUDED.phone;

-- 5. Create a Master Patient (Magic #9999999999)
-- Using a DO block to ensure the patient exists with the right phone even if ID differs
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM public.patients WHERE phone = '9999999999') THEN
        UPDATE public.patients SET id = '55555555-5555-5555-5555-555555555555', name = 'Test Patient Aasaanop' WHERE phone = '9999999999';
    ELSE
        INSERT INTO public.patients (id, name, phone)
        VALUES ('55555555-5555-5555-5555-555555555555', 'Test Patient Aasaanop', '9999999999')
        ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, phone = EXCLUDED.phone;
    END IF;
END $$;

-- 6. Setup some initial slots for testing
INSERT INTO public.doctor_slot_templates (hospital_id, doctor_id, day_of_week, start_time, end_time, duration_minutes, max_patients)
VALUES 
    ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333', 1, '09:00', '13:00', 15, 20),
    ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333', 2, '09:00', '13:00', 15, 20)
ON CONFLICT DO NOTHING;

-- Generate slots for these templates via RPC
-- Note: Check if the function exists with this signature first if unsure.
SELECT public.generate_slots_from_templates('11111111-1111-1111-1111-111111111111', 30);
