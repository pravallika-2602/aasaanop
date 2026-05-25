-- Migration: Fix missing appointment_time column in bookings
-- This column is required by clinic dashboard telemetry RPCs

-- 1. Add appointment_time column if it doesn't exist
ALTER TABLE public.bookings 
ADD COLUMN IF NOT EXISTS appointment_time TIMESTAMP WITH TIME ZONE;

-- 2. Add consultation_fee if missing (used in revenue reports)
ALTER TABLE public.bookings
ADD COLUMN IF NOT EXISTS consultation_fee NUMERIC(10, 2) DEFAULT 0.00;

-- 3. Backfill appointment_time from slots table
UPDATE public.bookings b
SET 
  appointment_time = (s.date + s.time) AT TIME ZONE 'Asia/Kolkata',
  consultation_fee = COALESCE(b.consultation_fee, b.amount, 0)
FROM public.slots s
WHERE b.slot_id = s.id 
  AND (b.appointment_time IS NULL OR b.consultation_fee = 0);

-- 4. Re-declare get_todays_appointments with safer joins and column references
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
  -- 1. Walk-ins from clinic_queues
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
    AND DATE(q.created_at AT TIME ZONE 'Asia/Kolkata') = (CURRENT_DATE AT TIME ZONE 'Asia/Kolkata')::DATE

  UNION ALL

  -- 2. Marketplace bookings
  SELECT 
    b.id,
    'marketplace'::TEXT as source,
    'M-' || LPAD((ROW_NUMBER() OVER (PARTITION BY b.doctor_id ORDER BY b.appointment_time))::TEXT, 3, '0') as token,
    (ROW_NUMBER() OVER (PARTITION BY b.doctor_id ORDER BY b.appointment_time))::INTEGER as token_number,
    p.name as patient_name,
    p.phone as patient_phone,
    b.doctor_id,
    d.name as doctor_name,
    b.appointment_time,
    b.status,
    b.consultation_fee as fee,
    'online'::TEXT as payment_mode,
    GREATEST(0, EXTRACT(EPOCH FROM (now() - b.appointment_time))/60)::INTEGER as wait_minutes
  FROM public.bookings b
  JOIN public.patients p ON b.patient_id = p.id
  LEFT JOIN public.doctors d ON b.doctor_id = d.id
  WHERE b.hospital_id = p_clinic_id
    AND DATE(b.appointment_time AT TIME ZONE 'Asia/Kolkata') = (CURRENT_DATE AT TIME ZONE 'Asia/Kolkata')::DATE
    AND b.status NOT IN ('cancelled', 'payment_failed')
  
  ORDER BY appointment_time ASC, token_number ASC;
END;
$$;

-- 5. Re-declare get_clinic_dashboard_stats to use the new columns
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
      SELECT COUNT(*) FROM public.bookings
      WHERE hospital_id = p_clinic_id
        AND (appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE = v_today
    ),

    'today_walkin',
    (
      SELECT COUNT(*) FROM public.clinic_queues
      WHERE clinic_id = p_clinic_id
        AND (created_at AT TIME ZONE 'Asia/Kolkata')::DATE = v_today
    ),

    'today_marketplace',
    (
      SELECT COUNT(*) FROM public.bookings
      WHERE hospital_id = p_clinic_id
        AND (appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE = v_today
    ),

    'today_completed',
    (
      SELECT COUNT(*) FROM public.clinic_queues
      WHERE clinic_id = p_clinic_id
        AND status = 'completed'
        AND (created_at AT TIME ZONE 'Asia/Kolkata')::DATE = v_today
    ) + (
      SELECT COUNT(*) FROM public.bookings
      WHERE hospital_id = p_clinic_id
        AND status = 'completed'
        AND (appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE = v_today
    ),

    'today_no_show',
    (
      SELECT COUNT(*) FROM public.clinic_queues
      WHERE clinic_id = p_clinic_id
        AND status = 'no_show'
        AND (created_at AT TIME ZONE 'Asia/Kolkata')::DATE = v_today
    ) + (
      SELECT COUNT(*) FROM public.bookings
      WHERE hospital_id = p_clinic_id
        AND status = 'no_show'
        AND (appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE = v_today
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
        AND appointment_time >= DATE_TRUNC('week', NOW() AT TIME ZONE 'Asia/Kolkata')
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
        SELECT (appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE as d,
               COUNT(*) as cnt
        FROM public.bookings
        WHERE hospital_id = p_clinic_id
          AND appointment_time >= NOW() - INTERVAL '31 days'
        GROUP BY 1
      ) mc ON mc.d = day::DATE
    )
  ) INTO v_result;

  RETURN v_result;
END;
$$;
