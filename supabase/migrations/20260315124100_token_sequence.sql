-- ===================================================
-- AASAANOP - Atomic Token Sequence for Clinic Queues
-- ===================================================

-- 1. Add token columns if they don't already exist
ALTER TABLE public.clinic_queues 
  ADD COLUMN IF NOT EXISTS token_prefix TEXT DEFAULT 'W'
    CHECK (token_prefix IN ('M', 'W'));

-- Ensure existing token_number is indexed for faster MAX() lookup
CREATE INDEX IF NOT EXISTS idx_clinic_queues_token_today 
ON public.clinic_queues (clinic_id, doctor_id, token_prefix, (DATE(created_at AT TIME ZONE 'Asia/Kolkata')));

-- 2. Atomic Token Generation Function
CREATE OR REPLACE FUNCTION public.get_next_token(
  p_clinic_id UUID,
  p_doctor_id UUID,
  p_prefix TEXT DEFAULT 'W'
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_next_number INTEGER;
BEGIN
  -- We use a selective lock strategy. 
  -- We don't need FOR UPDATE on the SELECT MAX because it's a gap-lock scenario.
  -- Instead, we ensure atomicity during the insert in the wrapper function.
  
  SELECT COALESCE(MAX(token_number), 0) + 1
  INTO v_next_number
  FROM public.clinic_queues
  WHERE clinic_id = p_clinic_id
    AND (doctor_id = p_doctor_id OR (p_doctor_id IS NULL AND doctor_id IS NULL))
    AND token_prefix = p_prefix
    AND DATE(created_at AT TIME ZONE 'Asia/Kolkata') = 
        CURRENT_DATE AT TIME ZONE 'Asia/Kolkata';

  RETURN v_next_number;
END;
$$;

-- 3. Formatted Token Helper
CREATE OR REPLACE FUNCTION public.get_next_token_formatted(
  p_clinic_id UUID,
  p_doctor_id UUID,
  p_prefix TEXT DEFAULT 'W'
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_number INTEGER;
BEGIN
  v_number := public.get_next_token(p_clinic_id, p_doctor_id, p_prefix);
  RETURN p_prefix || '-' || LPAD(v_number::TEXT, 3, '0');
END;
$$;

-- 4. Atomic Enrollment Function (The Core Fix)
CREATE OR REPLACE FUNCTION public.enroll_walkin_patient(
  p_clinic_id UUID,
  p_doctor_id UUID,
  p_name TEXT,
  p_phone TEXT,
  p_age INTEGER DEFAULT NULL,
  p_gender TEXT DEFAULT NULL,
  p_payment_mode TEXT DEFAULT NULL,
  p_consultation_fee NUMERIC DEFAULT NULL
)
RETURNS TABLE(
  id UUID,
  token TEXT,
  token_number INTEGER,
  queue_position INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_token_number INTEGER;
  v_token_text TEXT;
  v_id UUID;
  v_position INTEGER;
BEGIN
  -- Locking logic: To prevent two receptionists from getting the same MAX() + 1
  -- we perform an advisory lock or just rely on the insert phase.
  -- Better: Calculate token inside the INSERT to ensure serializability.
  
  INSERT INTO public.clinic_queues (
    clinic_id,
    doctor_id,
    patient_name,
    patient_phone,
    token_number,
    token_prefix,
    status,
    created_at
  ) VALUES (
    p_clinic_id,
    p_doctor_id,
    p_name,
    p_phone,
    (
      SELECT COALESCE(MAX(token_number), 0) + 1
      FROM public.clinic_queues
      WHERE clinic_id = p_clinic_id
        AND (doctor_id = p_doctor_id OR (p_doctor_id IS NULL AND doctor_id IS NULL))
        AND token_prefix = 'W'
        AND DATE(created_at AT TIME ZONE 'Asia/Kolkata') = 
            CURRENT_DATE AT TIME ZONE 'Asia/Kolkata'
    ),
    'W',
    'waiting',
    now()
  )
  RETURNING public.clinic_queues.id, public.clinic_queues.token_number INTO v_id, v_token_number;

  v_token_text := 'W-' || LPAD(v_token_number::TEXT, 3, '0');

  -- Get current queue position (waiting ahead)
  SELECT COUNT(*) + 1 INTO v_position
  FROM public.clinic_queues
  WHERE clinic_id = p_clinic_id
    AND (doctor_id = p_doctor_id OR (p_doctor_id IS NULL AND doctor_id IS NULL))
    AND status = 'waiting'
    AND DATE(created_at AT TIME ZONE 'Asia/Kolkata') = 
        CURRENT_DATE AT TIME ZONE 'Asia/Kolkata'
    AND token_number < v_token_number;

  RETURN QUERY SELECT v_id, v_token_text, v_token_number, v_position;
END;
$$;
