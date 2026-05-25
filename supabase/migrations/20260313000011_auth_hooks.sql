-- ===================================================
-- AASAANOP - Supabase Auth Hook Integration
-- ===================================================

-- 1. Sync auth.users to public.patients (Post-Signup Hook)
-- This ensures that whenever a phone user signs up, they get a patient profile automatically.
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Check if they are a patient (standard login)
  -- If we don't have a role yet, default to patient.
  INSERT INTO public.patients (id, phone, name)
  VALUES (
    NEW.id, 
    COALESCE(NEW.phone, 'N/A'), 
    COALESCE(NEW.raw_user_meta_data->>'name', NULL)
  )
  ON CONFLICT (phone) DO UPDATE
  SET id = EXCLUDED.id -- Adopt the new auth ID
  WHERE public.patients.id IS NULL; -- Only if not already linked

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- 2. Custom Access Token Hook
-- This function is called by Supabase Auth whenever it generates a JWT.
-- It injects our custom 'role', 'patient_id', 'doctor_id', etc. into app_metadata.
-- This makes RLS and client-side bouncer logic tamper-proof.
CREATE OR REPLACE FUNCTION public.custom_access_token_hook(event jsonb)
RETURNS jsonb AS $$
DECLARE
  v_claims jsonb;
  v_role text;
  v_user_id uuid;
  v_email text;
  v_patient_id uuid;
  v_doctor_id uuid;
  v_clinic_id uuid;
  v_hospital_id uuid;
BEGIN
  v_user_id := (event->>'user_id')::uuid;
  v_claims := event->'claims';
  v_email := v_claims->>'email';
  
  -- 1. Determine Identity & Role from Database (Source of Truth)
  
  -- Level A: Platform/Hospital Admins (admin_accounts)
  SELECT role, hospital_id INTO v_role, v_hospital_id 
  FROM public.admin_accounts 
  WHERE email = v_email AND is_active = true;

  -- Level B: Doctors (doctors table)
  IF v_role IS NULL THEN
    SELECT 'doctor', id INTO v_role, v_doctor_id 
    FROM public.doctors 
    WHERE id = v_user_id AND is_active = true;
  END IF;

  -- Level C: Profile-based roles (Clinic staff, Patients)
  IF v_role IS NULL THEN
    SELECT role, id INTO v_role, v_user_id 
    FROM public.profiles 
    WHERE id = v_user_id;

    -- Map 'staff' or 'admin' in profiles to 'clinic_admin' for the bouncer
    IF v_role IN ('staff', 'admin') THEN
        v_role := 'clinic_admin';
    END IF;
  END IF;

  -- Default fallback
  v_role := COALESCE(v_role, 'patient');

  -- 2. Enrich the JWT Payload (app_metadata is inside claims)
  -- Initialize app_metadata if it doesnt exist
  IF (v_claims->'app_metadata') IS NULL THEN
    v_claims := jsonb_set(v_claims, '{app_metadata}', '{}'::jsonb);
  END IF;

  -- Set the Role (Tamper-proof)
  v_claims := jsonb_set(v_claims, '{app_metadata,role}', to_jsonb(v_role));
  
  -- Set Context IDs for RLS performance
  -- These match the keys used in public.get_auth_tenant_id() etc.
  IF v_hospital_id IS NOT NULL THEN
    v_claims := jsonb_set(v_claims, '{app_metadata,hospital_id}', to_jsonb(v_hospital_id));
    v_claims := jsonb_set(v_claims, '{app_metadata,tenant_id}', to_jsonb(v_hospital_id));
  END IF;

  RETURN jsonb_build_object('claims', v_claims);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 3. Grant access to Auth Hooks
-- (Standard Supabase setup requirement for Custom Access Token Hooks)
-- GRANT USAGE ON SCHEMA public TO supabase_auth_admin;
-- GRANT EXECUTE ON FUNCTION public.custom_access_token_hook TO supabase_auth_admin;

-- 4. Set RLS on Auth Hook tables if needed
-- (Not required for standard hooks, as they run as service role usually, but good for safety)
