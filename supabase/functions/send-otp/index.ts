import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
import { logger } from "../_shared/logger.ts";

const OTP_EXPIRY_SECONDS = 120; // 2 minutes
const MAX_OTP_PER_PHONE_PER_HOUR = 5;
const MAX_OTP_PER_IP_PER_HOUR = 20;
const OTP_COOLDOWN_SECONDS = 20;

async function hashOTP(otp: string): Promise<string> {
  const msgUint8 = new TextEncoder().encode(otp);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  const headers = corsHeaders(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    let body: any;
    try {
      body = await req.json();
    } catch (_e) {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400, headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    const { phone } = body;

    const requestIp =
      req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      "unknown";

    // Normalize phone (support 10-digit Indian, 91+10, or 0+10)
    let phoneNum = (phone || "").toString().replace(/\D/g, "");
    if (phoneNum.length === 12 && phoneNum.startsWith("91")) {
      phoneNum = phoneNum.slice(2);
    } else if (phoneNum.length === 11 && phoneNum.startsWith("0")) {
      phoneNum = phoneNum.slice(1);
    } else if (phoneNum.length > 10) {
      phoneNum = phoneNum.slice(-10);
    }
    const maskedPhone = `****${phoneNum.slice(-4)}`;

    if (phoneNum.length !== 10 || !/^[6-9]/.test(phoneNum)) {
      return new Response(JSON.stringify({
        error: "Invalid 10-digit Indian mobile number.",
      }), {
        status: 400, headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    // ROLE GATING: Only patients can use Mobile OTP
    const [{ data: isDoctor }, { data: isStaff }] = await Promise.all([
      supabase.from("doctors").select("id").eq("phone", phoneNum).maybeSingle(),
      supabase.from("clinic_staff").select("id").eq("phone", phoneNum).maybeSingle()
    ]);

    if (isDoctor || isStaff) {
      return new Response(JSON.stringify({
        error: "This phone number is registered as a professional account. Please use Email Login to access your portal."
      }), {
        status: 403, headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    // MAGIC NUMBERS (Non-Production Only)
    const isProd = Deno.env.get("ENVIRONMENT") === "production";
    const magicNumbers = ["9999999999", "8888888888"];
    if (!isProd && magicNumbers.includes(phoneNum)) {
      return new Response(JSON.stringify({ success: true, message: "Use OTP 123456" }), {
        status: 200, headers: { ...headers, "Content-Type": "application/json" }
      });
    }

    // OTP COOLDOWN CHECK — only consider successfully sent OTPs
    const { data: lastRequest } = await supabase
      .from("otp_logs")
      .select("requested_at")
      .eq("phone", phoneNum)
      .eq("success", true)
      .order("requested_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (lastRequest) {
      const lastTime = new Date(lastRequest.requested_at).getTime();
      const diff = (Date.now() - lastTime) / 1000;
      if (diff < 2) {
        // Double-click protection
        return new Response(JSON.stringify({ success: true, message: "Request already processing..." }), {
          status: 200, headers: { ...headers, "Content-Type": "application/json" },
        });
      }
      if (diff < OTP_COOLDOWN_SECONDS) {
        return new Response(JSON.stringify({ error: "Please wait before requesting another OTP." }), {
          status: 429, headers: { ...headers, "Content-Type": "application/json" },
        });
      }
    }

    // RATE LIMITING — only count successfully sent OTPs
    const windowStart = new Date(Date.now() - 60 * 60 * 1000).toISOString();

    const { count: phoneCount } = await supabase
      .from("otp_logs")
      .select("*", { count: "exact", head: true })
      .eq("phone", phoneNum)
      .eq("success", true)
      .gte("requested_at", windowStart);

    if (phoneCount != null && phoneCount >= MAX_OTP_PER_PHONE_PER_HOUR) {
      logger.audit("rate_limit_exceeded_phone", { phone: phoneNum, ip: requestIp });
      return new Response(JSON.stringify({ error: "Too many OTP requests for this phone. Try again in an hour." }), {
        status: 429, headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    if (requestIp !== "unknown") {
      const { count: ipCount } = await supabase
        .from("otp_logs")
        .select("*", { count: "exact", head: true })
        .eq("ip_address", requestIp)
        .eq("success", true)
        .gte("requested_at", windowStart);

      if (ipCount != null && ipCount >= MAX_OTP_PER_IP_PER_HOUR) {
        logger.audit("rate_limit_exceeded_ip", { ip: requestIp, phone: phoneNum });
        return new Response(JSON.stringify({ error: "Too many requests from this device. Try again later." }), {
          status: 429, headers: { ...headers, "Content-Type": "application/json" },
        });
      }
    }

    // Secure OTP generation (avoid weak patterns that telecom filters reject)
    const badOTPs = ["111111", "123456", "000000", "222222", "333333", "444444", "555555", "666666", "777777", "888888", "999999"];
    let generatedOTP = "";
    do {
      generatedOTP = (crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000).toString();
    } while (badOTPs.includes(generatedOTP));

    console.log(`[OTP GENERATED] target: ${maskedPhone}`);

    // Store hashed OTP before sending (avoids race condition)
    const hashedOTP = await hashOTP(generatedOTP);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000).toISOString();
    const nowISO = new Date().toISOString();

    const { data: insertedOTP, error: dbErr } = await supabase.from("otp_logs").insert({
      phone: phoneNum,
      ip_address: requestIp,
      expires_at: expiresAt,
      requested_at: nowISO,
      code: hashedOTP,
      verify_attempts: 0,
      success: true
    }).select("id").single();

    if (dbErr) {
      console.error("[DB-ERROR]", dbErr.message);
      return new Response(JSON.stringify({ error: "Internal Storage Exception" }), {
        status: 500, headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    console.log(`[OTP STORED] target: ${maskedPhone}`);

    const authKey = Deno.env.get("MSG91_AUTH_KEY");
    const templateId = Deno.env.get("MSG91_TEMPLATE_ID");

    if (!authKey || !templateId) {
      console.error("[CRITICAL] MSG91_AUTH_KEY or MSG91_TEMPLATE_ID secret is not set");
      // Rollback OTP record since SMS cannot be sent
      if (insertedOTP) {
        await supabase.from("otp_logs").update({ success: false }).eq("id", insertedOTP.id);
      }
      return new Response(JSON.stringify({ error: "SMS service misconfigured" }), {
        status: 500, headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    const senderId = Deno.env.get("MSG91_SENDER_ID") || "ASANOP";

    // MSG91 OTP templates are created as Flows — use /api/v5/flow endpoint.
    // The template ID is the flow_id. Phone goes in "mobiles" (plural).
    const msg91Payload = {
      flow_id: templateId,
      sender: senderId,
      mobiles: `91${phoneNum}`,
      VAR: generatedOTP,
      OTP: generatedOTP,
    };

    console.log(`[MSG91 REQUEST] target: ${maskedPhone} via: api.msg91.com/api/v5/flow`);

    let attempt = 0;
    let msg91Success = false;
    let msg91ResData: any;
    let lastError = null;

    while (attempt < 2 && !msg91Success) {
      if (attempt > 0) {
        // Sleep before retry, then log the retry
        await new Promise(r => setTimeout(r, 1000));
        console.log(`[SMS RETRY] target: ${maskedPhone}`);
        await supabase.from("otp_audit_logs").insert({
          phone: phoneNum,
          ip_address: requestIp,
          action: "send_otp",
          status: "retry",
          created_at: new Date().toISOString()
        });
      }

      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        const msg91Res = await fetch("https://api.msg91.com/api/v5/flow", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "authkey": authKey
          },
          body: JSON.stringify(msg91Payload),
          signal: controller.signal
        });
        clearTimeout(timeoutId);

        const rawRes = await msg91Res.text();
        console.log(`[MSG91 RESPONSE] ${rawRes}`);

        if (msg91Res.ok) {
          try {
            msg91ResData = JSON.parse(rawRes);
            if (msg91ResData && msg91ResData.type === "success") {
              msg91Success = true;
            } else {
              lastError = `MSG91 Error: ${msg91ResData?.message || JSON.stringify(msg91ResData)}`;
            }
          } catch (_e) {
            lastError = `Raw Response Check: ${rawRes}`;
          }
        } else {
          lastError = `HTTP ${msg91Res.status}: ${rawRes}`;
        }
      } catch (e: any) {
        lastError = `Fetch Error: ${e.message || "Timeout"}`;
      }

      attempt++;
    }

    if (!msg91Success) {
      console.error("[MSG91-ERROR]", lastError);

      // Invalidate the log entry since SMS was never sent
      if (insertedOTP) {
        await supabase.from("otp_logs").update({ success: false }).eq("id", insertedOTP.id);
      }

      await supabase.from("otp_audit_logs").insert({
        phone: phoneNum,
        ip_address: requestIp,
        action: "send_otp",
        status: `failed: ${lastError}`,
        created_at: new Date().toISOString()
      });
      return new Response(JSON.stringify({
        error: `SMS Gateway Error: ${lastError}`
      }), {
        status: 400, headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    const requestId = msg91ResData?.message || msg91ResData?.request_id || "sent";
    await supabase.from("otp_audit_logs").insert({
      phone: phoneNum,
      ip_address: requestIp,
      action: "send_otp",
      status: requestId,
      created_at: new Date().toISOString()
    });

    return new Response(JSON.stringify({ success: true, message: "OTP sent." }), {
      status: 200, headers: { ...headers, "Content-Type": "application/json" },
    });

  } catch (err: any) {
    console.error("[CRITICAL]", err.message);
    return new Response(JSON.stringify({ error: "Internal Server Error" }), {
      status: 500, headers: { ...headers, "Content-Type": "application/json" },
    });
  }
});
