-- ===================================================
-- AASAANOP - Platform Robustness & Audit Infrastructure
-- ===================================================

-- 1. Unified Audit Logger
CREATE OR REPLACE FUNCTION public.log_audit_event()
RETURNS TRIGGER AS $$
DECLARE
    v_actor_id UUID;
    v_old_data JSONB := NULL;
    v_new_data JSONB := NULL;
BEGIN
    -- Attempt to get actor from JWT metadata
    BEGIN
        v_actor_id := (auth.jwt() ->> 'sub')::uuid;
    EXCEPTION WHEN OTHERS THEN
        v_actor_id := NULL;
    END;

    IF (TG_OP = 'UPDATE') THEN
        v_old_data := to_jsonb(OLD);
        v_new_data := to_jsonb(NEW);
    ELSIF (TG_OP = 'DELETE') THEN
        v_old_data := to_jsonb(OLD);
    ELSIF (TG_OP = 'INSERT') THEN
        v_new_data := to_jsonb(NEW);
    END IF;

    INSERT INTO public.audit_logs (
        actor_id,
        action,
        target_table,
        target_id,
        metadata
    ) VALUES (
        v_actor_id,
        TG_OP,
        TG_TABLE_NAME,
        COALESCE(NEW.id, OLD.id),
        jsonb_build_object(
            'old', v_old_data,
            'new', v_new_data
        )
    );

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Apply to Critical Tables
DO $$ 
DECLARE
    t TEXT;
BEGIN
    FOR t IN SELECT table_name 
             FROM information_schema.tables 
             WHERE table_schema = 'public' 
             AND table_name IN ('bookings', 'wallets', 'prescriptions', 'referrals', 'payout_requests', 'payout_accounts')
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_audit_%I ON public.%I', t, t);
        EXECUTE format('CREATE TRIGGER trg_audit_%I AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.log_audit_event()', t, t);
    END LOOP;
END $$;

-- 3. Fix Storage Buckets (User's missing requirement)
-- Ensure 'medical-reports', 'doctor-profiles', 'hospital-assets' buckets exist
-- Note: This is usually done via Supabase CLI/UI as it is restricted, 
-- but we can use RPC if available or just guide.

-- 4. RLS for Audit Logs (Admin only)
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins view all logs" ON public.audit_logs;
CREATE POLICY "Admins view all logs" ON public.audit_logs 
FOR SELECT USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin'
);
