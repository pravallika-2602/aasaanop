-- AUDIT: Check for missing dashboard components
-- This checks for the specific RPCs and tables that returned 400/404 errors.

SELECT 'Function' as type, routine_name as name, routine_schema as schema
FROM information_schema.routines 
WHERE routine_name IN ('get_clinic_dashboard_stats', 'get_todays_appointments')
AND routine_schema = 'public'

UNION ALL

SELECT 'Table' as type, table_name as name, table_schema as schema
FROM information_schema.tables 
WHERE table_name IN ('clinic_subscriptions', 'whatsapp_message_queue')
AND table_schema = 'public';

-- Also check parameters for the RPCs if they exist
SELECT 
    r.routine_name,
    p.parameter_name,
    p.data_type,
    p.parameter_mode
FROM information_schema.routines r
JOIN information_schema.parameters p ON r.specific_name = p.specific_name
WHERE r.routine_name IN ('get_clinic_dashboard_stats', 'get_todays_appointments')
ORDER BY r.routine_name, p.ordinal_position;
