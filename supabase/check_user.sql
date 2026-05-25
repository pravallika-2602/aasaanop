-- Diagnostics Script
SELECT 
    id, 
    email, 
    instance_id, 
    email_confirmed_at, 
    last_sign_in_at, 
    raw_app_meta_data, 
    raw_user_meta_data,
    (encrypted_password IS NOT NULL) as has_password
FROM auth.users 
WHERE email = 'murali.clinic@aasaanop.in'
OR email = 'admin@hospital.com' -- Check another one for comparison
LIMIT 5;

-- Check instance_id of ANY user to see what it should be
SELECT instance_id, count(*) 
FROM auth.users 
GROUP BY instance_id;
