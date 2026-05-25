import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
import { verifyUser } from "../_shared/auth.ts";

Deno.serve(async (req: Request) => {
  // Handle CORS
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders(req) });
  }

  try {
    const user = await verifyUser(req);
    if (!user || user.role !== "clinic") {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders(req), "Content-Type": "application/json" },
      });
    }

    const { conversationId, content } = await req.json();

    if (!conversationId || !content) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { ...corsHeaders(req), "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // 1. Get conversation and clinic details
    const { data: conv, error: convError } = await supabase
      .from("whatsapp_conversations")
      .select("*, clinics(twilio_whatsapp_number, twilio_account_sid)")
      .eq("id", conversationId)
      .eq("clinic_id", user.metadata.clinic_id)
      .single();

    if (convError || !conv) {
      return new Response(JSON.stringify({ error: "Conversation not found" }), {
        status: 404,
        headers: { ...corsHeaders(req), "Content-Type": "application/json" },
      });
    }

    const clinic = conv.clinics;
    const twilioSid = clinic.twilio_account_sid;
    const twilioAuthToken = Deno.env.get(`TWILIO_AUTH_TOKEN_${conv.clinic_id.replace(/-/g, '_')}`) || Deno.env.get("TWILIO_AUTH_TOKEN");

    if (!twilioSid || !twilioAuthToken || !clinic.twilio_whatsapp_number) {
      return new Response(JSON.stringify({ error: "Twilio not configured for this clinic" }), {
        status: 500,
        headers: { ...corsHeaders(req), "Content-Type": "application/json" },
      });
    }

    // 2. Send via Twilio
    const auth = btoa(`${twilioSid}:${twilioAuthToken}`);
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          To: `whatsapp:${conv.patient_phone}`,
          From: `whatsapp:${clinic.twilio_whatsapp_number}`,
          Body: content,
        }),
      }
    );

    const twilioData = await response.json();

    if (!response.ok) {
      console.error("Twilio error:", twilioData);
      throw new Error(twilioData.message || "Failed to send WhatsApp message");
    }

    // 3. Store message and update conversation
    const { error: msgError } = await supabase.from("whatsapp_messages").insert({
      conversation_id: conv.id,
      direction: "outbound",
      content: content,
      twilio_sid: twilioData.sid,
      status: "sent",
    });

    if (msgError) throw msgError;

    await supabase
      .from("whatsapp_conversations")
      .update({
        last_message: content,
        last_message_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", conv.id);

    return new Response(JSON.stringify({ success: true, sid: twilioData.sid }), {
      headers: { ...corsHeaders(req), "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Send error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders(req), "Content-Type": "application/json" },
    });
  }
});
