
-- Cities
INSERT INTO public.cities (id, name, state, is_active) VALUES
  ('00000001-0000-0000-0000-000000000001', 'Chennai', 'Tamil Nadu', true),
  ('00000001-0000-0000-0000-000000000002', 'Bangalore', 'Karnataka', true),
  ('00000001-0000-0000-0000-000000000003', 'Hyderabad', 'Telangana', true)
ON CONFLICT (id) DO NOTHING;

-- Hospitals
INSERT INTO public.hospitals (id, city_id, name, address, specialties, rating, is_active) VALUES
  ('00000002-0000-0000-0000-000000000001', '00000001-0000-0000-0000-000000000001', 'Apollo Hospitals', 'Greams Road, Chennai', ARRAY['Cardiology','Orthopedic','Neurology','General Medicine','Radiology'], 4.7, true),
  ('00000002-0000-0000-0000-000000000002', '00000001-0000-0000-0000-000000000001', 'Fortis Malar Hospital', 'Gandhi Nagar, Adyar, Chennai', ARRAY['Cardiology','Pediatrics','Gynecology','Pathology'], 4.5, true),
  ('00000002-0000-0000-0000-000000000003', '00000001-0000-0000-0000-000000000002', 'Manipal Hospitals', 'Old Airport Road, Bangalore', ARRAY['Oncology','Orthopedic','Neurology','General Medicine','Radiology'], 4.6, true),
  ('00000002-0000-0000-0000-000000000004', '00000001-0000-0000-0000-000000000003', 'KIMS Hospitals', 'Minister Road, Secunderabad, Hyderabad', ARRAY['Cardiology','General Medicine','Gynecology','Pathology'], 4.4, true)
ON CONFLICT (id) DO NOTHING;

-- Doctors
INSERT INTO public.doctors (id, hospital_id, city_id, name, specialty, experience_years, consultation_fee, rating, bio, is_active) VALUES
  ('00000003-0000-0000-0000-000000000001', '00000002-0000-0000-0000-000000000001', '00000001-0000-0000-0000-000000000001', 'Dr. Priya Subramaniam', 'Cardiologist', 14, 800, 4.8, 'Senior interventional cardiologist with expertise in complex coronary interventions and structural heart disease.', true),
  ('00000003-0000-0000-0000-000000000002', '00000002-0000-0000-0000-000000000001', '00000001-0000-0000-0000-000000000001', 'Dr. Rajesh Kumar', 'Orthopedic', 10, 600, 4.6, 'Specialises in joint replacement surgeries and sports medicine. Over 2000 successful knee and hip replacements.', true),
  ('00000003-0000-0000-0000-000000000003', '00000002-0000-0000-0000-000000000002', '00000001-0000-0000-0000-000000000001', 'Dr. Ananya Krishnan', 'Gynecologist', 8, 500, 4.7, 'Expert in high-risk pregnancies, laparoscopic surgery, and reproductive health.', true),
  ('00000003-0000-0000-0000-000000000004', '00000002-0000-0000-0000-000000000002', '00000001-0000-0000-0000-000000000001', 'Dr. Mohan Das', 'Pediatrician', 12, 400, 4.9, 'Dedicated to child health and development. Special interest in neonatal care and childhood nutrition.', true),
  ('00000003-0000-0000-0000-000000000005', '00000002-0000-0000-0000-000000000003', '00000001-0000-0000-0000-000000000002', 'Dr. Sneha Patel', 'Neurologist', 11, 900, 4.5, 'Specialises in epilepsy, stroke management, and neurodegenerative disorders.', true),
  ('00000003-0000-0000-0000-000000000006', '00000002-0000-0000-0000-000000000003', '00000001-0000-0000-0000-000000000002', 'Dr. Arjun Mehta', 'General Physician', 6, 350, 4.4, 'Compassionate general physician with expertise in preventive healthcare and chronic disease management.', true),
  ('00000003-0000-0000-0000-000000000007', '00000002-0000-0000-0000-000000000004', '00000001-0000-0000-0000-000000000003', 'Dr. Lakshmi Reddy', 'Cardiologist', 16, 1000, 4.9, 'Pioneer in minimally invasive cardiac surgery. Former head of department at AIIMS Hyderabad.', true),
  ('00000003-0000-0000-0000-000000000008', '00000002-0000-0000-0000-000000000004', '00000001-0000-0000-0000-000000000003', 'Dr. Venkat Rao', 'Dermatologist', 9, 550, 4.6, 'Expert in clinical dermatology, cosmetic procedures, and skin cancer detection.', true)
ON CONFLICT (id) DO NOTHING;

-- Slots: next 7 days for each doctor
DO $$
DECLARE
  doc_id UUID;
  slot_date DATE;
  slot_time TIME;
  doc_ids UUID[] := ARRAY[
    '00000003-0000-0000-0000-000000000001'::UUID,
    '00000003-0000-0000-0000-000000000002'::UUID,
    '00000003-0000-0000-0000-000000000003'::UUID,
    '00000003-0000-0000-0000-000000000004'::UUID,
    '00000003-0000-0000-0000-000000000005'::UUID,
    '00000003-0000-0000-0000-000000000006'::UUID,
    '00000003-0000-0000-0000-000000000007'::UUID,
    '00000003-0000-0000-0000-000000000008'::UUID
  ];
  times TIME[] := ARRAY[
    '09:00'::TIME, '09:30'::TIME, '10:00'::TIME, '10:30'::TIME, '11:00'::TIME,
    '14:00'::TIME, '14:30'::TIME, '15:00'::TIME, '15:30'::TIME, '16:00'::TIME
  ];
BEGIN
  FOREACH doc_id IN ARRAY doc_ids LOOP
    FOR i IN 0..6 LOOP
      slot_date := CURRENT_DATE + i;
      FOREACH slot_time IN ARRAY times LOOP
        INSERT INTO public.slots (entity_type, entity_id, date, time, is_booked, is_locked)
        VALUES ('doctor', doc_id, slot_date, slot_time, false, false)
        ON CONFLICT DO NOTHING;
      END LOOP;
    END LOOP;
  END LOOP;
END $$;
