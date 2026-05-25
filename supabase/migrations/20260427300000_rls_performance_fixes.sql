-- ===================================================
-- AASAANOP - RLS Performance Fixes (Idempotent)
-- Addresses Supabase linter PERFORMANCE WARNs:
--
-- auth_rls_initplan: auth.<func>() in USING clauses is re-evaluated
--   per row. Fix: wrap with (SELECT auth.<func>()) to create an
--   InitPlan that PostgreSQL evaluates once per query.
--
-- multiple_permissive_policies: multiple overlapping permissive
--   policies for same role+action cause each policy to execute for
--   every query. Fix: consolidate into a single policy per table.
-- ===================================================


-- ===================================================
-- PART 1: profiles
-- ===================================================
DROP POLICY IF EXISTS "Users can view their own profile"          ON public.profiles;
DROP POLICY IF EXISTS "Profiles are viewable by tenant members"   ON public.profiles;

CREATE POLICY "Users can view their own profile" ON public.profiles
    FOR SELECT USING ((SELECT auth.uid()) = id);

CREATE POLICY "Profiles are viewable by tenant members" ON public.profiles
    FOR SELECT USING (
        (SELECT auth.uid()) = id
        OR EXISTS (
            SELECT 1 FROM public.memberships m1
            JOIN public.memberships m2 ON m1.tenant_id = m2.tenant_id
            WHERE m1.user_id = (SELECT auth.uid()) AND m2.user_id = profiles.id
        )
        OR public.is_platform_admin()
    );


-- ===================================================
-- PART 2: slots
-- ===================================================
DROP POLICY IF EXISTS "Authenticated patients can lock slots" ON public.slots;
CREATE POLICY "Authenticated patients can lock slots" ON public.slots
    FOR UPDATE USING (
        (SELECT auth.jwt() -> 'app_metadata' ->> 'patient_id') IS NOT NULL
    );


-- ===================================================
-- PART 3: coupons
-- ===================================================
DROP POLICY IF EXISTS "Authenticated patients can read active coupons" ON public.coupons;
CREATE POLICY "Authenticated patients can read active coupons" ON public.coupons
    FOR SELECT USING (
        is_active = true
        AND (SELECT auth.jwt() -> 'app_metadata' ->> 'patient_id') IS NOT NULL
    );


-- ===================================================
-- PART 4: reviews
-- ===================================================
DROP POLICY IF EXISTS "Patients can insert own reviews" ON public.reviews;
CREATE POLICY "Patients can insert own reviews" ON public.reviews
    FOR INSERT WITH CHECK (
        (SELECT auth.jwt() -> 'app_metadata' ->> 'patient_id')::uuid = patient_id
    );


-- ===================================================
-- PART 5: consultations
-- Consolidates 3 overlapping FOR ALL / FOR SELECT policies into 1.
-- ===================================================
DROP POLICY IF EXISTS "doctor_own_consultations"       ON public.consultations;
DROP POLICY IF EXISTS "patient_own_summaries"          ON public.consultations;
DROP POLICY IF EXISTS "service_role_all_consultations" ON public.consultations;
DROP POLICY IF EXISTS "consultations access"           ON public.consultations;

CREATE POLICY "consultations access" ON public.consultations
    FOR ALL USING (
        doctor_id  = (SELECT auth.uid())
        OR patient_id = (SELECT auth.uid())
        OR (SELECT auth.role()) = 'service_role'
    )
    WITH CHECK (
        doctor_id  = (SELECT auth.uid())
        OR (SELECT auth.role()) = 'service_role'
    );


-- ===================================================
-- PART 6: consent_logs
-- Consolidates 2 overlapping policies into 1.
-- ===================================================
DROP POLICY IF EXISTS "read_own_consent_logs"    ON public.consent_logs;
DROP POLICY IF EXISTS "service_role_consent_logs" ON public.consent_logs;
DROP POLICY IF EXISTS "consent_logs access"       ON public.consent_logs;

CREATE POLICY "consent_logs access" ON public.consent_logs
    FOR ALL USING (
        (SELECT auth.uid()) IN (doctor_id, patient_id)
        OR (SELECT auth.role()) = 'service_role'
    );


-- ===================================================
-- PART 7: doctor_slots / doctor_slot_blocks
-- ===================================================
DROP POLICY IF EXISTS "doctor_own_slots" ON public.doctor_slots;
CREATE POLICY "doctor_own_slots" ON public.doctor_slots
    FOR ALL USING (doctor_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "doctor_own_blocks" ON public.doctor_slot_blocks;
CREATE POLICY "doctor_own_blocks" ON public.doctor_slot_blocks
    FOR ALL USING (doctor_id = (SELECT auth.uid()));


-- ===================================================
-- PART 8: admin_accounts
-- Consolidates 2 SELECT-overlapping policies into 1.
-- ===================================================
DROP POLICY IF EXISTS "Admins view own record"        ON public.admin_accounts;
DROP POLICY IF EXISTS "Super Admins manage all admins" ON public.admin_accounts;
DROP POLICY IF EXISTS "Admin accounts access"          ON public.admin_accounts;

CREATE POLICY "Admin accounts access" ON public.admin_accounts
    FOR ALL USING (
        email = ((SELECT auth.jwt()) ->> 'email')
        OR public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    )
    WITH CHECK (
        public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    );


-- ===================================================
-- PART 9: doctors
-- ===================================================
DROP POLICY IF EXISTS "Doctors can manage own profile" ON public.doctors;
CREATE POLICY "Doctors can manage own profile" ON public.doctors
    FOR ALL USING ((SELECT auth.uid()) = id OR public.is_platform_admin());


-- ===================================================
-- PART 10: patients
-- Drop old current_setting()-based policies and the newer auth.uid()
-- versions; recreate all with (SELECT auth.uid()) InitPlan pattern.
-- ===================================================
DROP POLICY IF EXISTS "Patients can view own record"    ON public.patients;
DROP POLICY IF EXISTS "Patients can update own record"  ON public.patients;
DROP POLICY IF EXISTS "Patients can view own profile"   ON public.patients;
DROP POLICY IF EXISTS "Patients can update own profile" ON public.patients;

CREATE POLICY "Patients can view own record" ON public.patients
    FOR SELECT USING ((SELECT auth.uid()) = id OR public.is_platform_admin());

CREATE POLICY "Patients can update own record" ON public.patients
    FOR UPDATE USING ((SELECT auth.uid()) = id OR public.is_platform_admin());


-- ===================================================
-- PART 11: bookings
-- Consolidates 4-5 overlapping SELECT/FOR-ALL policies into 1.
-- ===================================================
DROP POLICY IF EXISTS "Clinic staff can view clinic bookings" ON public.bookings;
DROP POLICY IF EXISTS "Doctors can view own bookings"         ON public.bookings;
DROP POLICY IF EXISTS "Doctors access own bookings"           ON public.bookings;
DROP POLICY IF EXISTS "Patients access own bookings"          ON public.bookings;
DROP POLICY IF EXISTS "Tenant members access tenant bookings" ON public.bookings;
DROP POLICY IF EXISTS "Bookings access"                       ON public.bookings;

CREATE POLICY "Bookings access" ON public.bookings
    FOR ALL USING (
        patient_id  = (SELECT auth.uid())
        OR doctor_id   = (SELECT auth.uid())
        OR hospital_id = public.get_auth_tenant_id()
        OR public.is_member_of_tenant(tenant_id)
        OR public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    )
    WITH CHECK (
        patient_id  = (SELECT auth.uid())
        OR hospital_id = public.get_auth_tenant_id()
        OR public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    );


-- ===================================================
-- PART 12: support_tickets / ticket_messages
-- ===================================================
DROP POLICY IF EXISTS "Patients manage own tickets" ON public.support_tickets;
CREATE POLICY "Patients manage own tickets" ON public.support_tickets
    FOR ALL USING (patient_id = (SELECT auth.uid()) OR public.is_platform_admin());

DROP POLICY IF EXISTS "Patients access own ticket messages" ON public.ticket_messages;
CREATE POLICY "Patients access own ticket messages" ON public.ticket_messages
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.support_tickets st
            WHERE st.id = ticket_id AND st.patient_id = (SELECT auth.uid())
        )
        OR public.is_platform_admin()
    );


-- ===================================================
-- PART 13: memberships
-- ===================================================
DROP POLICY IF EXISTS "Users can view members of their own tenants" ON public.memberships;
CREATE POLICY "Users can view members of their own tenants" ON public.memberships
    FOR SELECT USING (
        tenant_id IN (
            SELECT tenant_id FROM public.memberships WHERE user_id = (SELECT auth.uid())
        )
        OR public.is_platform_admin()
    );


-- ===================================================
-- PART 14: medical_reports
-- ===================================================
DROP POLICY IF EXISTS "Patients manage own reports"          ON public.medical_reports;
DROP POLICY IF EXISTS "Tenant members access medical records" ON public.medical_reports;
DROP POLICY IF EXISTS "Clinic Rx Read"                       ON public.medical_reports;

CREATE POLICY "Patients manage own reports" ON public.medical_reports
    FOR ALL USING (patient_id = (SELECT auth.uid()) OR public.is_platform_admin());

CREATE POLICY "Tenant members access medical records" ON public.medical_reports
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.bookings b
            WHERE b.id = booking_id AND public.is_member_of_tenant(b.tenant_id)
        )
        OR patient_id = (SELECT auth.uid())
        OR public.is_platform_admin()
    );

CREATE POLICY "Clinic Rx Read" ON public.medical_reports
    FOR SELECT USING (
        uploaded_by_clinic_id = public.get_auth_clinic_id()
        OR patient_id          = (SELECT auth.uid())
        OR doctor_id           = public.get_auth_doctor_id()
        OR public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    );


-- ===================================================
-- PART 15: prescriptions
-- ===================================================
DROP POLICY IF EXISTS "Patients view own prescriptions" ON public.prescriptions;
CREATE POLICY "Patients view own prescriptions" ON public.prescriptions
    FOR SELECT USING (patient_id = (SELECT auth.uid()) OR public.is_platform_admin());


-- ===================================================
-- PART 16: clinic_settings
-- Consolidates 3 overlapping policies into 1.
-- Also removes auth.uid() calls (replaced by helper functions).
-- ===================================================
DROP POLICY IF EXISTS "Allow clinic read access to own settings"  ON public.clinic_settings;
DROP POLICY IF EXISTS "Allow clinic write access to own settings" ON public.clinic_settings;
DROP POLICY IF EXISTS "Clinic staff manage own settings"          ON public.clinic_settings;
DROP POLICY IF EXISTS "Clinic settings access"                    ON public.clinic_settings;

CREATE POLICY "Clinic settings access" ON public.clinic_settings
    FOR ALL USING (
        clinic_id = public.get_auth_clinic_id()
        OR public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    )
    WITH CHECK (
        clinic_id = public.get_auth_clinic_id()
        OR public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    );


-- ===================================================
-- PART 17: clinic_queues
-- Consolidates 2 overlapping FOR ALL policies into 1.
-- ===================================================
DROP POLICY IF EXISTS "Platform Admin full access clinic queues" ON public.clinic_queues;
DROP POLICY IF EXISTS "Tenant members manage own queue"          ON public.clinic_queues;
DROP POLICY IF EXISTS "Clinic queue access"                      ON public.clinic_queues;

CREATE POLICY "Clinic queue access" ON public.clinic_queues
    FOR ALL USING (
        public.is_member_of_tenant(clinic_id)
        OR public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    )
    WITH CHECK (
        public.is_member_of_tenant(clinic_id)
        OR public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    );


-- ===================================================
-- PART 18: clinic_staff
-- Consolidates 2 overlapping FOR ALL policies into 1.
-- ===================================================
DROP POLICY IF EXISTS "Platform Admin manage staff"      ON public.clinic_staff;
DROP POLICY IF EXISTS "Clinic Owner manage clinic staff" ON public.clinic_staff;
DROP POLICY IF EXISTS "Clinic staff access"              ON public.clinic_staff;

CREATE POLICY "Clinic staff access" ON public.clinic_staff
    FOR ALL USING (
        (
            public.get_auth_role() IN ('clinic_admin', 'clinic')
            AND clinic_id = public.get_auth_clinic_id()
        )
        OR public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    )
    WITH CHECK (
        (
            public.get_auth_role() IN ('clinic_admin', 'clinic')
            AND clinic_id = public.get_auth_clinic_id()
        )
        OR public.get_auth_role() IN ('platform_admin', 'platform_super_admin')
    );
