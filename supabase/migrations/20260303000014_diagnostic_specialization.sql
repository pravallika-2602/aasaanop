-- ===================================================
-- AASAANOP Wave 4: Specialized Lab & Scan Infrastructure
-- ===================================================

-- 1. Flag hospitals as diagnostic centers
ALTER TABLE public.hospitals ADD COLUMN IF NOT EXISTS facility_type TEXT NOT NULL DEFAULT 'hospital' CHECK (facility_type IN ('hospital', 'diagnostic_center'));

-- 2. Add sub-type for medical reports (e.g. radiology vs pathology)
ALTER TABLE public.medical_reports ADD COLUMN IF NOT EXISTS report_type TEXT DEFAULT 'general' CHECK (report_type IN ('radiology', 'pathology', 'prescription', 'general'));

-- 3. Enhance hospital specialties to include specific diagnostic equipment
-- This helps Unified Search 2.0 find "MRI" specifically
ALTER TABLE public.hospitals ADD COLUMN IF NOT EXISTS equipment_available TEXT[] DEFAULT '{}';

-- 4. Update existing lab/scan providers
UPDATE public.hospitals 
SET facility_type = 'diagnostic_center' 
WHERE specialties @> ARRAY['Lab Tests'] OR specialties @> ARRAY['Scans'];
