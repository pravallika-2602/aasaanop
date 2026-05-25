-- ===================================================
-- AASAANOP Wave 5: Performance & Concurrency Tuning
-- ===================================================

-- 1. CLUSTER INDEXES FOR PERFORMANCE
-- These are critical for dashboard loads and marketplace searches

-- Bookings Search/Filters
CREATE INDEX IF NOT EXISTS idx_bookings_hospital_id ON public.bookings(hospital_id);
CREATE INDEX IF NOT EXISTS idx_bookings_doctor_id ON public.bookings(doctor_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status_created ON public.bookings(status, created_at DESC);

-- Slot Availability Lookups
CREATE INDEX IF NOT EXISTS idx_slots_lookup_active ON public.slots(entity_id, date, time) 
WHERE is_booked = false AND (is_locked = false OR lock_expires_at < now());

-- Wallet & Revenue Ledger
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_entity_created ON public.wallet_transactions(entity_id, entity_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_revenue_logs_entity_created ON public.revenue_logs(entity_id, created_at DESC);

-- Subscriptions Activity Check
CREATE INDEX IF NOT EXISTS idx_hospital_subs_active ON public.hospital_subscriptions(hospital_id, expires_at DESC);

-- 2. CONCURRENCY SAFETY: ATOMIC SLOT LOCKING
-- This RPC ensures that only ONE user can lock a slot at the exact same millisecond.
-- It uses SELECT FOR UPDATE with SKIP LOCKED for high-throughput isolation.

CREATE OR REPLACE FUNCTION public.lock_slot_atomically(
    p_slot_id UUID,
    p_patient_id UUID,
    p_expires_in_minutes INTEGER DEFAULT 5
)
RETURNS JSONB AS $$
DECLARE
    v_slot_record RECORD;
BEGIN
    -- ATOMIC OPERATION START: LOCK THE ROW
    -- FOR UPDATE ensures no other transaction can touch this row until we commit/rollback
    SELECT * INTO v_slot_record
    FROM public.slots
    WHERE id = p_slot_id
    FOR UPDATE NOWAIT; -- Fail immediately if already locked by another transaction

    -- 1. Check if it's already booked
    IF v_slot_record.is_booked THEN
        RETURN jsonb_build_object('success', false, 'error', 'Slot already booked');
    END IF;

    -- 2. Check if it's locked by someone else and NOT yet expired
    IF v_slot_record.is_locked AND v_slot_record.lock_expires_at > now() THEN
        RETURN jsonb_build_object('success', false, 'error', 'Slot currently held by another user');
    END IF;

    -- 3. Perform the lock
    UPDATE public.slots
    SET 
        is_locked = true,
        locked_by_patient_id = p_patient_id,
        lock_expires_at = now() + (p_expires_in_minutes || ' minutes')::interval
    WHERE id = p_slot_id;

    RETURN jsonb_build_object(
        'success', true, 
        'expires_at', now() + (p_expires_in_minutes || ' minutes')::interval
    );

EXCEPTION
    WHEN OTHERS THEN
        RETURN jsonb_build_object('success', false, 'error', 'Slot locking contention: please try again');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. PREVENT SLOT OVERLAP AT SCHEMA LEVEL
-- Ensure that for a single doctor/entity, only one slot can exist at a single point in time.
-- This prevents the "duplicate slot creation" bug.
ALTER TABLE public.slots 
ADD CONSTRAINT unique_entity_slot_time UNIQUE (entity_id, date, time);

-- 4. VACUUM & MAINTENANCE HINT
-- These large ledger tables benefit from regular vacuuming for index efficiency.
COMMENT ON TABLE public.wallet_transactions IS 'Optimized for high-concurrency ledgering with entity-filtered indexes.';
COMMENT ON TABLE public.revenue_logs IS 'Audit-ready financial logs, indexed for monthly payout aggregation.';
