-- Minimal Seed
INSERT INTO public.clinics (id, city_id, name, phone, address, is_active)
VALUES 
('c2222222-2222-2222-2222-222222222222', '77777777-7777-7777-7777-777777777777', 'Sunshine Family Clinic', '9876500001', 'Gajuwaka, Vizag', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.doctors (id, name, specialty, is_active)
VALUES 
('33333333-3333-3333-3333-333333333333', 'Dr. Ananya Rao', 'Gynaecologist', true),
('44444444-4444-4444-4444-444444444444', 'Dr. Karthik S', 'Orthopaedic Surgeon', true)
ON CONFLICT (id) DO NOTHING;
