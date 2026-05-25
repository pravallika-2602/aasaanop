-- FIXED RPC DIAGNOSTICS
-- This version fixes the syntax error and captures the exact SQL failure.

DROP TABLE IF EXISTS rpc_debug_results;
CREATE TEMP TABLE rpc_debug_results (rpc_name text, error_msg text);

DO $$
DECLARE
    v_clinic_id UUID := 'c1111111-1111-1111-1111-111111111111';
BEGIN
    -- Test Stats Function
    BEGIN
        PERFORM public.get_clinic_dashboard_stats(v_clinic_id);
        INSERT INTO rpc_debug_results VALUES ('get_clinic_dashboard_stats', 'SUCCESS');
    EXCEPTION WHEN OTHERS THEN
        INSERT INTO rpc_debug_results VALUES ('get_clinic_dashboard_stats', SQLERRM);
    END;

    -- Test Appointments Function
    BEGIN
        PERFORM * FROM public.get_todays_appointments(v_clinic_id);
        INSERT INTO rpc_debug_results VALUES ('get_todays_appointments', 'SUCCESS');
    EXCEPTION WHEN OTHERS THEN
        INSERT INTO rpc_debug_results VALUES ('get_todays_appointments', SQLERRM);
    END;
END $$;

SELECT * FROM rpc_debug_results;

-- Also check columns for 'slots' and 'doctor_slots' as appointment_time might be there
SELECT table_name, column_name, data_type 
FROM information_schema.columns 
WHERE table_name IN ('slots', 'doctor_slots') 
AND table_schema = 'public'
ORDER BY table_name, ordinal_position;
