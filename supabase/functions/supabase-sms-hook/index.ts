import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { corsHeaders } from "../_shared/cors.ts";

/**
 * Supabase SMS Hook for MSG91
 * This function is triggered by Supabase Auth whenever an OTP needs to be sent.
 * Payload: { "phone": "+91...", "message": "Your code is 123456" }
 */
Deno.serve(async (req) => {
    const headers = corsHeaders(req);
    if (req.method === "OPTIONS") return new Response(null, { headers });

    try {
        const { phone, message } = await req.json();

        // 1. Extract the 6-digit OTP from the message string sent by Supabase
        // Standard Supabase message: "Your code is 123456"
        const otpMatch = message.match(/\d{6}/);
        const otp = otpMatch ? otpMatch[0] : null;

        if (!otp) {
            throw new Error("Could not extract OTP from Supabase message");
        }

        // 2. Format phone number (Remove + and ensure 91)
        let cleanPhone = phone.replace(/\D/g, "");
        if (!cleanPhone.startsWith("91") && cleanPhone.length === 10) {
            cleanPhone = `91${cleanPhone}`;
        }

        // 3. Call MSG91 API
        const authKey = Deno.env.get("MSG91_AUTH_KEY") || "491209TD4zYryziOx697c6a7aP1";
        const templateId = Deno.env.get("MSG91_TEMPLATE_ID") || "67c6cd95d6fc05788d2f09d3"; // User set fallback

        if (!authKey) {
            throw new Error("MSG91_AUTH_KEY is missing");
        }

        const payload = {
            template_id: templateId,
            mobile: cleanPhone,
            authkey: authKey,
            otp: otp,
            short_url: "0",
            VAR1: otp
        };

        console.log(`[SMS HOOK] Sending OTP ${otp} to ${cleanPhone}`);

        const res = await fetch("https://api.msg91.com/api/v5/otp", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "authkey": authKey
            },
            body: JSON.stringify(payload)
        });

        const resData = await res.json();
        console.log("[MSG91 RESPONSE]", JSON.stringify(resData));

        if (resData.type === "success") {
            return new Response(JSON.stringify({ success: true }), {
                status: 200,
                headers: { ...headers, "Content-Type": "application/json" }
            });
        } else {
            throw new Error(resData.message || "MSG91 API Error");
        }

    } catch (err: any) {
        console.error("[SMS HOOK ERROR]", err.message);
        return new Response(JSON.stringify({ error: err.message }), {
            status: 500,
            headers: { ...headers, "Content-Type": "application/json" }
        });
    }
});
