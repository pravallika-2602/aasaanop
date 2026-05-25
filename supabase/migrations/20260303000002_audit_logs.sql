-- ===================================================
-- AASAANOP - Audit Logs
-- ===================================================

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  user_role TEXT NOT NULL DEFAULT 'unknown',
  action_type TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  previous_state JSONB,
  new_state JSONB,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Index for querying recent logs
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs(entity_type, entity_id);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Reading logs is ONLY for platform admins
CREATE POLICY "Platform admins can read audit logs" ON public.audit_logs
  FOR SELECT USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'platform_admin');

-- Edge functions or triggers bypass RLS to insert automatically, but if a client needs to log:
CREATE POLICY "Authenticated users can insert their own logs" ON public.audit_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);
