-- Full Side-by-Side Comparison
SELECT 
    email,
    id,
    aud,
    role,
    email_confirmed_at,
    is_sso_user,
    raw_app_meta_data,
    raw_user_meta_data,
    instance_id,
    is_anonymous
FROM auth.users
WHERE email IN ('admin@hospital.com', 'murali.clinic@aasaanop.in');

-- Check central registry for both
SELECT email, role, is_active FROM public.admin_accounts WHERE email IN ('admin@hospital.com', 'murali.clinic@aasaanop.in');

-- Check clinic staff for Murali
SELECT * FROM public.clinic_staff WHERE id = 'a1111111-1111-1111-1111-111111111111' OR phone = '9876543210';
