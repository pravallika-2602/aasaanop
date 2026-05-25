import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

Deno.serve(async (req) => {
    try {
        const supabase = createClient(
            Deno.env.get("SUPABASE_URL")!,
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
        );

        console.log("Starting Subscription Enforcement Check (Atomic Engine)...");

        // Call the unified atomic enforcement function in the database
        // This handles Hospitals, Clinics, and Diagnostic Centers in one transaction.
        const { error: enforceError } = await (supabase as any).rpc('enforce_subscription_marketplace');

        if (enforceError) throw enforceError;

        console.log(`Enforcement engine executed successfully.`);

        return new Response(JSON.stringify({
            success: true,
            message: "Subscription enforcement completed via atomic DB engine"
        }), {
            status: 200,
            headers: { "Content-Type": "application/json" }
        });

    } catch (err: any) {
        console.error("Enforcement Error:", err.message);
        return new Response(JSON.stringify({ error: err.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" }
        });
    }
});
