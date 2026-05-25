-- ===================================================
-- Fix: Grant EXECUTE on all clinic RPCs to authenticated role.
-- Root cause: Earlier clinic migrations created functions without GRANT statements,
-- so PostgREST (using the 'authenticated' role) could not see them → 400 errors.
-- Also: Fix get_clinic_revenue_report (was using bookings.clinic_id which doesn't exist),
--       add medical_reports FK constraints for PostgREST join syntax,
--       update clinic_queues status check to include 'arrived' and 'in_consultation'.
-- ===================================================

-- -------------------------------------------------------
-- 1. Broad grant — covers all existing and ensures access
-- -------------------------------------------------------
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon;

-- -------------------------------------------------------
-- 2. Fix get_clinic_revenue_report
--    The original used bookings.clinic_id (wrong column).
--    Correct column is hospital_id. Also add SET search_path.
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_clinic_revenue_report(
  p_clinic_id UUID,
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

    'total_patients',
    (
      SELECT COUNT(*) FROM public.clinic_queues
      WHERE clinic_id = p_clinic_id
        AND DATE(created_at AT TIME ZONE 'Asia/Kolkata') BETWEEN p_date_from AND p_date_to
    ) + (
      SELECT COUNT(*) FROM public.bookings
      WHERE hospital_id = p_clinic_id
        AND DATE(appointment_time AT TIME ZONE 'Asia/Kolkata') BETWEEN p_date_from AND p_date_to
    ),

    'total_walkin_revenue',
    COALESCE(
      (SELECT SUM(COALESCE(consultation_fee, 0))
       FROM public.clinic_queues
       WHERE clinic_id = p_clinic_id
         AND status = 'completed'
         AND DATE(created_at AT TIME ZONE 'Asia/Kolkata') BETWEEN p_date_from AND p_date_to),
      0
    ),

    'total_marketplace_revenue',
    COALESCE(
      (SELECT SUM(COALESCE(consultation_fee, amount, 0))
       FROM public.bookings
       WHERE hospital_id = p_clinic_id
         AND status = 'completed'
         AND DATE(appointment_time AT TIME ZONE 'Asia/Kolkata') BETWEEN p_date_from AND p_date_to),
      0
    ),

    'total_cancellations',
    (
      SELECT COUNT(*) FROM public.bookings
      WHERE hospital_id = p_clinic_id
        AND status = 'cancelled'
        AND DATE(appointment_time AT TIME ZONE 'Asia/Kolkata') BETWEEN p_date_from AND p_date_to
    ),

    'total_no_shows',
    (
      SELECT COUNT(*) FROM public.clinic_queues
      WHERE clinic_id = p_clinic_id
        AND status = 'no_show'
        AND DATE(created_at AT TIME ZONE 'Asia/Kolkata') BETWEEN p_date_from AND p_date_to
    ) + (
      SELECT COUNT(*) FROM public.bookings
      WHERE hospital_id = p_clinic_id
        AND status = 'no_show'
        AND DATE(appointment_time AT TIME ZONE 'Asia/Kolkata') BETWEEN p_date_from AND p_date_to
    ),

    'daily_breakdown',
    (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'date',                  day::DATE::TEXT,
          'walkin_patients',       COALESCE(wq.patients, 0),
          'walkin_revenue',        COALESCE(wq.revenue, 0),
          'marketplace_patients',  COALESCE(mb.patients, 0),
          'marketplace_revenue',   COALESCE(mb.revenue, 0),
          'cancellations',         COALESCE(mb.cancellations, 0),
          'no_shows',              COALESCE(wq.no_shows, 0) + COALESCE(mb.no_shows, 0)
        )
        ORDER BY day
      ), '[]'::jsonb)
      FROM generate_series(
        p_date_from::TIMESTAMPTZ AT TIME ZONE 'Asia/Kolkata',
        p_date_to::TIMESTAMPTZ AT TIME ZONE 'Asia/Kolkata',
        INTERVAL '1 day'
      ) AS day
      LEFT JOIN (
        SELECT
          DATE(created_at AT TIME ZONE 'Asia/Kolkata') AS d,
          COUNT(*) AS patients,
          COALESCE(SUM(COALESCE(consultation_fee, 0)) FILTER (WHERE status = 'completed'), 0) AS revenue,
          COUNT(*) FILTER (WHERE status = 'no_show') AS no_shows
        FROM public.clinic_queues
        WHERE clinic_id = p_clinic_id
          AND DATE(created_at AT TIME ZONE 'Asia/Kolkata') BETWEEN p_date_from AND p_date_to
        GROUP BY 1
      ) wq ON wq.d = day::DATE
      LEFT JOIN (
        SELECT
          DATE(appointment_time AT TIME ZONE 'Asia/Kolkata') AS d,
          COUNT(*) AS patients,
          COALESCE(SUM(COALESCE(consultation_fee, amount, 0)) FILTER (WHERE status = 'completed'), 0) AS revenue,
          COUNT(*) FILTER (WHERE status = 'cancelled') AS cancellations,
          COUNT(*) FILTER (WHERE status = 'no_show') AS no_shows
        FROM public.bookings
        WHERE hospital_id = p_clinic_id
          AND DATE(appointment_time AT TIME ZONE 'Asia/Kolkata') BETWEEN p_date_from AND p_date_to
        GROUP BY 1
      ) mb ON mb.d = day::DATE
    ),

    'doctor_breakdown',
    (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'doctor_id',            br.doctor_id::TEXT,
          'doctor_name',          br.doctor_name,
          'walkin_patients',      br.walkin_cnt,
          'walkin_revenue',       br.walkin_rev,
          'marketplace_patients', br.marketplace_cnt,
          'marketplace_revenue',  br.marketplace_rev
        )
      ), '[]'::jsonb)
      FROM (
        SELECT
          COALESCE(wq.doctor_id, mb.doctor_id) AS doctor_id,
          COALESCE(d.name, 'Unknown') AS doctor_name,
          COALESCE(wq.cnt, 0) AS walkin_cnt,
          COALESCE(wq.rev, 0) AS walkin_rev,
          COALESCE(mb.cnt, 0) AS marketplace_cnt,
          COALESCE(mb.rev, 0) AS marketplace_rev
        FROM (
          SELECT doctor_id,
                 COUNT(*) AS cnt,
                 COALESCE(SUM(COALESCE(consultation_fee, 0)), 0) AS rev
          FROM public.clinic_queues
          WHERE clinic_id = p_clinic_id AND status = 'completed'
            AND DATE(created_at AT TIME ZONE 'Asia/Kolkata') BETWEEN p_date_from AND p_date_to
          GROUP BY doctor_id
        ) wq
        FULL OUTER JOIN (
          SELECT doctor_id,
                 COUNT(*) AS cnt,
                 COALESCE(SUM(COALESCE(consultation_fee, amount, 0)), 0) AS rev
          FROM public.bookings
          WHERE hospital_id = p_clinic_id AND status = 'completed'
            AND DATE(appointment_time AT TIME ZONE 'Asia/Kolkata') BETWEEN p_date_from AND p_date_to
          GROUP BY doctor_id
        ) mb ON wq.doctor_id = mb.doctor_id
        LEFT JOIN public.doctors d ON COALESCE(wq.doctor_id, mb.doctor_id) = d.id
      ) br
    ),

    'walkin_transactions',
    (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id',           q.id,
          'patient_name', q.patient_name,
          'doctor_name',  COALESCE(d.name, ''),
          'date',         DATE(q.created_at AT TIME ZONE 'Asia/Kolkata')::TEXT,
          'fee',          COALESCE(q.consultation_fee, 0),
          'payment_mode', COALESCE(q.payment_mode, 'cash'),
          'token',        'W-' || LPAD(q.token_number::TEXT, 3, '0'),
          'status',       q.status
        )
        ORDER BY q.created_at DESC
      ), '[]'::jsonb)
      FROM public.clinic_queues q
      LEFT JOIN public.doctors d ON d.id = q.doctor_id
      WHERE q.clinic_id = p_clinic_id
        AND DATE(q.created_at AT TIME ZONE 'Asia/Kolkata') BETWEEN p_date_from AND p_date_to
    ),

    'marketplace_transactions',
    (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id',                b.id,
          'patient_name',      COALESCE(p.name, 'Patient'),
          'doctor_name',       COALESCE(d.name, ''),
          'date',              DATE(b.appointment_time AT TIME ZONE 'Asia/Kolkata')::TEXT,
          'fee',               COALESCE(b.consultation_fee, b.amount, 0),
          'gateway_deduction', ROUND(COALESCE(b.consultation_fee, b.amount, 0) * 0.02, 2),
          'net_payout',        ROUND(COALESCE(b.consultation_fee, b.amount, 0) * 0.98, 2),
          'status',            b.status
        )
        ORDER BY b.appointment_time DESC
      ), '[]'::jsonb)
      FROM public.bookings b
      LEFT JOIN public.patients p ON p.id = b.patient_id
      LEFT JOIN public.doctors d ON d.id = b.doctor_id
      WHERE b.hospital_id = p_clinic_id
        AND DATE(b.appointment_time AT TIME ZONE 'Asia/Kolkata') BETWEEN p_date_from AND p_date_to
    )

  ) INTO v_result;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_clinic_revenue_report(UUID, DATE, DATE) TO authenticated;

-- -------------------------------------------------------
-- 3. Re-grant after re-create (CREATE OR REPLACE resets grants)
-- -------------------------------------------------------
GRANT EXECUTE ON FUNCTION public.get_clinic_dashboard_stats(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_todays_appointments(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sync_clinic_patients(UUID) TO authenticated;

-- -------------------------------------------------------
-- 4. Add missing FK constraints on medical_reports
--    Required for PostgREST join syntax: patients(name,phone) and doctors(name)
-- -------------------------------------------------------
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'medical_reports'
      AND constraint_name = 'medical_reports_patient_id_fkey'
  ) THEN
    ALTER TABLE public.medical_reports
    ADD CONSTRAINT medical_reports_patient_id_fkey
    FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE SET NULL;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'medical_reports'
      AND constraint_name = 'medical_reports_doctor_id_fkey'
  ) THEN
    ALTER TABLE public.medical_reports
    ADD CONSTRAINT medical_reports_doctor_id_fkey
    FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE SET NULL;
  END IF;
END $$;

-- -------------------------------------------------------
-- 5. Widen clinic_queues status constraint to include
--    'arrived' and 'in_consultation' used by the app
-- -------------------------------------------------------
ALTER TABLE public.clinic_queues DROP CONSTRAINT IF EXISTS clinic_queues_status_check;
ALTER TABLE public.clinic_queues ADD CONSTRAINT clinic_queues_status_check
  CHECK (status IN (
    'waiting', 'called', 'arrived', 'in_consultation',
    'completed', 'cancelled', 'no_show'
  ));
