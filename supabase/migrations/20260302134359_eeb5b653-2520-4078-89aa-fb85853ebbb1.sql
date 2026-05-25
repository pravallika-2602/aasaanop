
-- Fix: whatsapp_sessions has no SELECT policy (only edge functions via service role should access it, so deny all client reads)
CREATE POLICY "No public access to whatsapp sessions" ON public.whatsapp_sessions
  FOR ALL USING (false);
