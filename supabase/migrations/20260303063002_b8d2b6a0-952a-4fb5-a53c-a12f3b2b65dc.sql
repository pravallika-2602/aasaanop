
-- Add description and map_url columns to hospitals
ALTER TABLE public.hospitals ADD COLUMN description text;
ALTER TABLE public.hospitals ADD COLUMN map_url text;

-- Seed KIMS Hospitals with description and map URL
UPDATE public.hospitals 
SET description = 'KIMS Hospitals (Krishna Institute of Medical Sciences) is one of the largest corporate healthcare groups in Andhra Pradesh and Telangana. Established in 2000, KIMS is a multi-specialty tertiary care hospital offering world-class medical services across cardiology, neurology, orthopedics, oncology, nephrology, and more. The hospital is equipped with state-of-the-art infrastructure, advanced diagnostic facilities, and a team of highly experienced doctors committed to delivering compassionate patient care.',
    map_url = 'https://www.google.com/maps/search/?api=1&query=KIMS+Hospitals+Secunderabad+Hyderabad'
WHERE id = '00000002-0000-0000-0000-000000000004';
