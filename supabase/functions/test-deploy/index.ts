import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { jwtVerify } from "npm:jose@5";

import { corsHeaders } from "../_shared/cors.ts";

function parseCookies(h: string): Record<string, string> {
  const c: Record<string, string> = {};
  h.split(";").forEach((part) => {
    const [k, ...v] = part.trim().split("=");
    if (k) c[k.trim()] = v.join("=").trim();
  });
  return c;
}

Deno.serve(async (req) => {
  const headers = corsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers });

  try {
    const jwtSecret = Deno.env.get("JWT_SECRET");
    if (!jwtSecret) {
      return new Response(JSON.stringify({ error: "Service not configured" }), {
        status: 500, headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    let token: string | null = null;
    let tokenSource = "none";
    const cookieHeader = req.headers.get("cookie");
    if (cookieHeader) {
      token = parseCookies(cookieHeader)["auth_token"] || null;
      if (token) tokenSource = "cookie";
    }

    if (!token) {
      const auth = req.headers.get("authorization");
      if (auth?.startsWith("Bearer ")) {
        token = auth.replace("Bearer ", "");
        tokenSource = "header";
      }
    }

    console.log(`Auth check: tokenSource=${tokenSource}, hasToken=${!!token}`);

    if (!token) {
      return new Response(JSON.stringify({ patient: null }), {
        status: 200, headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    const secret = new TextEncoder().encode(jwtSecret);
    let payload;
    try {
      const verified = await jwtVerify(token, secret);
      payload = verified.payload;
    } catch (jwtErr: any) {
      console.error("JWT Verification failed:", jwtErr.message);
      return new Response(JSON.stringify({ error: `Unauthorized: ${jwtErr.message}` }), {
        status: 401, headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    const role = (payload.role as string) || 'patient';
    const patientId = payload.patient_id as string;
    const doctorId = payload.doctor_id as string;
    const clinicId = payload.clinic_id as string;

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    let result: any = null;

    if (role === 'patient' && patientId) {
      const { data: patient, error } = await supabase
        .from("patients")
        .select("id, phone, name, dob, gender, created_at")
        .eq("id", patientId)
        .single();
      if (!error && patient) result = { type: 'patient', data: patient };
    } else if (role === 'doctor' && doctorId) {
      const { data: doctor, error } = await supabase
        .from("doctors")
        .select("*")
        .eq("id", doctorId)
        .single();
      if (!error && doctor) result = { type: 'doctor', data: doctor };
    } else if (role === 'clinic' && clinicId) {
      const { data: staff, error } = await supabase
        .from("clinic_staff")
        .select("*, clinics(*)")
        .eq("phone", payload.phone)
        .single();
      if (!error && staff) result = { type: 'clinic', data: staff };
    }

    if (!result) {
      console.error(`User lookup failed for role [${role}]`);
      return new Response(JSON.stringify({ error: "User not found" }), {
        status: 404, headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({
      user: result.data,
      role: result.type,
      // Compatibility for patient app
      patient: result.type === 'patient' ? result.data : undefined
    }), {
      status: 200, headers: { ...headers, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("Critical auth-me error:", err.message);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500, headers: { ...headers, "Content-Type": "application/json" },
    });
  }
});
