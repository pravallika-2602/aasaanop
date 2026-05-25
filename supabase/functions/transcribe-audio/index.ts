import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
import { verifyUser } from "../_shared/auth.ts";

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

serve(async (req: Request) => {
    const headers = corsHeaders(req);

    if (req.method === "OPTIONS") {
        return new Response(null, { headers });
    }

    try {
        // Auth check
        const user = await verifyUser(req);
        if (!user) {
            return new Response(JSON.stringify({ error: "Unauthorized" }), {
                status: 401,
                headers: { ...headers, "Content-Type": "application/json" },
            });
        }

        const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

        // Parse multipart form data
        const formData = await req.formData();
        const audioFile = formData.get("audio") as File | null;
        const consultationId = formData.get("consultation_id") as string | null;
        const language = (formData.get("language") as string | null) || "hi";

        if (!audioFile || !consultationId) {
            return new Response(
                JSON.stringify({ error: "Missing audio file or consultation_id" }),
                { status: 400, headers: { ...headers, "Content-Type": "application/json" } }
            );
        }

        // Verify doctor owns this consultation
        const { data: consultation, error: fetchErr } = await supabase
            .from("consultations")
            .select("id, doctor_id, consent_given, status")
            .eq("id", consultationId)
            .single();

        if (fetchErr || !consultation) {
            return new Response(JSON.stringify({ error: "Consultation not found" }), {
                status: 404,
                headers: { ...headers, "Content-Type": "application/json" },
            });
        }

        if (consultation.doctor_id !== user.id) {
            return new Response(JSON.stringify({ error: "Forbidden" }), {
                status: 403,
                headers: { ...headers, "Content-Type": "application/json" },
            });
        }

        if (!consultation.consent_given) {
            return new Response(JSON.stringify({ error: "Patient consent not recorded" }), {
                status: 400,
                headers: { ...headers, "Content-Type": "application/json" },
            });
        }

        // Update status to transcribing
        await supabase
            .from("consultations")
            .update({ status: "transcribing" })
            .eq("id", consultationId);

        // Prepare form data for Whisper API
        const whisperForm = new FormData();
        whisperForm.append("file", audioFile, audioFile.name || "audio.webm");
        whisperForm.append("model", "whisper-1");
        whisperForm.append("language", language);
        whisperForm.append("response_format", "verbose_json");
        whisperForm.append("timestamp_granularities[]", "segment");

        // Call OpenAI Whisper
        const whisperRes = await fetch("https://api.openai.com/v1/audio/transcriptions", {
            method: "POST",
            headers: { Authorization: `Bearer ${OPENAI_API_KEY}` },
            body: whisperForm,
        });

        if (!whisperRes.ok) {
            const errText = await whisperRes.text();
            console.error("Whisper API error:", errText);

            await supabase
                .from("consultations")
                .update({ status: "error", error_message: `Whisper failed: ${whisperRes.status}` })
                .eq("id", consultationId);

            return new Response(
                JSON.stringify({ error: "Transcription service unavailable", code: "WHISPER_ERROR" }),
                { status: 502, headers: { ...headers, "Content-Type": "application/json" } }
            );
        }

        const whisperData = await whisperRes.json();
        const transcript: string = whisperData.text || "";
        const durationSeconds: number = Math.round(whisperData.duration || 0);

        // Calculate a rough confidence from average segment scores if available
        let whisperConfidence: number | null = null;
        if (whisperData.segments && whisperData.segments.length > 0) {
            const avgNoLogProb = whisperData.segments.reduce(
                (sum: number, s: any) => sum + (s.avg_logprob || -1),
                0
            ) / whisperData.segments.length;
            // Convert log probability to 0-1 confidence (approx)
            whisperConfidence = Math.max(0, Math.min(1, 1 + avgNoLogProb / 10));
        }

        // Save transcript to consultations table
        await supabase
            .from("consultations")
            .update({
                transcript,
                transcript_language: language,
                transcript_json: whisperData,
                whisper_confidence: whisperConfidence,
                duration_seconds: durationSeconds,
                status: "generating",
            })
            .eq("id", consultationId);

        return new Response(
            JSON.stringify({
                success: true,
                transcript,
                language,
                duration_seconds: durationSeconds,
                confidence: whisperConfidence,
            }),
            { status: 200, headers: { ...headers, "Content-Type": "application/json" } }
        );
    } catch (err: unknown) {
        console.error("transcribe-audio error:", err);
        return new Response(
            JSON.stringify({ error: err instanceof Error ? err.message : "Internal server error" }),
            { status: 500, headers: { ...headers, "Content-Type": "application/json" } }
        );
    }
});
