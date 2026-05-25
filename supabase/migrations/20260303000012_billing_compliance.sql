-- ===================================================
-- AASAANOP Wave 3: Advanced Billing & Compliance
-- ===================================================

-- 1. Payout Settlement Table
CREATE TABLE IF NOT EXISTS public.payout_logs (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    entity_id UUID NOT NULL,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('hospital', 'clinic')),
    amount DECIMAL(12, 2) NOT NULL,
    period_month INTEGER NOT NULL, -- 1-12
    period_year INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'paid', 'failed')),
    payment_ref TEXT,
    processed_by UUID REFERENCES auth.users(id),
    processed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(entity_id, period_month, period_year)
);

-- RLS for Payouts
ALTER TABLE public.payout_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins full access payouts" ON public.payout_logs
    FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin');

CREATE POLICY "Entities view own payouts" ON public.payout_logs
    FOR SELECT USING (
        ((auth.jwt() -> 'user_metadata' ->> 'role') = 'clinic' AND (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = entity_id)
        OR
        ((auth.jwt() -> 'user_metadata' ->> 'role') = 'hospital' AND (auth.jwt() -> 'user_metadata' ->> 'hospital_id')::uuid = entity_id)
    );

-- 2. Atomic Refund Procedure
CREATE OR REPLACE FUNCTION public.process_booking_refund(
    p_booking_id UUID,
    p_admin_id UUID,
    p_reason TEXT DEFAULT 'Customer Request'
) RETURNS VOID AS $$
DECLARE
    v_booking public.bookings;
BEGIN
    -- 1. Get and Lock booking
    SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Booking not found';
    END IF;

    -- Only confirmed (paid) or disputed bookings can be refunded
    IF v_booking.status NOT IN ('confirmed', 'disputed', 'refund_pending') THEN
        RAISE EXCEPTION 'Booking status % is not eligible for refund', v_booking.status;
    END IF;

    -- 2. Update Booking Status
    UPDATE public.bookings 
    SET status = 'refunded', 
        updated_at = now() 
    WHERE id = p_booking_id;

    -- 3. Update Revenue Log Status (This reverses the platform revenue logically)
    UPDATE public.revenue_logs 
    SET status = 'refunded' 
    WHERE booking_id = p_booking_id;

    -- 4. Log to Audit
    INSERT INTO public.audit_logs (
        actor_id,
        action,
        target_type,
        target_id,
        new_value
    ) VALUES (
        p_admin_id,
        'BOOKING_REFUND_APPROVE',
        'booking',
        p_booking_id,
        jsonb_build_object('reason', p_reason, 'amount', v_booking.amount, 'ref', v_booking.payment_ref)
    );

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Bulk Settlement Generation Procedure
-- This function calculates sums of net_amount for a given month and creates payout entries
CREATE OR REPLACE FUNCTION public.generate_monthly_payouts(
    p_year INTEGER,
    p_month INTEGER
) RETURNS INTEGER AS $$
DECLARE
    v_count INTEGER := 0;
BEGIN
    INSERT INTO public.payout_logs (entity_id, entity_type, amount, period_month, period_year)
    SELECT 
        entity_id, 
        entity_type, 
        SUM(net_amount) as total_net, 
        p_month, 
        p_year
    FROM public.revenue_logs
    WHERE 
        EXTRACT(YEAR FROM created_at) = p_year AND 
        EXTRACT(MONTH FROM created_at) = p_month AND
        status = 'collected'
    GROUP BY entity_id, entity_type
    ON CONFLICT (entity_id, period_month, period_year) 
    DO UPDATE SET amount = EXCLUDED.amount
    RETURNING 1 INTO v_count;
    
    RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
