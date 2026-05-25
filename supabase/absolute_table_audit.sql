-- ABSOLUTE AUDIT: List all tables in public schema
SELECT tablename 
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY tablename;

-- Check for the specific RLS status of these tables
SELECT 
    tablename, 
    rowsecurity as rls_enabled
FROM pg_tables 
WHERE schemaname = 'public'
AND tablename IN ('wallets', 'clinic_wallets', 'clinic_subscriptions', 'whatsapp_message_queue', 'clinic_queues', 'bookings');
