-- Final verification of columns for suspected tables
SELECT 
    table_name,
    column_name, 
    data_type 
FROM information_schema.columns 
WHERE table_name IN ('wallets', 'clinic_wallets', 'clinic_subscriptions') 
AND table_schema = 'public'
ORDER BY table_name, ordinal_position;
