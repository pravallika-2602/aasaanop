-- Password Match Verification
-- This checks if the Postgres crypt function (which we used for seeding)
-- actually agrees that 'Aasaanop@123' matches the stored hash.

SELECT 
    email,
    (encrypted_password = crypt('Aasaanop@123', encrypted_password)) as pwd_test_passed,
    substring(encrypted_password from 1 for 10) as hash_prefix
FROM auth.users
WHERE email IN ('admin@hospital.com', 'murali.clinic@aasaanop.in');
