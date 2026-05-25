-- ===================================================
-- AASAANOP - WhatsApp Message Queue
-- ===================================================

CREATE TABLE IF NOT EXISTS public.whatsapp_message_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id),
  patient_name TEXT,
  phone TEXT NOT NULL,
  message_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'sent', 'expired', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at TIMESTAMPTZ,
  expired_at TIMESTAMPTZ
);

-- Index for efficient queue processing during recharge
CREATE INDEX IF NOT EXISTS idx_wmq_clinic_status
  ON public.whatsapp_message_queue(clinic_id, status, created_at);

-- Role-Based Access Control
ALTER TABLE public.whatsapp_message_queue ENABLE ROW LEVEL SECURITY;

-- Clinics can view their own message queue
DROP POLICY IF EXISTS "Clinics view own message queue" ON public.whatsapp_message_queue;
CREATE POLICY "Clinics view own message queue" ON public.whatsapp_message_queue
  FOR SELECT USING (
    ((auth.jwt() -> 'user_metadata' ->> 'role') = 'clinic' AND (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = clinic_id)
    OR
    ((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin')
  );

-- Admins can manage the queue
DROP POLICY IF EXISTS "Admins manage message queue" ON public.whatsapp_message_queue;
CREATE POLICY "Admins manage message queue" ON public.whatsapp_message_queue
  FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin');
