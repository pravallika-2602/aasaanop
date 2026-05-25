-- DEEP AUDIT: Comparing working account vs Murali account
-- This will reveal any hidden differences in Supabase's internal auth state.

SELECT 
    email,
    id,
    aud,
    role,
    (email_confirmed_at IS NOT NULL) as is_confirmed,
    (encrypted_password IS NOT NULL) as has_password,
    substring(encrypted_password from 1 for 10) as hash_prefix,
    is_sso_user,
    is_anonymous,
    raw_app_meta_data,
    raw_user_meta_data,
    -- This tests if the password actually matches the hash inside the DB engine
    (encrypted_password = crypt('Aasaanop@123', encrypted_password)) as self_test_password
FROM auth.users
WHERE email IN ('admin@hospital.com', 'murali.clinic@aasaanop.in');

-- Also check for any active sessions or locks
SELECT COUNT(*) FROM auth.sessions WHERE user_id IN (
    SELECT id FROM auth.users WHERE email = 'murali.clinic@aasaanop.in'
);
