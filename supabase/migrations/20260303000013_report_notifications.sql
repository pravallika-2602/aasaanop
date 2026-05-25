-- ===================================================
-- AASAANOP Wave 4: Reports Delivery Engine
-- ===================================================

-- Function to notify patient when a report or prescription is uploaded
CREATE OR REPLACE FUNCTION public.on_report_upload_notify()
RETURNS TRIGGER AS $$
DECLARE
    v_patient_phone TEXT;
    v_patient_name TEXT;
    v_entity_name TEXT;
    v_type TEXT;
    v_hospital_id UUID;
BEGIN
    -- 1. Get Patient Details
    SELECT phone, name INTO v_patient_phone, v_patient_name 
    FROM public.patients WHERE id = NEW.patient_id;

    -- 2. Determine Source Entity Name (Hospital/Clinic) and Type
    IF TG_TABLE_NAME = 'prescriptions' THEN
        v_type := 'Prescription';
        SELECT name INTO v_entity_name FROM public.doctors WHERE id = NEW.doctor_id;
        -- Use hospital_id if available to charge their wallet
        SELECT hospital_id INTO v_hospital_id FROM public.doctors WHERE id = NEW.doctor_id;
    ELSIF TG_TABLE_NAME = 'medical_reports' THEN
        v_type := 'Medical Report';
        IF NEW.hospital_id IS NOT NULL THEN
            SELECT name INTO v_entity_name FROM public.hospitals WHERE id = NEW.hospital_id;
            v_hospital_id := NEW.hospital_id;
        ELSE
            v_entity_name := 'Aasaanop Clinic';
        END IF;
    END IF;

    -- 3. Invoke Edge Function for Notification
    -- We use net.http_post to send a payload to our notify-report Edge Function
    -- This requires pg_net extension which is standard in Supabase
    PERFORM
      net.http_post(
        url := (SELECT value FROM (SELECT current_setting('app.settings.edge_function_url', true) AS value) AS subquery) || '/notify-report',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || (SELECT value FROM (SELECT current_setting('app.settings.service_role_key', true) AS value) AS subquery)
        ),
        body := jsonb_build_object(
          'type', v_type,
          'patient_phone', v_patient_phone,
          'patient_name', v_patient_name,
          'source_name', v_entity_name,
          'hospital_id', v_hospital_id,
          'file_path', NEW.file_path
        )
      );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Triggers
DROP TRIGGER IF EXISTS tr_notify_prescription_upload ON public.prescriptions;
CREATE TRIGGER tr_notify_prescription_upload
    AFTER INSERT ON public.prescriptions
    FOR EACH ROW EXECUTE FUNCTION public.on_report_upload_notify();

DROP TRIGGER IF EXISTS tr_notify_report_upload ON public.medical_reports;
CREATE TRIGGER tr_notify_report_upload
    AFTER INSERT ON public.medical_reports
    FOR EACH ROW EXECUTE FUNCTION public.on_report_upload_notify();
