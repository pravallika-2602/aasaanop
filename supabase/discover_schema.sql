-- Schema Discovery Script
SELECT '-- Columns in public.clinics --' as table_name, NULL as column_name, NULL as data_type, NULL as is_nullable
UNION ALL
SELECT 'public.clinics', column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'clinics'
ORDER BY 2;

SELECT '-- Columns in public.clinic_staff --' as table_name, NULL as column_name, NULL as data_type, NULL as is_nullable
UNION ALL
SELECT 'public.clinic_staff', column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'clinic_staff'
ORDER BY 2;

SELECT '-- Columns in auth.identities --' as table_name, NULL as column_name, NULL as data_type, NULL as is_nullable
UNION ALL
SELECT 'auth.identities', column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'auth' AND table_name = 'identities'
ORDER BY 2;
