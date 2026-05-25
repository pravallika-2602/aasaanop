-- ===================================================
-- AASAANOP - Walk-in Payment Fields Hardening
-- ===================================================

-- 1. Ensure Columns Exist (Defensive)
ALTER TABLE public.clinic_queues 
  ADD COLUMN IF NOT EXISTS payment_mode TEXT,
  ADD COLUMN IF NOT EXISTS consultation_fee NUMERIC(10,2);

-- 2. Add Payment Mode Constraint
ALTER TABLE public.clinic_queues 
  DROP CONSTRAINT IF EXISTS clinic_queues_payment_mode_check;

ALTER TABLE public.clinic_queues 
  ADD CONSTRAINT clinic_queues_payment_mode_check 
  CHECK (payment_mode IN ('cash', 'upi'));

-- 3. Add 'arrived' status to bookings if not present
-- (Schema repair might have missed this specific status for walk-in arrivals)
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_status_check 
  CHECK (status IN (
    'pending', 
    'confirmed', 
    'completed', 
    'cancelled', 
    'payment_failed', 
    'disputed', 
    'refund_pending', 
    'arrived'
  ));
