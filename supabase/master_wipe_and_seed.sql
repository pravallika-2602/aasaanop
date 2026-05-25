-- MASTER WIPE & SEED: GROUND ZERO RESET
-- This script removes ALL active test users and recreates them with 6-round hashing 
-- to match your environment's verified working pattern.

DO $$
DECLARE
  v_hospital_email TEXT := 'admin@hospital.com';
  v_clinic_email TEXT := 'murali.clinic@aasaanop.in';
  v_password TEXT := 'Aasaanop@123';
  v_instance_id UUID := '00000000-0000-0000-0000-000000000000';
  
  -- IDs
  v_hospital_user_id UUID := 'b2222222-2222-2222-2222-222222222222';
  v_clinic_user_id UUID := 'a1111111-1111-1111-1111-111111111111';
  v_clinic_id UUID := 'c1111111-1111-1111-1111-111111111111';
BEGIN
  -- 1. CLEAN EVERYTHING (DANGER: Wipes these specific test roles)
  DELETE FROM auth.users WHERE email IN (v_hospital_email, v_clinic_email);
  DELETE FROM auth.identities WHERE email IN (v_hospital_email, v_clinic_email);
  DELETE FROM public.clinic_staff; -- Clear registry for clean sync
  DELETE FROM public.admin_accounts WHERE email IN (v_hospital_email, v_clinic_email);
  -- DELETE FROM public.clinics WHERE id = v_clinic_id; -- Keep clinic but fix phone if needed
  
  -- Ensure Clinic exists
  INSERT INTO public.clinics (id, name, phone, city_id, address, is_active)
  VALUES (v_clinic_id, 'Vizag Community Clinic', '9876543210', '77777777-7777-7777-7777-777777777777', 'Gajuwaka, Vizag', true)
  ON CONFLICT (id) DO UPDATE SET phone = EXCLUDED.phone;

  -- 2. CREATE CLINIC ADMIN (MURALI)
  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password, email_confirmed_at, 
    raw_app_meta_data, raw_user_meta_data, aud, role, is_sso_user, is_anonymous
  )
  VALUES (
    v_clinic_user_id, v_instance_id, v_clinic_email, 
    crypt(v_password, gen_salt('bf', 6)), -- 6 ROUNDS MATCHED
    now(), 
    jsonb_build_object('provider', 'email', 'providers', array['email'], 'role', 'clinic'), 
    jsonb_build_object('clinic_id', v_clinic_id, 'full_name', 'Staff Murali'),
    'authenticated', 'authenticated', false, false
  );

  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (v_clinic_user_id, v_clinic_user_id, jsonb_build_object('sub', v_clinic_user_id, 'email', v_clinic_email, 'email_verified', true), 'email', v_clinic_user_id, now(), now(), now());

  INSERT INTO public.clinic_staff (id, clinic_id, phone, name, role, is_active)
  VALUES (v_clinic_user_id, v_clinic_id, '9876543210', 'Staff Murali', 'clinic', true);

  -- 3. CREATE HOSPITAL ADMIN (RE-SEEDING TO ENSURE CONSISTENCY)
  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password, email_confirmed_at, 
    raw_app_meta_data, raw_user_meta_data, aud, role, is_sso_user, is_anonymous
  )
  VALUES (
    v_hospital_user_id, v_instance_id, v_hospital_email, 
    crypt(v_password, gen_salt('bf', 6)), -- 6 ROUNDS MATCHED
    now(), 
    jsonb_build_object('provider', 'email', 'providers', array['email'], 'role', 'platform_admin'), 
    jsonb_build_object('full_name', 'Hospital Admin'),
    'authenticated', 'authenticated', false, false
  );

  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (v_hospital_user_id, v_hospital_user_id, jsonb_build_object('sub', v_hospital_user_id, 'email', v_hospital_email, 'email_verified', true), 'email', v_hospital_user_id, now(), now(), now());

  INSERT INTO public.admin_accounts (email, role, is_active)
  VALUES (v_hospital_email, 'platform_admin', true);

  RAISE NOTICE 'MASTER WIPE & SEED COMPLETE.';
END $$;

-- AUDIT
SELECT email, substring(encrypted_password from 1 for 10) as hash_prefix, raw_app_meta_data
FROM auth.users 
WHERE email IN ('admin@hospital.com', 'murali.clinic@aasaanop.in');
