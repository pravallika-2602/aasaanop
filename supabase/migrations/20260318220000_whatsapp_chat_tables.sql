-- WhatsApp Conversations
CREATE TABLE IF NOT EXISTS public.whatsapp_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  patient_id UUID REFERENCES public.patients(id) ON DELETE SET NULL,
  patient_phone TEXT NOT NULL,
  patient_name TEXT,
  last_message TEXT,
  last_message_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  unread_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(clinic_id, patient_phone)
);

-- WhatsApp Messages
CREATE TABLE IF NOT EXISTS public.whatsapp_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.whatsapp_conversations(id) ON DELETE CASCADE,
  direction TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  content TEXT NOT NULL,
  media_url TEXT,
  twilio_sid TEXT,
  status TEXT DEFAULT 'sent', -- 'sent', 'delivered', 'read', 'failed'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- RLS
ALTER TABLE public.whatsapp_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Clinic staff access conversations" ON public.whatsapp_conversations;
CREATE POLICY "Clinic staff access conversations" ON public.whatsapp_conversations
  FOR ALL USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'clinic' 
    AND (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = clinic_id
  );

DROP POLICY IF EXISTS "Clinic staff access messages" ON public.whatsapp_messages;
CREATE POLICY "Clinic staff access messages" ON public.whatsapp_messages
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.whatsapp_conversations c
      WHERE c.id = conversation_id
      AND c.clinic_id = (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid
    )
  );

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_whatsapp_conv_clinic ON public.whatsapp_conversations(clinic_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_msg_conv ON public.whatsapp_messages(conversation_id);
