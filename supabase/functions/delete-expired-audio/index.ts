import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

serve(async (req: Request) => {
    const headers = corsHeaders(req);

    if (req.method === "OPTIONS") {
        return new Response(null, { headers });
    }

    // Allow only service-role calls (from pg_cron) or internal invocations
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace("Bearer ", "");
    if (token !== SUPABASE_SERVICE_ROLE_KEY) {
        return new Response(JSON.stringify({ error: "Forbidden — service role only" }), {
            status: 403,
            headers: { ...headers, "Content-Type": "application/json" },
        });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Find consultations where audio is older than 90 days and not yet deleted
    const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
    const { data: expired, error } = await supabase
        .from("consultations")
        .select("id, audio_file_path, doctor_id")
        .not("audio_file_path", "is", null)
        .is("audio_deleted_at", null)
        .lt("created_at", cutoff);

    if (error) {
        console.error("Failed to fetch expired consultations:", error);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { ...headers, "Content-Type": "application/json" },
        });
    }

    let deleted = 0;
    const errors: string[] = [];

    for (const row of expired || []) {
        if (!row.audio_file_path) continue;

        try {
            // Delete from Supabase Storage
            const { error: storageErr } = await supabase.storage
                .from("consultation-audio")
                .remove([row.audio_file_path]);

            if (storageErr) {
                errors.push(`Storage delete failed for ${row.id}: ${storageErr.message}`);
                continue;
            }

            // Mark as deleted in DB
            await supabase
                .from("consultations")
                .update({
                    audio_deleted_at: new Date().toISOString(),
                    audio_file_path: null,
                })
                .eq("id", row.id);

            deleted++;
        } catch (e) {
            errors.push(`Error processing ${row.id}: ${e instanceof Error ? e.message : String(e)}`);
        }
    }

    console.log(`delete-expired-audio: deleted ${deleted}, errors: ${errors.length}`);

    return new Response(
        JSON.stringify({ deleted, errors, total_checked: (expired || []).length }),
        { status: 200, headers: { ...headers, "Content-Type": "application/json" } }
    );
});
