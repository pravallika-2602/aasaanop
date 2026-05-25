-- ===================================================
-- AASAANOP - Revenue Reporting & Walk-in Receipts
-- ===================================================

-- 1. Ensure clinics table has phone column
ALTER TABLE public.clinics ADD COLUMN IF NOT EXISTS phone TEXT;

-- 2. Revenue Report RPC
CREATE OR REPLACE FUNCTION get_clinic_revenue_report(
  p_clinic_id UUID,
  p_date_from DATE,
  p_date_to DATE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result JSONB;
BEGIN
  SELECT jsonb_build_object(

    -- SUMMARY TOTALS
    'total_patients',
    (
      SELECT COUNT(*) FROM clinic_queues
      WHERE clinic_id = p_clinic_id
        AND DATE(created_at AT TIME ZONE 'Asia/Kolkata') 
            BETWEEN p_date_from AND p_date_to
    ) + (
      SELECT COUNT(*) FROM bookings
      WHERE clinic_id = p_clinic_id
        AND DATE(appointment_time AT TIME ZONE 'Asia/Kolkata') 
            BETWEEN p_date_from AND p_date_to
    ),

    'total_walkin_revenue',
    (
      SELECT COALESCE(SUM(consultation_fee), 0)
      FROM clinic_queues
      WHERE clinic_id = p_clinic_id
        AND consultation_fee IS NOT NULL
        AND DATE(created_at AT TIME ZONE 'Asia/Kolkata') 
            BETWEEN p_date_from AND p_date_to
    ),

    'total_marketplace_revenue',
    (
      SELECT COALESCE(SUM(consultation_fee), 0)
      FROM bookings
      WHERE clinic_id = p_clinic_id
        AND status = 'completed'
        AND DATE(appointment_time AT TIME ZONE 'Asia/Kolkata') 
            BETWEEN p_date_from AND p_date_to
    ),

    'total_cancellations',
    (
      SELECT COUNT(*) FROM bookings
      WHERE clinic_id = p_clinic_id
        AND status = 'cancelled'
        AND DATE(appointment_time AT TIME ZONE 'Asia/Kolkata') 
            BETWEEN p_date_from AND p_date_to
    ),

    'total_no_shows',
    (
      SELECT COUNT(*) FROM clinic_queues
      WHERE clinic_id = p_clinic_id
        AND status = 'no_show'
        AND DATE(created_at AT TIME ZONE 'Asia/Kolkata') 
            BETWEEN p_date_from AND p_date_to
    ) + (
      SELECT COUNT(*) FROM bookings
      WHERE clinic_id = p_clinic_id
        AND status = 'no_show'
        AND DATE(appointment_time AT TIME ZONE 'Asia/Kolkata') 
            BETWEEN p_date_from AND p_date_to
    ),

    -- DAILY BREAKDOWN (for chart and table)
    'daily_breakdown',
    (
      SELECT jsonb_agg(
        jsonb_build_object(
          'date', day::TEXT,
          'walkin_patients', COALESCE(wq.patients, 0),
          'walkin_revenue', COALESCE(wq.revenue, 0),
          'marketplace_patients', COALESCE(mb.patients, 0),
          'marketplace_revenue', COALESCE(mb.revenue, 0),
          'cancellations', COALESCE(mb.cancellations, 0),
          'no_shows', COALESCE(wq.no_shows, 0) + 
                      COALESCE(mb.no_shows, 0)
        )
        ORDER BY day
      )
      FROM generate_series(
        p_date_from::TIMESTAMPTZ AT TIME ZONE 'Asia/Kolkata',
        p_date_to::TIMESTAMPTZ AT TIME ZONE 'Asia/Kolkata',
        INTERVAL '1 day'
      ) AS day
      LEFT JOIN (
        SELECT 
          DATE(created_at AT TIME ZONE 'Asia/Kolkata') as d,
          COUNT(*) as patients,
          COALESCE(SUM(consultation_fee), 0) as revenue,
          COUNT(*) FILTER (WHERE status = 'no_show') as no_shows
        FROM clinic_queues
        WHERE clinic_id = p_clinic_id
          AND DATE(created_at AT TIME ZONE 'Asia/Kolkata')
              BETWEEN p_date_from AND p_date_to
        GROUP BY 1
      ) wq ON wq.d = day::DATE
      LEFT JOIN (
        SELECT
          DATE(appointment_time AT TIME ZONE 'Asia/Kolkata') as d,
          COUNT(*) as patients,
          COALESCE(SUM(consultation_fee) 
            FILTER (WHERE status = 'completed'), 0) as revenue,
          COUNT(*) FILTER (WHERE status = 'cancelled') 
            as cancellations,
          COUNT(*) FILTER (WHERE status = 'no_show') as no_shows
        FROM bookings
        WHERE clinic_id = p_clinic_id
          AND DATE(appointment_time AT TIME ZONE 'Asia/Kolkata')
              BETWEEN p_date_from AND p_date_to
        GROUP BY 1
      ) mb ON mb.d = day::DATE
    ),

    -- PER-DOCTOR BREAKDOWN
    'doctor_breakdown',
    (
      SELECT jsonb_agg(
        jsonb_build_object(
          'doctor_id', d.id,
          'doctor_name', d.name,
          'walkin_patients', COALESCE(wq.patients, 0),
          'walkin_revenue', COALESCE(wq.revenue, 0),
          'marketplace_patients', COALESCE(mb.patients, 0),
          'marketplace_revenue', COALESCE(mb.revenue, 0)
        )
      )
      FROM doctors d
      LEFT JOIN (
        SELECT doctor_id,
          COUNT(*) as patients,
          COALESCE(SUM(consultation_fee), 0) as revenue
        FROM clinic_queues
        WHERE clinic_id = p_clinic_id
          AND DATE(created_at AT TIME ZONE 'Asia/Kolkata')
              BETWEEN p_date_from AND p_date_to
        GROUP BY doctor_id
      ) wq ON wq.doctor_id = d.id
      LEFT JOIN (
        SELECT doctor_id,
          COUNT(*) as patients,
          COALESCE(SUM(consultation_fee)
            FILTER (WHERE status = 'completed'), 0) as revenue
        FROM bookings
        WHERE clinic_id = p_clinic_id
          AND DATE(appointment_time AT TIME ZONE 'Asia/Kolkata')
              BETWEEN p_date_from AND p_date_to
        GROUP BY doctor_id
      ) mb ON mb.doctor_id = d.id
      WHERE (wq.patients > 0 OR mb.patients > 0)
    ),

    -- WALKIN TRANSACTION LIST (for the transaction table)
    'walkin_transactions',
    (
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', cq.id,
          'patient_name', cq.name,
          'doctor_name', d.name,
          'date', DATE(cq.created_at AT TIME ZONE 'Asia/Kolkata'),
          'fee', cq.consultation_fee,
          'payment_mode', cq.payment_mode,
          'token', 'W-' || LPAD(cq.token_number::TEXT, 3, '0'),
          'status', cq.status
        )
        ORDER BY cq.created_at DESC
      )
      FROM clinic_queues cq
      LEFT JOIN doctors d ON d.id = cq.doctor_id
      WHERE cq.clinic_id = p_clinic_id
        AND cq.consultation_fee IS NOT NULL
        AND DATE(cq.created_at AT TIME ZONE 'Asia/Kolkata')
            BETWEEN p_date_from AND p_date_to
    ),

    -- MARKETPLACE TRANSACTION LIST
    'marketplace_transactions',
    (
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', b.id,
          'patient_name', b.patient_name,
          'doctor_name', d.name,
          'date', DATE(b.appointment_time AT TIME ZONE 'Asia/Kolkata'),
          'fee', b.consultation_fee,
          'gateway_deduction', ROUND(b.consultation_fee * 0.02, 2),
          'net_payout', ROUND(b.consultation_fee * 0.98, 2),
          'status', b.status
        )
        ORDER BY b.appointment_time DESC
      )
      FROM bookings b
      LEFT JOIN doctors d ON d.id = b.doctor_id
      WHERE b.clinic_id = p_clinic_id
        AND DATE(b.appointment_time AT TIME ZONE 'Asia/Kolkata')
            BETWEEN p_date_from AND p_date_to
    )

  ) INTO v_result;

  RETURN v_result;
END;
$$;
