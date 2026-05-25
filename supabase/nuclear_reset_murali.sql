-- NUCLEAR RESET FOR MURALI CLINIC ACCOUNT
-- This script wipes and recreates the user to ensure NO stale data or incorrect hashing iterations exist.

DO $$
DECLARE
  v_email TEXT := 'murali.clinic@aasaanop.in';
  v_password TEXT := 'Aasaanop@123';
  v_phone TEXT := '9876543210';
  v_clinic_id UUID := 'c1111111-1111-1111-1111-111111111111';
  v_user_id UUID := 'a1111111-1111-1111-1111-111111111111';
BEGIN
  -- 1. DELETE EVERYWHERE FIRST (CLEAN SLATE)
  DELETE FROM auth.users WHERE email = v_email OR id = v_user_id;
  DELETE FROM public.clinic_staff WHERE phone = v_phone OR id = v_user_id;
  DELETE FROM public.admin_accounts WHERE email = v_email; -- Cleanup potential collision
  
  -- 2. INSERT INTO AUTH.USERS (With Supabase Standard Hashing Iterations)
  INSERT INTO auth.users (
    id, 
    instance_id, 
    email, 
    encrypted_password, 
    email_confirmed_at, 
    raw_app_meta_data, 
    raw_user_meta_data, 
    created_at, 
    updated_at, 
    aud, 
    role,
    is_sso_user,
    is_anonymous
  )
  VALUES (
    v_user_id, 
    '00000000-0000-0000-0000-000000000000', 
    v_email, 
    crypt(v_password, gen_salt('bf', 6)), -- MATCHED TO YOUR INSTANCE (6 rounds)
    now(), 
    jsonb_build_object('provider', 'email', 'providers', array['email'], 'role', 'clinic'), 
    jsonb_build_object('clinic_id', v_clinic_id, 'full_name', 'Staff Murali'),
    now(), 
    now(), 
    'authenticated', 
    'authenticated',
    false,
    false
  );

  -- 3. ENSURE IDENTITY
  INSERT INTO auth.identities (
    id, 
    user_id, 
    identity_data, 
    provider, 
    provider_id,
    last_sign_in_at, 
    created_at, 
    updated_at
  )
  VALUES (
    v_user_id, 
    v_user_id, 
    jsonb_build_object('sub', v_user_id, 'email', v_email), 
    'email', 
    v_user_id, -- provider_id is the user UUID for email provider
    now(), 
    now(), 
    now()
  );

  -- 4. SYNC CLINIC STAFF
  INSERT INTO public.clinic_staff (id, clinic_id, phone, name, role, is_active)
  VALUES (v_user_id, v_clinic_id, v_phone, 'Staff Murali', 'clinic', true);

  RAISE NOTICE 'NUCLEAR RESET COMPLETE: % recreated with ID %', v_email, v_user_id;
END $$;

-- 5. Final Audit
SELECT email, aud, role, (encrypted_password IS NOT NULL) as has_pass, raw_app_meta_data
FROM auth.users 
WHERE email = 'murali.clinic@aasaanop.in';
