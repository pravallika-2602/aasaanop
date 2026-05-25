
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

Deno.serve(async (req) => {
    const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const url = new URL(req.url);
    const phone = url.searchParams.get("phone");

    if (!phone) {
        return new Response("Missing phone param", { status: 400 });
    }

    const { data: logs } = await supabase
        .from("otp_logs")
        .select("*")
        .eq("phone", phone)
        .order("requested_at", { ascending: false });

    const { data: audit } = await supabase
        .from("otp_audit_logs")
        .select("*")
        .eq("phone", phone)
        .order("created_at", { ascending: false });

    return new Response(JSON.stringify({ logs, audit }, null, 2), {
        headers: { "Content-Type": "application/json" }
    });
});
