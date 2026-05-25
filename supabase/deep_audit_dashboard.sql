-- Deep Schema Audit for Clinic Dashboard
SELECT 
    table_name, 
    table_schema,
    (SELECT string_agg(column_name || ' ' || data_type, ', ') FROM information_schema.columns c WHERE c.table_name = t.table_name AND c.table_schema = t.table_schema) as columns
FROM information_schema.tables t
WHERE table_name IN ('clinic_subscriptions', 'whatsapp_message_queue', 'wallets', 'clinic_queues', 'bookings')
AND table_schema = 'public';

-- Check for any RPC issues - listing all functions in public schema
SELECT 
    p.proname as function_name,
    pg_get_function_arguments(p.oid) as arguments,
    pg_get_function_result(p.oid) as result_type
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
AND p.proname IN ('get_clinic_dashboard_stats', 'get_todays_appointments');
