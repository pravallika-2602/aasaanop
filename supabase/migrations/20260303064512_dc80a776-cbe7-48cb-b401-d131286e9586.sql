
-- 1. Create states table
CREATE TABLE public.states (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.states ENABLE ROW LEVEL SECURITY;

CREATE POLICY "States are publicly readable"
ON public.states FOR SELECT
USING (is_active = true);

-- 2. Create districts table
CREATE TABLE public.districts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  state_id uuid NOT NULL REFERENCES public.states(id) ON DELETE CASCADE,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(name, state_id)
);

ALTER TABLE public.districts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Districts are publicly readable"
ON public.districts FOR SELECT
USING (is_active = true);

-- 3. Alter cities table - add district_id
ALTER TABLE public.cities ADD COLUMN district_id uuid REFERENCES public.districts(id);

-- 4. Alter patients table - add city_id
ALTER TABLE public.patients ADD COLUMN city_id uuid REFERENCES public.cities(id);

-- 5. Seed states
INSERT INTO public.states (id, name) VALUES
  ('00000000-0000-0000-0000-000000000001', 'Andhra Pradesh'),
  ('00000000-0000-0000-0000-000000000002', 'Telangana');

-- 6. Seed districts for Andhra Pradesh
INSERT INTO public.districts (id, name, state_id) VALUES
  ('00000000-0000-0000-0001-000000000001', 'Anantapur', '00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0001-000000000002', 'Chittoor', '00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0001-000000000003', 'East Godavari', '00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0001-000000000004', 'Guntur', '00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0001-000000000005', 'Krishna', '00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0001-000000000006', 'Kurnool', '00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0001-000000000007', 'Nellore', '00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0001-000000000008', 'Prakasam', '00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0001-000000000009', 'Srikakulam', '00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0001-000000000010', 'Visakhapatnam', '00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0001-000000000011', 'Vizianagaram', '00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0001-000000000012', 'West Godavari', '00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0001-000000000013', 'YSR Kadapa', '00000000-0000-0000-0000-000000000001');

-- 7. Seed districts for Telangana
INSERT INTO public.districts (id, name, state_id) VALUES
  ('00000000-0000-0000-0002-000000000001', 'Adilabad', '00000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0002-000000000002', 'Hyderabad', '00000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0002-000000000003', 'Karimnagar', '00000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0002-000000000004', 'Khammam', '00000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0002-000000000005', 'Mahabubnagar', '00000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0002-000000000006', 'Medak', '00000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0002-000000000007', 'Nalgonda', '00000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0002-000000000008', 'Nizamabad', '00000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0002-000000000009', 'Rangareddy', '00000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0002-000000000010', 'Warangal', '00000000-0000-0000-0000-000000000002');

-- 8. Seed cities for key districts
INSERT INTO public.cities (name, state, district_id, is_active) VALUES
  -- AP cities
  ('Visakhapatnam', 'Andhra Pradesh', '00000000-0000-0000-0001-000000000010', true),
  ('Vijayawada', 'Andhra Pradesh', '00000000-0000-0000-0001-000000000005', true),
  ('Guntur', 'Andhra Pradesh', '00000000-0000-0000-0001-000000000004', true),
  ('Tirupati', 'Andhra Pradesh', '00000000-0000-0000-0001-000000000002', true),
  ('Nellore', 'Andhra Pradesh', '00000000-0000-0000-0001-000000000007', true),
  ('Kurnool', 'Andhra Pradesh', '00000000-0000-0000-0001-000000000006', true),
  ('Rajahmundry', 'Andhra Pradesh', '00000000-0000-0000-0001-000000000003', true),
  ('Kakinada', 'Andhra Pradesh', '00000000-0000-0000-0001-000000000003', true),
  ('Anantapur', 'Andhra Pradesh', '00000000-0000-0000-0001-000000000001', true),
  ('Kadapa', 'Andhra Pradesh', '00000000-0000-0000-0001-000000000013', true),
  -- Telangana cities
  ('Warangal', 'Telangana', '00000000-0000-0000-0002-000000000010', true),
  ('Nizamabad', 'Telangana', '00000000-0000-0000-0002-000000000008', true),
  ('Karimnagar', 'Telangana', '00000000-0000-0000-0002-000000000003', true),
  ('Khammam', 'Telangana', '00000000-0000-0000-0002-000000000004', true),
  ('Mahabubnagar', 'Telangana', '00000000-0000-0000-0002-000000000005', true),
  ('Secunderabad', 'Telangana', '00000000-0000-0000-0002-000000000002', true);

-- 9. Update existing Hyderabad city to link to Hyderabad district
UPDATE public.cities
SET district_id = '00000000-0000-0000-0002-000000000002'
WHERE name = 'Hyderabad' AND state = 'Telangana';
