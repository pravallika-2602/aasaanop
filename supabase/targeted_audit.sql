-- TARGETED SCHEMA AUDIT
SELECT table_name, table_schema
FROM information_schema.tables 
WHERE table_name IN ('wallets', 'clinic_wallets', 'clinic_subscriptions', 'whatsapp_message_queue', 'clinic_queues', 'bookings')
AND table_schema = 'public';

SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'wallets' AND table_schema = 'public';

SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'clinic_queues' AND table_schema = 'public';
