-- Diagnostics & Seeding for Clinic Admin
-- This script handles existing users by email and syncs them correctly with verified migration data.

-- 1. Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
  v_email TEXT := 'murali.clinic@aasaanop.in';
  v_password TEXT := 'Aasaanop@123';
  v_phone TEXT := '9876543210'; -- Verified from 20260309100000_clinic_demo_data.sql
  v_target_user_id UUID;
  v_clinic_id UUID := 'c1111111-1111-1111-1111-111111111111'; -- Verified from 20260309100000_clinic_demo_data.sql
BEGIN
  -- A. Ensure Clinic exists
  INSERT INTO public.clinics (id, name, phone, city_id, address, is_active)
  VALUES (v_clinic_id, 'Vizag Community Clinic', '0891-270000', '77777777-7777-7777-7777-777777777777', 'Gajuwaka, Vizag', true)
  ON CONFLICT (id) DO UPDATE SET 
    name = EXCLUDED.name,
    phone = EXCLUDED.phone;

  -- B. Check if user already exists in auth.users
  SELECT id INTO v_target_user_id FROM auth.users WHERE email = v_email;

  IF v_target_user_id IS NULL THEN
    v_target_user_id := 'a1111111-1111-1111-1111-111111111111'; -- Static ID if not found
    
    INSERT INTO auth.users (
      id, instance_id, email, encrypted_password, email_confirmed_at, 
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at, aud, role
    )
    VALUES (
      v_target_user_id, '00000000-0000-0000-0000-000000000000', v_email, 
      crypt(v_password, gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', 
      jsonb_build_object('clinic_id', v_clinic_id),
      now(), now(), 'authenticated', 'authenticated'
    );
  ELSE
    -- Update existing user's password and metadata
    UPDATE auth.users SET
      encrypted_password = crypt(v_password, gen_salt('bf')),
      email_confirmed_at = now(),
      raw_user_meta_data = jsonb_build_object('clinic_id', v_clinic_id),
      updated_at = now()
    WHERE id = v_target_user_id;
  END IF;

  -- C. Ensure Identity exists
  IF NOT EXISTS (SELECT 1 FROM auth.identities WHERE user_id = v_target_user_id AND provider = 'email') THEN
    INSERT INTO auth.identities (
      id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
    )
    VALUES (
      v_target_user_id, v_target_user_id, 
      jsonb_build_object('sub', v_target_user_id, 'email', v_email), 
      'email', now(), now(), now()
    );
  END IF;

  -- D. Sync public.clinic_staff registry
  -- CRITICAL: Ensure the staff record uses the SAME ID as auth.users
  DELETE FROM public.clinic_staff WHERE (phone = v_phone OR name = 'Staff Murali') AND id != v_target_user_id; -- Cleanup duplicates

  INSERT INTO public.clinic_staff (id, clinic_id, phone, name, role, is_active)
  VALUES (v_target_user_id, v_clinic_id, v_phone, 'Staff Murali', 'clinic', true)
  ON CONFLICT (id) DO UPDATE SET
    clinic_id = EXCLUDED.clinic_id,
    phone = EXCLUDED.phone,
    name = EXCLUDED.name,
    role = EXCLUDED.role,
    is_active = true;

  RAISE NOTICE 'SUCCESS: Account synced for % with UID %', v_email, v_target_user_id;
END $$;
