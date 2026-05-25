-- Compare password hashes
SELECT 
    email, 
    role, 
    aud, 
    substring(encrypted_password from 1 for 10) as hash_prefix,
    length(encrypted_password) as hash_length
FROM auth.users 
WHERE email IN ('murali.clinic@aasaanop.in', 'admin@hospital.com');
