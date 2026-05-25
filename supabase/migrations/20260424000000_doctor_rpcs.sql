-- ===================================================
-- AASAANOP - Missing Doctor RPC Functions
-- ===================================================

-- 1. get_doctor_todays_schedule
--    Returns today's combined walk-in + marketplace appointments for a doctor.
CREATE OR REPLACE FUNCTION public.get_doctor_todays_schedule(
  p_doctor_id UUID,
  p_clinic_id UUID DEFAULT NULL
)
RETURNS TABLE (
  id            UUID,
  source        TEXT,
  token         TEXT,
  token_number  INTEGER,
  patient_name  TEXT,
  patient_phone TEXT,
  appointment_time TIMESTAMPTZ,
  status        TEXT,
  fee           NUMERIC,
  payment_mode  TEXT,
  wait_minutes  INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  -- Walk-ins
  SELECT
    q.id,
    'walkin'::TEXT,
    'W-' || LPAD(q.token_number::TEXT, 3, '0'),
    q.token_number,
    q.patient_name,
    q.patient_phone,
    q.created_at,
    q.status,
    COALESCE(q.consultation_fee, 0),
    COALESCE(q.payment_mode, 'cash'),
    GREATEST(0, EXTRACT(EPOCH FROM (now() - q.created_at)) / 60)::INTEGER
  FROM public.clinic_queues q
  WHERE q.doctor_id = p_doctor_id
    AND (p_clinic_id IS NULL OR q.clinic_id = p_clinic_id)
    AND (q.created_at AT TIME ZONE 'Asia/Kolkata')::DATE = (CURRENT_DATE AT TIME ZONE 'Asia/Kolkata')::DATE

  UNION ALL

  -- Marketplace bookings (hospital_id is the facility identifier for bookings)
  SELECT
    b.id,
    'marketplace'::TEXT,
    'M-' || LPAD(
      ROW_NUMBER() OVER (PARTITION BY b.doctor_id ORDER BY b.appointment_time)::TEXT,
      3, '0'),
    ROW_NUMBER() OVER (PARTITION BY b.doctor_id ORDER BY b.appointment_time)::INTEGER,
    COALESCE(p.name, 'Patient'),
    COALESCE(p.phone, ''),
    b.appointment_time,
    b.status,
    COALESCE(b.consultation_fee, b.amount, 0),
    'online'::TEXT,
    GREATEST(0, EXTRACT(EPOCH FROM (now() - b.appointment_time)) / 60)::INTEGER
  FROM public.bookings b
  LEFT JOIN public.patients p ON b.patient_id = p.id
  WHERE b.doctor_id = p_doctor_id
    AND (p_clinic_id IS NULL OR b.hospital_id = p_clinic_id)
    AND (b.appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE = (CURRENT_DATE AT TIME ZONE 'Asia/Kolkata')::DATE
    AND b.status NOT IN ('cancelled', 'payment_failed')

  ORDER BY appointment_time ASC, token_number ASC;
END;
$$;

-- 2. get_doctor_analytics
--    Returns aggregate consultation stats for a doctor over the last p_days days.
CREATE OR REPLACE FUNCTION public.get_doctor_analytics(
  p_doctor_id UUID,
  p_days      INTEGER DEFAULT 30
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_from DATE := (CURRENT_DATE AT TIME ZONE 'Asia/Kolkata')::DATE - (p_days - 1);
  v_today DATE := (CURRENT_DATE AT TIME ZONE 'Asia/Kolkata')::DATE;
  v_result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'total_seen',
    (
      SELECT COUNT(*) FROM public.clinic_queues
      WHERE doctor_id = p_doctor_id
        AND status = 'completed'
        AND (created_at AT TIME ZONE 'Asia/Kolkata')::DATE >= v_from
    ) + (
      SELECT COUNT(*) FROM public.bookings
      WHERE doctor_id = p_doctor_id
        AND status = 'completed'
        AND (appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE >= v_from
    ),

    'pending_today',
    (
      SELECT COUNT(*) FROM public.clinic_queues
      WHERE doctor_id = p_doctor_id
        AND status IN ('waiting', 'arrived')
        AND (created_at AT TIME ZONE 'Asia/Kolkata')::DATE = v_today
    ) + (
      SELECT COUNT(*) FROM public.bookings
      WHERE doctor_id = p_doctor_id
        AND status IN ('confirmed', 'arrived')
        AND (appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE = v_today
    ),

    'no_show_count',
    (
      SELECT COUNT(*) FROM public.clinic_queues
      WHERE doctor_id = p_doctor_id
        AND status = 'no_show'
        AND (created_at AT TIME ZONE 'Asia/Kolkata')::DATE >= v_from
    ) + (
      SELECT COUNT(*) FROM public.bookings
      WHERE doctor_id = p_doctor_id
        AND status = 'no_show'
        AND (appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE >= v_from
    ),

    'cancellation_count',
    (
      SELECT COUNT(*) FROM public.bookings
      WHERE doctor_id = p_doctor_id
        AND status = 'cancelled'
        AND (appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE >= v_from
    ),

    'daily_counts',
    (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'date', day::TEXT,
          'walkin', COALESCE(wq.cnt, 0),
          'marketplace', COALESCE(mb.cnt, 0)
        )
        ORDER BY day
      ), '[]'::jsonb)
      FROM generate_series(
        v_from::TIMESTAMPTZ,
        v_today::TIMESTAMPTZ,
        INTERVAL '1 day'
      ) AS day
      LEFT JOIN (
        SELECT (created_at AT TIME ZONE 'Asia/Kolkata')::DATE AS d, COUNT(*) AS cnt
        FROM public.clinic_queues
        WHERE doctor_id = p_doctor_id
          AND (created_at AT TIME ZONE 'Asia/Kolkata')::DATE >= v_from
        GROUP BY 1
      ) wq ON wq.d = day::DATE
      LEFT JOIN (
        SELECT (appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE AS d, COUNT(*) AS cnt
        FROM public.bookings
        WHERE doctor_id = p_doctor_id
          AND (appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE >= v_from
        GROUP BY 1
      ) mb ON mb.d = day::DATE
    )
  ) INTO v_result;

  RETURN v_result;
END;
$$;

-- 3. get_doctor_patient_history_paginated
--    Returns deduplicated patient history for a doctor with search + pagination.
CREATE OR REPLACE FUNCTION public.get_doctor_patient_history_paginated(
  p_doctor_id UUID,
  p_search    TEXT    DEFAULT NULL,
  p_limit     INTEGER DEFAULT 20,
  p_offset    INTEGER DEFAULT 0
)
RETURNS TABLE (
  patient_name  TEXT,
  patient_phone TEXT,
  total_visits  BIGINT,
  last_visit    DATE,
  first_visit   DATE,
  sources       TEXT[]
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  WITH combined AS (
    SELECT
      q.patient_name,
      q.patient_phone,
      (q.created_at AT TIME ZONE 'Asia/Kolkata')::DATE AS visit_date,
      'walkin'::TEXT AS src
    FROM public.clinic_queues q
    WHERE q.doctor_id = p_doctor_id
      AND q.status = 'completed'

    UNION ALL

    SELECT
      COALESCE(p.name, 'Patient'),
      COALESCE(p.phone, ''),
      (b.appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE,
      'marketplace'::TEXT
    FROM public.bookings b
    LEFT JOIN public.patients p ON b.patient_id = p.id
    WHERE b.doctor_id = p_doctor_id
      AND b.status = 'completed'
  ),
  aggregated AS (
    SELECT
      patient_name,
      patient_phone,
      COUNT(*) AS total_visits,
      MAX(visit_date) AS last_visit,
      MIN(visit_date) AS first_visit,
      array_agg(DISTINCT src) AS sources
    FROM combined
    GROUP BY patient_name, patient_phone
  )
  SELECT *
  FROM aggregated
  WHERE (
    p_search IS NULL OR p_search = ''
    OR patient_name ILIKE '%' || p_search || '%'
    OR patient_phone ILIKE '%' || p_search || '%'
  )
  ORDER BY last_visit DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$;

-- 4. get_doctor_earnings
--    Returns earnings report for a doctor over a date range.
--    Note: bookings.payout_status does not exist; all marketplace earnings show as 'pending'.
CREATE OR REPLACE FUNCTION public.get_doctor_earnings(
  p_doctor_id UUID,
  p_date_from DATE,
  p_date_to   DATE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
BEGIN
  SELECT jsonb_build_object(

    -- Net earned = marketplace (98%) + walkin (100% collected at clinic)
    'total_earned',
    (
      SELECT COALESCE(SUM(COALESCE(b.consultation_fee, b.amount, 0) * 0.98), 0)
      FROM public.bookings b
      WHERE b.doctor_id = p_doctor_id
        AND b.status = 'completed'
        AND (b.appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE BETWEEN p_date_from AND p_date_to
    ),

    'total_gross',
    (
      SELECT COALESCE(SUM(COALESCE(b.consultation_fee, b.amount, 0)), 0)
      FROM public.bookings b
      WHERE b.doctor_id = p_doctor_id
        AND b.status = 'completed'
        AND (b.appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE BETWEEN p_date_from AND p_date_to
    ),

    -- All marketplace earnings treated as pending until payout processed externally
    'pending_payout',
    (
      SELECT COALESCE(SUM(COALESCE(b.consultation_fee, b.amount, 0) * 0.98), 0)
      FROM public.bookings b
      WHERE b.doctor_id = p_doctor_id
        AND b.status = 'completed'
        AND (b.appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE BETWEEN p_date_from AND p_date_to
    ),

    'total_consultations',
    (
      SELECT COUNT(*) FROM public.bookings b
      WHERE b.doctor_id = p_doctor_id
        AND b.status = 'completed'
        AND (b.appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE BETWEEN p_date_from AND p_date_to
    ) + (
      SELECT COUNT(*) FROM public.clinic_queues q
      WHERE q.doctor_id = p_doctor_id
        AND q.status = 'completed'
        AND (q.created_at AT TIME ZONE 'Asia/Kolkata')::DATE BETWEEN p_date_from AND p_date_to
    ),

    'transactions',
    (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id',                 b.id,
          'patient_name',       COALESCE(p.name, 'Patient'),
          'date',               (b.appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE,
          'appointment_time',   b.appointment_time,
          'gross_fee',          COALESCE(b.consultation_fee, b.amount, 0),
          'gateway_deduction',  ROUND(COALESCE(b.consultation_fee, b.amount, 0) * 0.02, 2),
          'net_payout',         ROUND(COALESCE(b.consultation_fee, b.amount, 0) * 0.98, 2),
          'payout_status',      'pending',
          'status',             b.status
        )
        ORDER BY b.appointment_time DESC
      ), '[]'::jsonb)
      FROM public.bookings b
      LEFT JOIN public.patients p ON b.patient_id = p.id
      WHERE b.doctor_id = p_doctor_id
        AND b.status = 'completed'
        AND (b.appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE BETWEEN p_date_from AND p_date_to
    ),

    'daily_earnings',
    (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'date',          day::DATE::TEXT,
          'net_amount',    COALESCE(mb.net, 0),
          'consultations', COALESCE(mb.cnt, 0) + COALESCE(wq.cnt, 0)
        )
        ORDER BY day
      ), '[]'::jsonb)
      FROM generate_series(
        p_date_from::TIMESTAMPTZ,
        p_date_to::TIMESTAMPTZ,
        INTERVAL '1 day'
      ) AS day
      LEFT JOIN (
        SELECT
          (appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE AS d,
          COUNT(*) AS cnt,
          COALESCE(SUM(COALESCE(consultation_fee, amount, 0) * 0.98), 0) AS net
        FROM public.bookings
        WHERE doctor_id = p_doctor_id
          AND status = 'completed'
          AND (appointment_time AT TIME ZONE 'Asia/Kolkata')::DATE BETWEEN p_date_from AND p_date_to
        GROUP BY 1
      ) mb ON mb.d = day::DATE
      LEFT JOIN (
        SELECT
          (created_at AT TIME ZONE 'Asia/Kolkata')::DATE AS d,
          COUNT(*) AS cnt
        FROM public.clinic_queues
        WHERE doctor_id = p_doctor_id
          AND status = 'completed'
          AND (created_at AT TIME ZONE 'Asia/Kolkata')::DATE BETWEEN p_date_from AND p_date_to
        GROUP BY 1
      ) wq ON wq.d = day::DATE
    )

  ) INTO v_result;

  RETURN v_result;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_doctor_todays_schedule(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_doctor_analytics(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_doctor_patient_history_paginated(UUID, TEXT, INTEGER, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_doctor_earnings(UUID, DATE, DATE) TO authenticated;

-- Add no_show to bookings status constraint (used in dashboard stats RPCs)
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_status_check
  CHECK (status IN (
    'pending', 'confirmed', 'completed', 'cancelled',
    'payment_failed', 'disputed', 'refund_pending', 'arrived', 'no_show', 'in_consultation'
  ));
