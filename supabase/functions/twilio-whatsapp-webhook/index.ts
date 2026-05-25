import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

Deno.serve(async (req: Request) => {
  // Handle CORS
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders(req) });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Twilio sends data as application/x-www-form-urlencoded
    const formData = await req.formData();
    const from = formData.get("From") as string; // whatsapp:+919999999999
    const to = formData.get("To") as string;     // whatsapp:+14155238886
    const body = formData.get("Body") as string;
    const messageSid = formData.get("SmsMessageSid") as string;

    if (!from || !to || !body) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const patientPhone = from.replace("whatsapp:", "");
    const clinicTwilioNumber = to.replace("whatsapp:", "");

    // 1. Find the clinic by Twilio number
    const { data: clinic, error: clinicError } = await supabase
      .from("clinics")
      .select("id")
      .eq("twilio_whatsapp_number", clinicTwilioNumber)
      .single();

    if (clinicError || !clinic) {
      console.error("Clinic not found for number:", clinicTwilioNumber);
      return new Response(JSON.stringify({ error: "Clinic not configured for this number" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    // 2. Find or create conversation
    let { data: conversation, error: convError } = await supabase
      .from("whatsapp_conversations")
      .select("id, unread_count")
      .eq("clinic_id", clinic.id)
      .eq("patient_phone", patientPhone)
      .single();

    if (convError && convError.code !== "PGRST116") {
      throw convError;
    }

    if (!conversation) {
      // Try to find patient name from patients table
      const { data: patient } = await supabase
        .from("patients")
        .select("name")
        .eq("clinic_id", clinic.id)
        .eq("phone", patientPhone)
        .single();

      const { data: newConv, error: createError } = await supabase
        .from("whatsapp_conversations")
        .insert({
          clinic_id: clinic.id,
          patient_phone: patientPhone,
          patient_name: patient?.name || "New Patient",
          last_message: body,
          unread_count: 1,
        })
        .select()
        .single();

      if (createError) throw createError;
      conversation = newConv;
    } else {
      // Update existing conversation
      const { error: updateError } = await supabase
        .from("whatsapp_conversations")
        .update({
          last_message: body,
          last_message_at: new Date().toISOString(),
          unread_count: (conversation.unread_count || 0) + 1,
          updated_at: new Date().toISOString(),
        })
        .eq("id", conversation.id);

      if (updateError) throw updateError;
    }

    // 3. Store message
    const { error: msgError } = await supabase.from("whatsapp_messages").insert({
      conversation_id: conversation.id,
      direction: "inbound",
      content: body,
      twilio_sid: messageSid,
      status: "received",
    });

    if (msgError) throw msgError;

    return new Response(
      "<?xml version=\"1.0\" encoding=\"UTF-8\"?><Response></Response>",
      { headers: { "Content-Type": "text/xml" } }
    );
  } catch (error) {
    console.error("Webhook error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
