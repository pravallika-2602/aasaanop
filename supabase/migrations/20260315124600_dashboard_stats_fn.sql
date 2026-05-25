-- ===================================================
-- AASAANOP - Clinic Dashboard Data Engine
-- ===================================================

-- 1. Schema Extensions for Clinic Analytics
-- Add revenue and demographic columns to clinic_queues (if missing)
ALTER TABLE public.clinic_queues 
  ADD COLUMN IF NOT EXISTS age INTEGER,
  ADD COLUMN IF NOT EXISTS gender TEXT,
  ADD COLUMN IF NOT EXISTS payment_mode TEXT,
  ADD COLUMN IF NOT EXISTS consultation_fee NUMERIC DEFAULT 0.00;

-- Add consultation_fee to bookings for unified revenue tracking
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS consultation_fee NUMERIC DEFAULT 0.00;

-- Update existing bookings to set consultation_fee from amount (if applicable)
UPDATE public.bookings SET consultation_fee = amount WHERE consultation_fee = 0;

-- 2. Status Constraint Hardening
-- Add 'no_show' to bookings status
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_status_check 
  CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled', 'payment_failed', 'no_show'));

-- Add status check to clinic_queues (for consistency)
ALTER TABLE public.clinic_queues DROP CONSTRAINT IF EXISTS clinic_queues_status_check;
ALTER TABLE public.clinic_queues ADD CONSTRAINT clinic_queues_status_check 
  CHECK (status IN ('waiting', 'called', 'completed', 'cancelled', 'no_show'));

-- 3. The Core Dashboard Analytics Function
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

    -- TODAY'S COUNTS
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

    -- WALLET BALANCE (Unified wallets table)
    'wallet_balance',
    COALESCE(
      (SELECT balance FROM public.wallets 
       WHERE entity_id = p_clinic_id AND entity_type = 'clinic' 
       LIMIT 1), 
      0
    ),

    -- THIS WEEK'S REVENUE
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

    -- LAST 30 DAYS PATIENT COUNTS (for bar chart)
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
