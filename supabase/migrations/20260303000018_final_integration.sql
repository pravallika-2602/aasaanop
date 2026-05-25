-- ===================================================
-- AASAANOP Wave 5: Finalizing Strategic Integration
-- ===================================================

-- 1. ENHANCING BOOKINGS FOR DECOUPLED DIAGNOSTICS
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS diagnostic_center_id UUID REFERENCES public.diagnostic_centers(id);
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS is_home_collection BOOLEAN DEFAULT false;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS diagnostic_service_id UUID REFERENCES public.diagnostic_services(id);

-- 2. EDGE FUNCTION SUPPORT MIGRATION
-- Add indexes for common diagnostic booking queries
CREATE INDEX IF NOT EXISTS idx_bookings_diag_center ON public.bookings(diagnostic_center_id);

-- 3. RLS FOR DIAGNOSTIC ENTITIES (Fixing potential gaps)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'diagnostic_centers' AND policyname = 'Diagnostic centers are readable'
    ) THEN
        CREATE POLICY "Diagnostic centers are readable" ON public.diagnostic_centers FOR SELECT USING (true);
    END IF;
END $$;

-- 4. PERMISSIONS FOR ADVANCED ANALYTICS VIEWS
GRANT SELECT ON public.v_hospital_performance TO authenticated;
GRANT SELECT ON public.v_revenue_trends TO authenticated;
GRANT SELECT ON public.v_admin_city_heatmap TO authenticated;
