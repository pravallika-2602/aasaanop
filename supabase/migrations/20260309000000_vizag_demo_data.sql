-- Seed Vizag City and Care Hospitals Demo
-- 1. Create City
INSERT INTO public.cities (id, name, state, is_active)
VALUES ('77777777-7777-7777-7777-777777777777', 'Visakhapatnam', 'Andhra Pradesh', true)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, state = EXCLUDED.state;

-- 2. Create Hospital
INSERT INTO public.hospitals (id, city_id, name, address, specialties, rating, is_active)
VALUES (
    '88888888-8888-8888-8888-888888888888', 
    '77777777-7777-7777-7777-777777777777', 
    'Care Hospitals, Vizag', 
    'Maharani Peta, Zilla Parishad Junction, Visakhapatnam, AP 530002', 
    ARRAY['Cardiology', 'Neurology', 'Orthopedics', 'Pediatrics'], 
    4.5, 
    true
)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, address = EXCLUDED.address;

-- 3. Create Hospital Admin Mapping (Use an email the user wants)
-- This allows the login logic to find this user and attach the hospital_id
INSERT INTO public.admin_accounts (email, role, hospital_id, is_active)
VALUES ('vizag.care@aasaanop.in', 'hospital_admin', '88888888-8888-8888-8888-888888888888', true)
ON CONFLICT (email) DO UPDATE SET role = EXCLUDED.role, hospital_id = EXCLUDED.hospital_id;

-- 4. Create Doctors in the Global Registry
INSERT INTO public.doctors (id, name, specialty, experience_years, rating, consultation_fee, is_active, bio)
VALUES 
(
    '11111111-1111-1111-1111-111111111111', 
    'Dr. Ravichandran Teja', 
    'Cardiologist', 
    15, 
    4.9, 
    800, 
    true,
    'Experienced cardiologist with 15+ years in interventional cardiology and heart surgery.'
),
(
    '22222222-2222-2222-2222-222222222222', 
    'Dr. Srilatha Varma', 
    'Pediatrician', 
    8, 
    4.7, 
    500, 
    true,
    'Specialist in child health, vaccinations, and neonatal intensive care.'
)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, specialty = EXCLUDED.specialty;

-- 5. Map Doctors to Vizag Hospital
INSERT INTO public.hospital_doctors (hospital_id, doctor_id, is_active)
VALUES 
('88888888-8888-8888-8888-888888888888', '11111111-1111-1111-1111-111111111111', true),
('88888888-8888-8888-8888-888888888888', '22222222-2222-2222-2222-222222222222', true)
ON CONFLICT (hospital_id, doctor_id) DO UPDATE SET is_active = EXCLUDED.is_active;

-- 6. Add Departments
INSERT INTO public.departments (hospital_id, name, is_active)
VALUES 
('88888888-8888-8888-8888-888888888888', 'Out-Patient Department', true),
('88888888-8888-8888-8888-888888888888', 'Cardiology Unit', true),
('88888888-8888-8888-8888-888888888888', 'Pediatrics Wing', true)
ON CONFLICT (id) DO NOTHING;

-- 7. Add Slot Templates for Doctors
-- Mon-Sat, 9AM-1PM for Dr. Ravi (Cardio)
INSERT INTO public.doctor_slot_templates (hospital_id, doctor_id, day_of_week, start_time, end_time, duration_minutes, max_patients)
SELECT '88888888-8888-8888-8888-888888888888', '11111111-1111-1111-1111-111111111111', gs.day, '09:00', '13:00', 15, 20
FROM generate_series(1, 6) AS gs(day)
ON CONFLICT DO NOTHING;

-- Mon-Fri, 4PM-7PM for Dr. Srilatha (Pediatrics)
INSERT INTO public.doctor_slot_templates (hospital_id, doctor_id, day_of_week, start_time, end_time, duration_minutes, max_patients)
SELECT '88888888-8888-8888-8888-888888888888', '22222222-2222-2222-2222-222222222222', gs.day, '16:00', '19:00', 20, 15
FROM generate_series(1, 5) AS gs(day)
ON CONFLICT DO NOTHING;
