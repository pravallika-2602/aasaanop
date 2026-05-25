import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Verify requesting user has permission (Hospital Admin or Platform Admin)
    const authHeader = req.headers.get("Authorization")!;
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(authHeader.replace("Bearer ", ""));
    
    if (authError || !user) throw new Error("Unauthorized");
    
    const role = user.app_metadata?.role || user.user_metadata?.role;
    const hospitalId = user.app_metadata?.hospital_id || user.user_metadata?.hospital_id;

    if (role !== "hospital_admin" && role !== "platform_admin" && role !== "platform_super_admin") {
      throw new Error("Only hospitals or admins can create staff profiles.");
    }

    const { action, staffType, email, password, name, phone, specialty, fee, bio } = await req.json();

    if (action === "create_doctor") {
      if (role === "hospital_admin" && !hospitalId) throw new Error("Missing hospital context.");

      // 1. Create Auth User
      const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        phone,
        email_confirm: true,
        user_metadata: { 
            role: "doctor",
            name,
            hospital_id: role === "hospital_admin" ? hospitalId : null
        },
        app_metadata: {
            role: "doctor",
            hospital_id: role === "hospital_admin" ? hospitalId : null
        }
      });

      if (createError) throw createError;

      // 2. Create Doctor Profile
      const { data: doctor, error: profileError } = await supabaseAdmin.from("doctors").insert({
        id: newUser.user.id,
        name,
        phone, // Added phone
        specialty,
        consultation_fee: fee || 0,
        bio: bio || "",
        hospital_id: role === "hospital_admin" ? hospitalId : null,
        city_id: user.user_metadata?.city_id || "00000001-0000-0000-0000-000000000003", 
        is_active: true
      }).select().single();

      if (profileError) {
        // Rollback auth user if profile fails
        await supabaseAdmin.auth.admin.deleteUser(newUser.user.id);
        throw profileError;
      }

      // 3. Map to hospital if created by hospital
      if (role === "hospital_admin" && hospitalId) {
        await supabaseAdmin.from("hospital_doctors").insert({
            hospital_id: hospitalId,
            doctor_id: doctor.id,
            is_active: true
        });
      }

      return new Response(JSON.stringify({ success: true, doctor }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error("Invalid action");

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
