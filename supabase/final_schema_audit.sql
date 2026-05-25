-- FINAL SCHEMA AUDIT: What actually exists?
SELECT 
    schemaname, 
    tablename, 
    rowsecurity as rls_enabled
FROM pg_tables 
WHERE schemaname = 'public'
AND tablename IN ('wallets', 'clinic_wallets', 'clinic_subscriptions', 'whatsapp_message_queue', 'clinic_queues', 'bookings');

-- Check for the 'wallets' table specifically
SELECT count(*) FROM pg_tables WHERE tablename = 'wallets' AND schemaname = 'public';

-- Check for the 'clinic_subscriptions' table specifically
SELECT count(*) FROM pg_tables WHERE tablename = 'clinic_subscriptions' AND schemaname = 'public';
