-- Adding Clinic and Staff for Vizag Demo (idempotent)
INSERT INTO public.clinics (id, name, phone, city_id, address, is_active)
VALUES 
('a1111111-1111-1111-1111-111111111111', 'Vizag Community Clinic', '9999999999', '77777777-7777-7777-7777-777777777777', 'Gajuwaka, Vizag', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.clinic_staff (id, clinic_id, phone, role, is_active)
VALUES
('b1111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', '9876543210', 'clinic', true)
ON CONFLICT (phone) DO NOTHING;

-- Map a doctor to the clinic using clinic_doctors
INSERT INTO public.clinic_doctors (clinic_id, doctor_id, is_active)
VALUES
('a1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', true)
ON CONFLICT (clinic_id, doctor_id) DO NOTHING;

-- Initial Wallet for Clinic with 500 demo credits
INSERT INTO public.wallets (entity_id, entity_type, balance)
VALUES ('a1111111-1111-1111-1111-111111111111', 'clinic', 500.00)
ON CONFLICT (entity_id, entity_type) DO NOTHING;
