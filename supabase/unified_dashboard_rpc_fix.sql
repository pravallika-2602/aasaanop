-- UNIFIED DASHBOARD RPC FIX
-- This script fixes the 400 errors by correcting the logic in the dashboard functions.
-- It joins with the 'slots' table to get the appointment time since it's not on 'bookings'.

-- 1. Fix get_clinic_dashboard_stats
CREATE OR REPLACE FUNCTION public.get_clinic_dashboard_stats(
  p_clinic_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today DATE := (CURRENT_DATE AT TIME ZONE 'Asia/Kolkata')::DATE;
  v_result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'today_total',
    (
      SELECT COUNT(*) FROM public.clinic_queues
      WHERE clinic_id = p_clinic_id
        AND (created_at AT TIME ZONE 'Asia/Kolkata')::DATE = v_today
    ) + (
      SELECT COUNT(b.*) FROM public.bookings b
      JOIN public.slots s ON b.slot_id = s.id
      WHERE b.hospital_id = p_clinic_id
        AND s.date = v_today
    ),

    'today_walkin',
    (
      SELECT COUNT(*) FROM public.clinic_queues
      WHERE clinic_id = p_clinic_id
        AND (created_at AT TIME ZONE 'Asia/Kolkata')::DATE = v_today
    ),

    'today_marketplace',
    (
      SELECT COUNT(b.*) FROM public.bookings b
      JOIN public.slots s ON b.slot_id = s.id
      WHERE b.hospital_id = p_clinic_id
        AND s.date = v_today
    ),

    'today_completed',
    (
      SELECT COUNT(*) FROM public.clinic_queues
      WHERE clinic_id = p_clinic_id
        AND status = 'completed'
        AND (created_at AT TIME ZONE 'Asia/Kolkata')::DATE = v_today
    ) + (
      SELECT COUNT(b.*) FROM public.bookings b
      JOIN public.slots s ON b.slot_id = s.id
      WHERE b.hospital_id = p_clinic_id
        AND b.status = 'completed'
        AND s.date = v_today
    ),

    'today_no_show',
    (
      SELECT COUNT(*) FROM public.clinic_queues
      WHERE clinic_id = p_clinic_id
        AND status = 'no_show'
        AND (created_at AT TIME ZONE 'Asia/Kolkata')::DATE = v_today
    ) + (
      SELECT COUNT(b.*) FROM public.bookings b
      JOIN public.slots s ON b.slot_id = s.id
      WHERE b.hospital_id = p_clinic_id
        AND b.status = 'no_show'
        AND s.date = v_today
    ),

    'today_waiting',
    (
      SELECT COUNT(*) FROM public.clinic_queues
      WHERE clinic_id = p_clinic_id
        AND status = 'waiting'
        AND (created_at AT TIME ZONE 'Asia/Kolkata')::DATE = v_today
    ),

    'wallet_balance',
    COALESCE(
      (SELECT balance FROM public.wallets 
       WHERE entity_id = p_clinic_id AND entity_type = 'clinic' 
       LIMIT 1), 
      0
    ),

    'week_revenue_walkin',
    (
      SELECT COALESCE(SUM(consultation_fee), 0)
      FROM public.clinic_queues
      WHERE clinic_id = p_clinic_id
        AND status = 'completed'
        AND created_at >= DATE_TRUNC('week', NOW() AT TIME ZONE 'Asia/Kolkata')
    ),

    'week_revenue_marketplace',
    (
      SELECT COALESCE(SUM(consultation_fee), 0)
      FROM public.bookings
      WHERE hospital_id = p_clinic_id
        AND status = 'completed'
        AND created_at >= DATE_TRUNC('week', NOW() AT TIME ZONE 'Asia/Kolkata') -- Use created_at or join slots
    ),

    'daily_counts',
    (
      SELECT jsonb_agg(
        jsonb_build_object(
          'date', day::TEXT,
          'walkin', COALESCE(wc.cnt, 0),
          'marketplace', COALESCE(mc.cnt, 0)
        )
        ORDER BY day
      )
      FROM generate_series(
        (v_today - INTERVAL '29 days')::DATE,
        v_today,
        INTERVAL '1 day'
      ) AS day
      LEFT JOIN (
        SELECT (created_at AT TIME ZONE 'Asia/Kolkata')::DATE as d,
               COUNT(*) as cnt
        FROM public.clinic_queues
        WHERE clinic_id = p_clinic_id
          AND created_at >= NOW() - INTERVAL '31 days'
        GROUP BY 1
      ) wc ON wc.d = day::DATE
      LEFT JOIN (
        SELECT s.date as d,
               COUNT(b.*) as cnt
        FROM public.bookings b
        JOIN public.slots s ON b.slot_id = s.id
        WHERE b.hospital_id = p_clinic_id
          AND s.date >= (CURRENT_DATE - INTERVAL '31 days')::DATE
        GROUP BY 1
      ) mc ON mc.d = day::DATE
    )
  ) INTO v_result;

  RETURN v_result;
END;
$$;

-- 2. Fix get_todays_appointments
CREATE OR REPLACE FUNCTION public.get_todays_appointments(p_clinic_id UUID)
RETURNS TABLE (
  id UUID,
  source TEXT,
  token TEXT,
  token_number INTEGER,
  patient_name TEXT,
  patient_phone TEXT,
  doctor_id UUID,
  doctor_name TEXT,
  appointment_time TIMESTAMPTZ,
  status TEXT,
  fee NUMERIC,
  payment_mode TEXT,
  wait_minutes INTEGER
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  -- 1. Walk-ins
  SELECT 
    q.id,
    'walkin'::TEXT as source,
    'W-' || LPAD(q.token_number::TEXT, 3, '0') as token,
    q.token_number,
    q.patient_name,
    q.patient_phone,
    q.doctor_id,
    d.name as doctor_name,
    q.created_at as appointment_time,
    q.status,
    q.consultation_fee as fee,
    q.payment_mode,
    GREATEST(0, EXTRACT(EPOCH FROM (now() - q.created_at))/60)::INTEGER as wait_minutes
  FROM public.clinic_queues q
  LEFT JOIN public.doctors d ON q.doctor_id = d.id
  WHERE q.clinic_id = p_clinic_id
    AND DATE(q.created_at AT TIME ZONE 'Asia/Kolkata') = CURRENT_DATE AT TIME ZONE 'Asia/Kolkata'

  UNION ALL

  -- 2. Marketplace bookings (Joining with slots for time)
  SELECT 
    b.id,
    'marketplace'::TEXT as source,
    'M-' || LPAD((ROW_NUMBER() OVER (PARTITION BY b.doctor_id ORDER BY s.date, s.time))::TEXT, 3, '0') as token,
    (ROW_NUMBER() OVER (PARTITION BY b.doctor_id ORDER BY s.date, s.time))::INTEGER as token_number,
    p.name as patient_name,
    p.phone as patient_phone,
    b.doctor_id,
    d.name as doctor_name,
    (s.date + s.time) AT TIME ZONE 'Asia/Kolkata' as appointment_time,
    b.status,
    b.amount as fee,
    'online'::TEXT as payment_mode,
    GREATEST(0, EXTRACT(EPOCH FROM (now() - (s.date + s.time) AT TIME ZONE 'Asia/Kolkata'))/60)::INTEGER as wait_minutes
  FROM public.bookings b
  JOIN public.slots s ON b.slot_id = s.id
  JOIN public.patients p ON b.patient_id = p.id
  LEFT JOIN public.doctors d ON b.doctor_id = d.id
  WHERE b.hospital_id = p_clinic_id
    AND s.date = CURRENT_DATE AT TIME ZONE 'Asia/Kolkata'
    AND b.status NOT IN ('cancelled', 'payment_failed')
  
  ORDER BY appointment_time ASC, token_number ASC;
END;
$$;
