-- ===================================================
-- AASAANOP Wave 4: Specialized Diagnostic Infrastructure
-- ===================================================

-- 1. DIAGNOSTIC CENTERS (Separate from Hospitals for cleaner scale)
CREATE TABLE IF NOT EXISTS public.diagnostic_centers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  city_id UUID NOT NULL REFERENCES public.cities(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  location_lat NUMERIC,
  location_lng NUMERIC,
  images TEXT[] NOT NULL DEFAULT '{}',
  rating NUMERIC(3,2) DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_marketplace_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 2. DIAGNOSTIC SERVICES (Test Catalogue)
CREATE TABLE IF NOT EXISTS public.diagnostic_services (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  center_id UUID NOT NULL REFERENCES public.diagnostic_centers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL, -- e.g., 'Pathology', 'Radiology'
  price NUMERIC(10,2) NOT NULL DEFAULT 0,
  preparation_instructions TEXT, -- "Fasted for 12 hours"
  sample_type TEXT, -- "Blood", "Urine", "Swab"
  turnaround_time_hours INTEGER DEFAULT 24,
  home_collection_available BOOLEAN DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 3. RLS POLICIES FOR DIAGNOSTICS
ALTER TABLE public.diagnostic_centers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diagnostic_services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Diagnostics are publicly readable" ON public.diagnostic_centers FOR SELECT USING (is_active = true);
CREATE POLICY "Diagnostic services are publicly readable" ON public.diagnostic_services FOR SELECT USING (is_active = true);

-- 4. INTEGRATION WITH ENGINES
-- Update Slot entity_type constraint
ALTER TABLE public.slots DROP CONSTRAINT IF EXISTS slots_entity_type_check;
ALTER TABLE public.slots ADD CONSTRAINT slots_entity_type_check CHECK (entity_type IN ('doctor', 'scan', 'lab', 'diagnostic'));

-- Update Booking type constraint
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_type_check;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_type_check CHECK (type IN ('op', 'scan', 'lab', 'diagnostic'));

-- Index for diagnostic discovery
CREATE INDEX IF NOT EXISTS idx_diag_services_center ON public.diagnostic_services(center_id);
CREATE INDEX IF NOT EXISTS idx_diag_centers_city ON public.diagnostic_centers(city_id);

-- 5. TRIGGER FOR UPDATED_AT
CREATE TRIGGER update_diagnostic_centers_updated_at BEFORE UPDATE ON public.diagnostic_centers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_diagnostic_services_updated_at BEFORE UPDATE ON public.diagnostic_services
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
