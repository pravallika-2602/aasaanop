import { serve } from "https://deno.land/std@0.208.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const MSG91_AUTH_KEY = Deno.env.get("MSG91_AUTH_KEY");
const WHATSAPP_NUMBER = Deno.env.get("MSG91_WHATSAPP_NUMBER") || "918008808080";
const REMINDER_24H_TEMPLATE_ID = Deno.env.get("MSG91_WHATSAPP_REMINDER_24H_TEMPLATE_ID");
const REMINDER_2H_TEMPLATE_ID = Deno.env.get("MSG91_WHATSAPP_REMINDER_2H_TEMPLATE_ID");

async function sendMsg91WhatsApp(phone: string, templateId: string, variables: Record<string, string>) {
  if (!MSG91_AUTH_KEY || !templateId) {
    throw new Error(`MSG91 service not configured (AUTH_KEY or TEMPLATE_ID [${templateId}] missing)`);
  }

  const body = {
    integrated_number: WHATSAPP_NUMBER,
    content_type: "template",
    payload: {
      to: `91${phone}`,
      type: "template",
      template: {
        id: templateId,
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
    headers: {
      "Content-Type": "application/json",
      Authkey: MSG91_AUTH_KEY,
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  console.log(`MSG91 response [${templateId}]:`, JSON.stringify(data));
  return data;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const now = new Date();

    const window24hStart = new Date(now.getTime() + 23 * 60 * 60 * 1000);
    const window24hEnd = new Date(now.getTime() + 25 * 60 * 60 * 1000);
    const window2hStart = new Date(now.getTime() + 90 * 60 * 1000);
    const window2hEnd = new Date(now.getTime() + 150 * 60 * 1000);

    const format = (d: Date) => d.toISOString().slice(0, 10);

    const { data: bookings24h } = await supabase
      .from("bookings")
      .select(`id, reminder_24h_sent, patients(name, phone, notification_preferences), doctors(name), hospitals(name), slots(date, time)`)
      .eq("status", "pending")
      .eq("reminder_24h_sent", false)
      .gte("slots.date", format(window24hStart))
      .lte("slots.date", format(window24hEnd));

    let sent24 = 0;
    for (const booking of (bookings24h || [])) {
      if (!booking.patients?.phone) continue;
      const prefs24 = (booking.patients as any)?.notification_preferences ?? {};
      if (prefs24.reminder_24h === false) continue;
      const slotDatetime = new Date(`${booking.slots?.date}T${booking.slots?.time}`);
      if (slotDatetime < window24hStart || slotDatetime > window24hEnd) continue;

      await sendMsg91WhatsApp(booking.patients.phone, REMINDER_24H_TEMPLATE_ID, {
        patient_name: booking.patients.name || "Patient",
        doctor_name: booking.doctors?.name || "the doctor",
        hospital_name: booking.hospitals?.name || "the hospital",
        appointment_date: booking.slots?.date || "",
        appointment_time: (booking.slots?.time || "").slice(0, 5),
      });

      await supabase.from("bookings").update({ reminder_24h_sent: true }).eq("id", booking.id);
      sent24++;
    }

    const { data: bookings2h } = await supabase
      .from("bookings")
      .select(`id, reminder_2h_sent, patients(name, phone, notification_preferences), doctors(name), hospitals(name), slots(date, time)`)
      .eq("status", "pending")
      .eq("reminder_2h_sent", false)
      .gte("slots.date", format(window2hStart))
      .lte("slots.date", format(window2hEnd));

    let sent2 = 0;
    for (const booking of (bookings2h || [])) {
      if (!booking.patients?.phone) continue;
      const prefs2h = (booking.patients as any)?.notification_preferences ?? {};
      if (prefs2h.reminder_2h === false) continue;
      const slotDatetime = new Date(`${booking.slots?.date}T${booking.slots?.time}`);
      if (slotDatetime < window2hStart || slotDatetime > window2hEnd) continue;

      await sendMsg91WhatsApp(booking.patients.phone, REMINDER_2H_TEMPLATE_ID, {
        patient_name: booking.patients.name || "Patient",
        doctor_name: booking.doctors?.name || "the doctor",
        hospital_name: booking.hospitals?.name || "the hospital",
        appointment_date: booking.slots?.date || "",
        appointment_time: (booking.slots?.time || "").slice(0, 5),
      });

      await supabase.from("bookings").update({ reminder_2h_sent: true }).eq("id", booking.id);
      sent2++;
    }

    console.log(`Reminders sent — 24h: ${sent24}, 2h: ${sent2}`);
    return new Response(JSON.stringify({ success: true, sent24h: sent24, sent2h: sent2 }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("send-appointment-reminders error:", err);
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
