CREATE OR REPLACE FUNCTION public.sync_clinic_patients(p_clinic_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  -- Insert from clinic_queues (walk-ins)
  INSERT INTO public.patients (
    clinic_id,
    phone,
    name,
    gender,
    age,
    source,
    created_at
  )
  SELECT DISTINCT ON (patient_phone)
    p_clinic_id,
    patient_phone,
    patient_name,
    gender,
    age,
    'walk-in',
    MIN(created_at)
  FROM public.clinic_queues
  WHERE clinic_id = p_clinic_id
  ON CONFLICT (clinic_id, phone) DO UPDATE SET
    total_visits = (SELECT COUNT(*) FROM public.clinic_queues WHERE clinic_id = p_clinic_id AND patient_phone = EXCLUDED.phone),
    last_visit_date = (SELECT MAX(created_at) FROM public.clinic_queues WHERE clinic_id = p_clinic_id AND patient_phone = EXCLUDED.phone);

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;
