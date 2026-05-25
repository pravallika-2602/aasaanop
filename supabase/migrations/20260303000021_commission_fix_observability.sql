-- ===================================================
-- AASAANOP Wave 5: Financial Reconcile & Commissions Fix
-- ===================================================

-- 1. Fix the commission logging trigger to handle diagnostic centers
CREATE OR REPLACE FUNCTION public.log_booking_commission()
RETURNS TRIGGER AS $$
DECLARE
    v_commission_rate DECIMAL(5, 2) := 15.00; -- Default 15% flat commission
    v_commission_amt DECIMAL(10, 2);
    v_net_amt DECIMAL(10, 2);
    v_entity_id UUID;
    v_entity_type TEXT;
BEGIN
    -- Only log when status changes to 'confirmed' (paid)
    IF (TG_OP = 'UPDATE' AND NEW.status = 'confirmed' AND OLD.status = 'pending') THEN
        
        -- Determine entity type correctly
        IF NEW.type = 'diagnostic' OR NEW.diagnostic_center_id IS NOT NULL THEN
            v_entity_id := NEW.diagnostic_center_id;
            v_entity_type := 'clinic'; -- Assuming we categorize diagnostics as clinic for revenue tracking logic or we add 'diagnostic'
        ELSIF NEW.type = 'hospital_op' OR NEW.type = 'hospital_ip' OR NEW.doctor_id IS NOT NULL THEN
            v_entity_id := NEW.hospital_id;
            v_entity_type := 'hospital';
        ELSE
            v_entity_id := NEW.hospital_id; -- Clinics
            v_entity_type := 'clinic';
        END IF;

        v_commission_amt := NEW.amount * (v_commission_rate / 100);
        v_net_amt := NEW.amount - v_commission_amt;

        INSERT INTO public.revenue_logs (
            booking_id,
            entity_id,
            entity_type,
            gross_amount,
            commission_amount,
            net_amount,
            commission_rate
        ) VALUES (
            NEW.id,
            v_entity_id,
            v_entity_type,
            NEW.amount,
            v_commission_amt,
            v_net_amt,
            v_commission_rate
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. SECURE LOGGING VIEW FOR OBSERVABILITY
CREATE OR REPLACE VIEW public.v_critical_ops_log AS
SELECT 
    id, 
    created_at, 
    action, 
    target_type, 
    target_id, 
    new_value->>'reason' as reason,
    new_value
FROM public.audit_logs
WHERE action IN ('BOOKING_CANCEL', 'BOOKING_REFUND_APPROVE', 'WALLET_ADJUST', 'SUBSCRIPTION_ENFORCEMENT_DISABLE')
ORDER BY created_at DESC;
