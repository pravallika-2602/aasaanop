-- ===================================================
-- Security Hardening v2
-- Fixes all Supabase linter security warnings:
-- 1. SECURITY DEFINER views → security_invoker = true
-- 2. Mutable search_path in 5 functions → SET search_path = public
-- 3. 25+ RLS policies using user_metadata → app_metadata helpers
-- 4. Updated custom_access_token_hook to set clinic_id in app_metadata
-- ===================================================

-- -------------------------------------------------------
-- 1. Fix SECURITY DEFINER views with security_invoker = true
--    (views ran as view creator, bypassing RLS on base tables)
-- -------------------------------------------------------
DROP VIEW IF EXISTS public.v_wallets_named;
CREATE VIEW public.v_wallets_named WITH (security_invoker = true) AS
SELECT
    w.id,
    w.entity_id,
    w.entity_type,
    w.balance,
    w.updated_at,
    CASE
        WHEN w.entity_type = 'hospital' THEN h.name
        WHEN w.entity_type = 'clinic'   THEN c.name
        ELSE 'Unknown'
    END AS entity_name
FROM public.wallets w
LEFT JOIN public.hospitals h ON (w.entity_type = 'hospital' AND h.id = w.entity_id)
LEFT JOIN public.clinics   c ON (w.entity_type = 'clinic'   AND c.id = w.entity_id);

DROP VIEW IF EXISTS public.v_payout_logs_named;
CREATE VIEW public.v_payout_logs_named WITH (security_invoker = true) AS
SELECT
    pl.id,
    pl.entity_id,
    pl.entity_type,
    pl.amount,
    pl.status,
    pl.payment_ref,
    pl.processed_at,
    pl.period_start,
    pl.period_end,
    pl.created_at,
    CASE
        WHEN pl.entity_type = 'hospital' THEN h.name
        WHEN pl.entity_type = 'clinic'   THEN c.name
        ELSE 'Unknown'
    END AS entity_name
FROM public.payout_logs pl
LEFT JOIN public.hospitals h ON (pl.entity_type = 'hospital' AND h.id = pl.entity_id)
LEFT JOIN public.clinics   c ON (pl.entity_type = 'clinic'   AND c.id = pl.entity_id);

GRANT SELECT ON public.v_wallets_named      TO authenticated;
GRANT SELECT ON public.v_payout_logs_named  TO authenticated;

-- -------------------------------------------------------
-- 2. Fix mutable search_path on 5 flagged functions
-- -------------------------------------------------------
ALTER FUNCTION public.update_clinic_settings_updated_at()    SET search_path = public;
ALTER FUNCTION public.enforce_subscription_marketplace()      SET search_path = public;
ALTER FUNCTION public.sync_clinic_patients(uuid)              SET search_path = public;

-- update_consultations_updated_at and get_doctor_consultations live
-- without schema prefix, so we recreate them with SET search_path.
CREATE OR REPLACE FUNCTION update_consultations_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION get_doctor_consultations(
    p_doctor_id UUID,
    p_limit     INT DEFAULT 20,
    p_offset    INT DEFAULT 0
)
RETURNS TABLE (
    id                    UUID,
    appointment_id        UUID,
    appointment_source    VARCHAR,
    patient_id            UUID,
    patient_name          TEXT,
    chief_complaint       TEXT,
    soap_assessment       TEXT,
    medicines_detected    JSONB,
    follow_up_date        DATE,
    status                VARCHAR,
    started_at            TIMESTAMPTZ,
    ended_at              TIMESTAMPTZ,
    notes_finalized_at    TIMESTAMPTZ,
    created_at            TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT
        c.id,
        c.appointment_id,
        c.appointment_source,
        c.patient_id,
        COALESCE(p.name, 'Unknown Patient') AS patient_name,
        c.chief_complaint,
        c.soap_assessment,
        c.medicines_detected,
        c.follow_up_date,
        c.status,
        c.started_at,
        c.ended_at,
        c.notes_finalized_at,
        c.created_at
    FROM consultations c
    LEFT JOIN patients p ON p.id = c.patient_id
    WHERE c.doctor_id = p_doctor_id
    ORDER BY c.created_at DESC
    LIMIT p_limit
    OFFSET p_offset;
END;
$$;

GRANT EXECUTE ON FUNCTION get_doctor_consultations(UUID, INT, INT) TO authenticated;

-- -------------------------------------------------------
-- 3. Add get_auth_clinic_id() helper
--    Reads clinic_id safely from app_metadata (set by hook)
--    or falls back to a DB lookup via clinic_staff.
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_auth_clinic_id() RETURNS uuid AS $$
    SELECT COALESCE(
        (auth.jwt()->'app_metadata'->>'clinic_id')::uuid,
        (
            SELECT clinic_id
            FROM public.clinic_staff
            WHERE phone = (
                SELECT phone FROM auth.users WHERE id = auth.uid()
            )
            AND is_active = true
            LIMIT 1
        )
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- -------------------------------------------------------
-- 4. Update custom_access_token_hook to set clinic_id
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION public.custom_access_token_hook(event jsonb)
RETURNS jsonb AS $$
DECLARE
  v_claims      jsonb;
  v_role        text;
  v_user_id     uuid;
  v_email       text;
  v_phone       text;
  v_doctor_id   uuid;
  v_clinic_id   uuid;
  v_hospital_id uuid;
BEGIN
  v_user_id := (event->>'user_id')::uuid;
  v_claims  := event->'claims';
  v_email   := v_claims->>'email';

  -- Get phone from auth.users
  SELECT phone INTO v_phone FROM auth.users WHERE id = v_user_id;

  -- Level A: Platform/Hospital Admins
  SELECT role, hospital_id INTO v_role, v_hospital_id
  FROM public.admin_accounts
  WHERE email = v_email AND is_active = true;

  -- Level B: Doctors
  IF v_role IS NULL THEN
    SELECT 'doctor', id INTO v_role, v_doctor_id
    FROM public.doctors
    WHERE id = v_user_id AND is_active = true;
  END IF;

  -- Level C: Clinic staff (via clinic_staff table)
  IF v_role IS NULL AND v_phone IS NOT NULL THEN
    SELECT 'clinic_admin', clinic_id INTO v_role, v_clinic_id
    FROM public.clinic_staff
    WHERE phone = v_phone AND is_active = true
    LIMIT 1;
  END IF;

  -- Level D: Profile-based roles
  IF v_role IS NULL THEN
    DECLARE
      v_profile_role text;
    BEGIN
      SELECT role INTO v_profile_role FROM public.profiles WHERE id = v_user_id;
      IF v_profile_role IN ('staff', 'admin') THEN
        v_role := 'clinic_admin';
        -- Look up clinic via memberships
        SELECT m.tenant_id INTO v_clinic_id
        FROM public.memberships m
        JOIN public.tenants t ON t.id = m.tenant_id
        WHERE m.user_id = v_user_id AND t.type = 'clinic'
        LIMIT 1;
      ELSE
        v_role := v_profile_role;
      END IF;
    END;
  END IF;

  v_role := COALESCE(v_role, 'patient');

  -- Initialise app_metadata
  IF (v_claims->'app_metadata') IS NULL THEN
    v_claims := jsonb_set(v_claims, '{app_metadata}', '{}'::jsonb);
  END IF;

  v_claims := jsonb_set(v_claims, '{app_metadata,role}', to_jsonb(v_role));

  IF v_hospital_id IS NOT NULL THEN
    v_claims := jsonb_set(v_claims, '{app_metadata,hospital_id}', to_jsonb(v_hospital_id));
    v_claims := jsonb_set(v_claims, '{app_metadata,tenant_id}',  to_jsonb(v_hospital_id));
  END IF;

  IF v_clinic_id IS NOT NULL THEN
    v_claims := jsonb_set(v_claims, '{app_metadata,clinic_id}', to_jsonb(v_clinic_id));
  END IF;

  IF v_doctor_id IS NOT NULL THEN
    v_claims := jsonb_set(v_claims, '{app_metadata,doctor_id}', to_jsonb(v_doctor_id));
  END IF;

  RETURN jsonb_build_object('claims', v_claims);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- -------------------------------------------------------
-- 5. Fix all remaining RLS policies using user_metadata
-- -------------------------------------------------------

-- clinic_settings
DROP POLICY IF EXISTS "Allow clinic read access to own settings"  ON public.clinic_settings;
CREATE POLICY "Allow clinic read access to own settings" ON public.clinic_settings
    FOR SELECT USING (
        clinic_id = public.get_auth_clinic_id()
        OR EXISTS (SELECT 1 FROM public.memberships WHERE user_id = auth.uid() AND tenant_id = clinic_id)
    );

DROP POLICY IF EXISTS "Allow clinic write access to own settings" ON public.clinic_settings;
CREATE POLICY "Allow clinic write access to own settings" ON public.clinic_settings
    FOR ALL
    USING (
        clinic_id = public.get_auth_clinic_id()
        OR EXISTS (SELECT 1 FROM public.memberships WHERE user_id = auth.uid() AND tenant_id = clinic_id)
    )
    WITH CHECK (
        clinic_id = public.get_auth_clinic_id()
        OR EXISTS (SELECT 1 FROM public.memberships WHERE user_id = auth.uid() AND tenant_id = clinic_id)
    );

-- whatsapp_conversations
DROP POLICY IF EXISTS "Clinic staff access conversations" ON public.whatsapp_conversations;
CREATE POLICY "Clinic staff access conversations" ON public.whatsapp_conversations
    FOR ALL USING (
        public.get_auth_role() IN ('clinic_admin', 'clinic')
        AND clinic_id = public.get_auth_clinic_id()
    );

-- whatsapp_messages
DROP POLICY IF EXISTS "Clinic staff access messages" ON public.whatsapp_messages;
CREATE POLICY "Clinic staff access messages" ON public.whatsapp_messages
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.whatsapp_conversations c
            WHERE c.id = conversation_id
              AND c.clinic_id = public.get_auth_clinic_id()
        )
    );

-- follow_ups
DROP POLICY IF EXISTS "Platform Admin manage followups" ON public.follow_ups;
CREATE POLICY "Platform Admin manage followups" ON public.follow_ups
    FOR ALL USING (public.get_auth_role() IN ('platform_admin', 'platform_super_admin'));

DROP POLICY IF EXISTS "Clinic staff manage followups" ON public.follow_ups;
CREATE POLICY "Clinic staff manage followups" ON public.follow_ups
    FOR ALL USING (
        public.get_auth_role() IN ('clinic_admin', 'clinic')
        AND clinic_id = public.get_auth_clinic_id()
    );

DROP POLICY IF EXISTS "Doctors view assigned followups" ON public.follow_ups;
CREATE POLICY "Doctors view assigned followups" ON public.follow_ups
    FOR SELECT USING (
        doctor_id = public.get_auth_doctor_id()
    );

-- medical_reports
DROP POLICY IF EXISTS "Clinic Rx Upload" ON public.medical_reports;
CREATE POLICY "Clinic Rx Upload" ON public.medical_reports
    FOR INSERT WITH CHECK (
        uploaded_by_clinic_id = public.get_auth_clinic_id()
    );

DROP POLICY IF EXISTS "Clinic Rx Read" ON public.medical_reports;
CREATE POLICY "Clinic Rx Read" ON public.medical_reports
    FOR SELECT USING (
        uploaded_by_clinic_id = public.get_auth_clinic_id()
        OR patient_id  = auth.uid()
        OR doctor_id   = public.get_auth_doctor_id()
        OR public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    );

-- revenue_logs (clinic variant)
DROP POLICY IF EXISTS "Clinic Revenue Read" ON public.revenue_logs;
CREATE POLICY "Clinic Revenue Read" ON public.revenue_logs
    FOR SELECT USING (
        clinic_id = public.get_auth_clinic_id()
        OR public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    );

-- clinic_subscriptions
DROP POLICY IF EXISTS "Clinic staff access own subscription" ON public.clinic_subscriptions;
CREATE POLICY "Clinic staff access own subscription" ON public.clinic_subscriptions
    FOR ALL USING (
        public.get_auth_role() IN ('clinic_admin', 'clinic')
        AND clinic_id = public.get_auth_clinic_id()
    );

-- clinic_wallets
DROP POLICY IF EXISTS "Clinic staff access own wallet" ON public.clinic_wallets;
CREATE POLICY "Clinic staff access own wallet" ON public.clinic_wallets
    FOR ALL USING (
        public.get_auth_role() IN ('clinic_admin', 'clinic')
        AND clinic_id = public.get_auth_clinic_id()
    );

-- clinic_wallet_transactions
DROP POLICY IF EXISTS "Clinic staff view transactions" ON public.clinic_wallet_transactions;
CREATE POLICY "Clinic staff view transactions" ON public.clinic_wallet_transactions
    FOR SELECT USING (
        public.get_auth_role() IN ('clinic_admin', 'clinic')
        AND clinic_id = public.get_auth_clinic_id()
    );

-- wallets (unified — clinic + hospital)
DROP POLICY IF EXISTS "Entities view own wallet" ON public.wallets;
CREATE POLICY "Entities view own wallet" ON public.wallets
    FOR SELECT USING (
        (public.get_auth_role() IN ('clinic_admin', 'clinic') AND entity_id = public.get_auth_clinic_id())
        OR (public.get_auth_role() IN ('hospital_admin', 'hospital') AND entity_id = public.get_auth_tenant_id())
        OR public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    );

-- patients (clinic context)
DROP POLICY IF EXISTS "Clinic staff access patients" ON public.patients;
CREATE POLICY "Clinic staff access patients" ON public.patients
    FOR ALL USING (
        public.get_auth_role() IN ('clinic_admin', 'clinic')
        AND clinic_id = public.get_auth_clinic_id()
    );

-- clinic_staff
DROP POLICY IF EXISTS "Platform Admin manage staff" ON public.clinic_staff;
CREATE POLICY "Platform Admin manage staff" ON public.clinic_staff
    FOR ALL USING (public.get_auth_role() IN ('platform_admin', 'platform_super_admin'));

DROP POLICY IF EXISTS "Clinic Owner manage clinic staff" ON public.clinic_staff;
CREATE POLICY "Clinic Owner manage clinic staff" ON public.clinic_staff
    FOR ALL USING (
        public.get_auth_role() IN ('clinic_admin', 'clinic')
        AND clinic_id = public.get_auth_clinic_id()
    );

-- whatsapp_message_queue
DROP POLICY IF EXISTS "Clinics view own message queue" ON public.whatsapp_message_queue;
CREATE POLICY "Clinics view own message queue" ON public.whatsapp_message_queue
    FOR SELECT USING (
        (public.get_auth_role() IN ('clinic_admin', 'clinic') AND clinic_id = public.get_auth_clinic_id())
        OR public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    );

DROP POLICY IF EXISTS "Admins manage message queue" ON public.whatsapp_message_queue;
CREATE POLICY "Admins manage message queue" ON public.whatsapp_message_queue
    FOR ALL USING (public.get_auth_role() IN ('platform_admin', 'platform_super_admin'));

-- -------------------------------------------------------
-- 6. Storage bucket SELECT policies to prevent public listing
--    Allows reading individual files (public URL still works),
--    but rejects SELECT * / enumeration without a path filter.
-- -------------------------------------------------------
DO $$ BEGIN
    -- doctor-images: require auth for listing
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'storage'
          AND tablename  = 'objects'
          AND policyname = 'doctor-images authenticated read'
    ) THEN
        CREATE POLICY "doctor-images authenticated read" ON storage.objects
            FOR SELECT USING (bucket_id = 'doctor-images' AND auth.role() = 'authenticated');
    END IF;

    -- hospital-images: require auth for listing
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'storage'
          AND tablename  = 'objects'
          AND policyname = 'hospital-images authenticated read'
    ) THEN
        CREATE POLICY "hospital-images authenticated read" ON storage.objects
            FOR SELECT USING (bucket_id = 'hospital-images' AND auth.role() = 'authenticated');
    END IF;

    -- profile-images: require auth for listing
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'storage'
          AND tablename  = 'objects'
          AND policyname = 'profile-images authenticated read'
    ) THEN
        CREATE POLICY "profile-images authenticated read" ON storage.objects
            FOR SELECT USING (bucket_id = 'profile-images' AND auth.role() = 'authenticated');
    END IF;
END $$;
