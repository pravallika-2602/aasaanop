import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { SignJWT } from "npm:jose@5";

import { corsHeaders } from "../_shared/cors.ts";

Deno.serve(async (req: Request) => {
    const headers = corsHeaders(req);
    if (req.method === "OPTIONS") return new Response("ok", { headers });

    try {
        const { phone, otp, expectedRole = 'patient' } = await req.json();
        if (!phone || !otp) {
            return new Response(JSON.stringify({ error: "Phone and OTP are required" }), {
                status: 400, headers: { ...headers, "Content-Type": "application/json" },
            });
        }

        const jwtSecret = Deno.env.get("JWT_SECRET");
        const supabase = createClient(
            Deno.env.get("SUPABASE_URL")!,
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
        );

        // 1. Verify OTP via MSG91
        const authKey = Deno.env.get("MSG91_AUTH_KEY") || "491209TD4zYryziOx697c6a7aP1";
        if (!authKey) {
            return new Response(JSON.stringify({ error: "SMS service not configured" }), {
                status: 500, headers: { ...headers, "Content-Type": "application/json" },
            });
        }
        const verifyUrl = `https://control.msg91.com/api/v5/otp/verify?otp=${otp}&mobile=91${phone}&authkey=${authKey}`;
        const verifyRes = await fetch(verifyUrl);
        const verifyData = await verifyRes.json();
        if (verifyData.type !== "success") {
            return new Response(JSON.stringify({ error: "Invalid or expired OTP" }), {
                status: 401, headers: { ...headers, "Content-Type": "application/json" },
            });
        }

        // 2. Resolve Role & Metadata
        let payload: any = { phone };

        if (expectedRole === 'clinic') {
            const { data: staff, error: staffError } = await supabase
                .from('clinic_staff')
                .select('clinic_id, role')
                .eq('phone', phone)
                .eq('is_active', true)
                .single();

            if (staffError || !staff) {
                return new Response(JSON.stringify({ error: "Phone not registered as clinic staff" }), {
                    status: 403, headers: { ...headers, "Content-Type": "application/json" },
                });
            }
            payload.role = 'clinic';
            payload.clinic_id = staff.clinic_id;
            payload.user_metadata = { role: 'clinic', clinic_id: staff.clinic_id };
        } else if (expectedRole === 'doctor') {
            const { data: doctor, error: docError } = await supabase
                .from('doctors')
                .select('id')
                .eq('phone', phone)
                .eq('is_active', true)
                .single();

            if (docError || !doctor) {
                return new Response(JSON.stringify({ error: "Phone not registered as doctor" }), {
                    status: 403, headers: { ...headers, "Content-Type": "application/json" },
                });
            }
            payload.role = 'doctor';
            payload.doctor_id = doctor.id;
            payload.user_metadata = { role: 'doctor', doctor_id: doctor.id };
        } else {
            // Patient Flow
            const { data: patient } = await supabase
                .from('patients')
                .upsert({ phone }, { onConflict: 'phone' })
                .select()
                .single();
            payload.role = 'patient';
            payload.patient_id = patient?.id;
            payload.user_metadata = { role: 'patient', patient_id: patient?.id };
        }

        // 3. Generate JWT
        const projectUrl = Deno.env.get("SUPABASE_URL") || "https://djpihxmlawigeyqrojgq.supabase.co";
        const iss = projectUrl.endsWith('/') ? `${projectUrl}auth/v1` : `${projectUrl}/auth/v1`;

        const jwtPayload = {
            aud: "authenticated",
            exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60),
            iat: Math.floor(Date.now() / 1000),
            iss: iss,
            sub: payload.patient_id || payload.doctor_id || payload.clinic_id || "ffffffff-ffff-ffff-ffff-ffffffffffff",
            email: payload.email || "",
            phone: payload.phone || "",
            role: "authenticated",
            app_metadata: {
                provider: "phone",
                providers: ["phone"],
                role: payload.role || expectedRole,
                patient_id: payload.patient_id,
                doctor_id: payload.doctor_id,
                clinic_id: payload.clinic_id
            },
            user_metadata: payload.user_metadata || { role: expectedRole }
        };

        const secret = new TextEncoder().encode(jwtSecret);
        const token = await new SignJWT(jwtPayload)
            .setProtectedHeader({ alg: "HS256" })
            .sign(secret);

        return new Response(
            JSON.stringify({ success: true, token, user: payload }),
            { status: 200, headers: { ...headers, "Content-Type": "application/json" } }
        );

    } catch (err: any) {
        return new Response(JSON.stringify({ error: err.message }), {
            status: 500, headers: { ...headers, "Content-Type": "application/json" },
        });
    }
});
