import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { jwtVerify } from "npm:jose@5";
import { corsHeaders } from "../_shared/cors.ts";
import { logger } from "../_shared/logger.ts";

function parseCookies(header: string): Record<string, string> {
  const out: Record<string, string> = {};
  header.split(";").forEach((part) => {
    const [k, ...v] = part.trim().split("=");
    if (k) out[k.trim()] = v.join("=").trim();
  });
  return out;
}

Deno.serve(async (req: Request) => {
  const headers = corsHeaders(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers });

  const EMPTY_RESPONSE = JSON.stringify({ user: null, role: null, patient: null });

  try {
    const jwtSecret = Deno.env.get("JWT_SECRET");
    if (!jwtSecret) throw new Error("JWT_SECRET not configured");

    // ✔ auth-me REQUIRES Authorization header or cookie — no anonymous access
    let token: string | null = null;

    const authHeader = req.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) token = authHeader.slice(7);

    if (!token) {
      const cookieHeader = req.headers.get("cookie");
      if (cookieHeader) token = parseCookies(cookieHeader)["auth_token"] || null;
    }

    // ✔ No token = 401 Unauthorized, not a soft empty response
    if (!token) {
      return new Response(JSON.stringify({ error: "Unauthorized: No token provided" }), {
        status: 401, headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    // Verify JWT
    const secret = new TextEncoder().encode(jwtSecret);
    let payload: any;
    try {
      const verified = await jwtVerify(token, secret);
      payload = verified.payload;
    } catch (jwtErr: any) {
      logger.warn("auth-me JWT invalid:", jwtErr.message);
      return new Response(JSON.stringify({ error: "Unauthorized: " + jwtErr.message }), {
        status: 401, headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    const role: string = payload.app_metadata?.role || payload.role || payload.user_metadata?.role || "patient";
    const userId: string = payload.app_metadata?.doctor_id || payload.app_metadata?.staff_id || payload.app_metadata?.patient_id || payload.sub;

    if (!userId) {
      logger.warn("auth-me no userId in payload, role:", role);
      return new Response(JSON.stringify({ error: "Unauthorized: Invalid token payload. Missing user ID." }), {
        status: 401, headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    // ✔ service_role key used server-side only for DB lookup
    logger.audit("auth_me", { role, userId });

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    let resultData: any = null;

    if (role === "patient") {
      const { data, error } = await supabase
        .from("patients")
        .select("id, phone, name, dob, gender, blood_type, city_id, created_at")
        .eq("id", userId)
        .maybeSingle();
      if (error) logger.warn("auth-me patient lookup error:", error.message);
      resultData = data;

    } else if (role === "doctor") {
      const { data, error } = await supabase
        .from("doctors")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
      if (error) logger.warn("auth-me doctor lookup error:", error.message);
      resultData = data;

    } else if (role === "clinic") {
      const clinicStaffId: string = payload.staff_id || userId;
      const { data, error } = await supabase
        .from("clinic_staff")
        .select("*, clinics(*)")
        .eq("id", clinicStaffId)
        .maybeSingle();
      if (error) logger.warn("auth-me clinic_staff lookup error:", error.message);
      resultData = data;

    } else if (role === "hospital_admin" || role === "platform_admin") {
      resultData = { id: userId, role };
    }

    if (!resultData) {
      logger.warn(`auth-me user not found: role=${role}`);
      return new Response(JSON.stringify({ error: "Unauthorized: User not found" }), {
        status: 401, headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({
      user: resultData,
      role,
      patient: role === "patient" ? resultData : undefined,
      doctor: role === "doctor" ? resultData : undefined,
      clinic: role === "clinic" ? resultData : undefined,
    }), {
      status: 200, headers: { ...headers, "Content-Type": "application/json" },
    });

  } catch (err: any) {
    logger.error("auth-me critical:", err.message);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500, headers: { ...headers, "Content-Type": "application/json" },
    });
  }
});
