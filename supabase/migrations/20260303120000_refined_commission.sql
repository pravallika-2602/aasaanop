-- Refined Payout & Commission Logic
-- Implements the Flat Commission Model and atomic refund reversal

CREATE OR REPLACE FUNCTION public.log_booking_commission()
RETURNS TRIGGER AS $$
DECLARE
    v_flat_fee DECIMAL(10, 2);
    v_net_amt DECIMAL(10, 2);
    v_entity_id UUID;
    v_entity_type TEXT;
BEGIN
    -- 1. HANDLING NEW COLLECTIONS (CONVERSION TO PAID)
    IF (TG_OP = 'UPDATE' AND NEW.status = 'confirmed' AND OLD.status IN ('pending', 'payment_failed')) THEN
        
        -- Determine Entity & Fee Type
        IF NEW.doctor_id IS NOT NULL THEN
            v_entity_id := NEW.hospital_id;
            v_entity_type := 'hospital';
            SELECT (setting_value->>0)::DECIMAL INTO v_flat_fee FROM public.platform_settings WHERE setting_key = 'flat_fee_op';
        ELSIF NEW.type = 'scan' THEN
            v_entity_id := NEW.hospital_id; -- hospitals/diagnostics use same field
            v_entity_type := 'hospital';
            SELECT (setting_value->>0)::DECIMAL INTO v_flat_fee FROM public.platform_settings WHERE setting_key = 'flat_fee_scan';
        ELSIF NEW.type = 'lab' THEN
            v_entity_id := NEW.hospital_id;
            v_entity_type := 'hospital';
            SELECT (setting_value->>0)::DECIMAL INTO v_flat_fee FROM public.platform_settings WHERE setting_key = 'flat_fee_lab';
        ELSE
            v_flat_fee := 50; -- Safe default
        END IF;

        IF v_flat_fee IS NULL THEN v_flat_fee := 50; END IF;
        
        v_net_amt := NEW.amount - v_flat_fee;

        INSERT INTO public.revenue_logs (
            booking_id,
            entity_id,
            entity_type,
            gross_amount,
            commission_amount,
            net_amount,
            commission_rate,
            status
        ) VALUES (
            NEW.id,
            v_entity_id,
            v_entity_type,
            NEW.amount,
            v_flat_fee,
            v_net_amt,
            0, -- Rate is 0 since it's a flat fee model
            'collected'
        ) ON CONFLICT (booking_id) DO UPDATE SET 
            status = 'collected',
            net_amount = EXCLUDED.net_amount,
            commission_amount = EXCLUDED.commission_amount;

    -- 2. HANDLING CANCELLATIONS/REFUNDS
    ELSIF (TG_OP = 'UPDATE' AND NEW.status IN ('refunded', 'cancelled') AND OLD.status = 'confirmed') THEN
        UPDATE public.revenue_logs 
        SET status = 'refunded' 
        WHERE booking_id = NEW.id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
