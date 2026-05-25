-- TOTAL WIPE OF TEST ACCOUNTS
-- This clears everything related to these emails to fix the "Database error"
-- in the Supabase Admin API.

DO $$
BEGIN
    -- 1. Unlink identities
    DELETE FROM auth.identities 
    WHERE user_id IN (SELECT id FROM auth.users WHERE email IN ('murali.clinic@aasaanop.in', 'admin@hospital.com', 'vizag.care@aasaanop.in'));
    
    -- 2. Clear sessions/MFA/Factors
    DELETE FROM auth.sessions WHERE user_id IN (SELECT id FROM auth.users WHERE email IN ('murali.clinic@aasaanop.in', 'admin@hospital.com', 'vizag.care@aasaanop.in'));
    DELETE FROM auth.mfa_factors WHERE user_id IN (SELECT id FROM auth.users WHERE email IN ('murali.clinic@aasaanop.in', 'admin@hospital.com', 'vizag.care@aasaanop.in'));
    
    -- 3. Delete the users themselves
    DELETE FROM auth.users WHERE email IN ('murali.clinic@aasaanop.in', 'admin@hospital.com', 'vizag.care@aasaanop.in');
    
    -- 4. Registry cleanup
    DELETE FROM public.clinic_staff WHERE name = 'Staff Murali';
    DELETE FROM public.admin_accounts WHERE email IN ('murali.clinic@aasaanop.in', 'admin@hospital.com', 'vizag.care@aasaanop.in');

    RAISE NOTICE 'TOTAL WIPE COMPLETE. Auth database is now clean.';
END $$;

-- Check if any ghosts remain
SELECT id, email, instance_id FROM auth.users WHERE email IN ('murali.clinic@aasaanop.in', 'admin@hospital.com', 'vizag.care@aasaanop.in');
