import { serve } from "https://deno.land/std@0.208.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const MSG91_AUTH_KEY = Deno.env.get("MSG91_AUTH_KEY");
const WHATSAPP_NUMBER = Deno.env.get("MSG91_WHATSAPP_NUMBER") || "918008808080";
const WHATSAPP_TEMPLATE_ID = Deno.env.get("MSG91_WHATSAPP_CONFIRMATION_TEMPLATE_ID");

async function sendMsg91WhatsApp(phone: string, variables: Record<string, string>) {
  if (!MSG91_AUTH_KEY || !WHATSAPP_TEMPLATE_ID) {
    throw new Error("MSG91 service not configured (AUTH_KEY or TEMPLATE_ID missing)");
  }

  const body = {
    integrated_number: WHATSAPP_NUMBER,
    content_type: "template",
    payload: {
      to: `91${phone}`,
      type: "template",
      template: {
        id: WHATSAPP_TEMPLATE_ID,
        language: { policy: "deterministic", code: "en" },
        components: [
          {
            type: "body",
            parameters: Object.values(variables).map((v) => ({ type: "text", text: v })),
          },
        ],
      },
    },
  };

  const res = await fetch("https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authkey: MSG91_AUTH_KEY },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  console.log("MSG91 response:", JSON.stringify(data));
  return data;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { bookingId } = await req.json();
    if (!bookingId) {
      return new Response(JSON.stringify({ error: "bookingId required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: booking, error } = await supabase
      .from("bookings")
      .select(`*, patients(name, phone, notification_preferences), doctors(name, specialty), hospitals(name, address), slots(date, time)`)
      .eq("id", bookingId)
      .single();

    if (error || !booking) {
      return new Response(JSON.stringify({ error: "Booking not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const phone = booking.patients?.phone;
    if (!phone) {
      return new Response(JSON.stringify({ error: "No phone number" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const prefs = booking.patients?.notification_preferences ?? {};
    if (prefs.booking_confirmation === false) {
      return new Response(JSON.stringify({ success: true, skipped: "opted_out" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    await sendMsg91WhatsApp(phone, {
      patient_name: booking.patients?.name || "Patient",
      doctor_name: booking.doctors?.name || "the doctor",
      hospital_name: booking.hospitals?.name || "the hospital",
      appointment_date: booking.slots?.date || "",
      appointment_time: (booking.slots?.time || "").slice(0, 5),
      booking_ref: bookingId.slice(0, 8).toUpperCase(),
    });

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("send-booking-confirmation error:", err);
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
