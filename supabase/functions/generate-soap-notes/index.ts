import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
import { verifyUser } from "../_shared/auth.ts";

const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const MEDICAL_SCRIBE_SYSTEM_PROMPT = `You are a medical scribe for an Indian doctor practicing in a Tier 2 city.
You are helping generate clinical SOAP notes from a doctor-patient consultation.

The transcript may be in Hindi, English, or a mix of both (Hinglish).
Common Indian medical terms, medicine brand names (like Calpol, Dolo, Augmentin),
and dosage formats (like 1-0-1, SOS, BD, TDS) will appear in the transcript.

Extract the following and return ONLY a valid JSON object:
{
  "subjective": "Patient's complaints and history in clear English sentences",
  "objective": "Physical examination findings if mentioned (leave empty string if not)",
  "assessment": "Doctor's diagnosis or clinical impression",
  "plan": "Treatment plan including medicines, tests ordered, advice given",
  "chief_complaint": "One sentence - the main reason for the visit",
  "medicines": [
    {
      "name": "medicine name as mentioned",
      "dosage": "strength like 500mg",
      "frequency": "like 1-0-1 or BD or TDS or SOS",
      "duration": "like 5 days or 1 week",
      "instructions": "like after food or before sleep"
    }
  ],
  "conditions": [
    { "name": "condition or diagnosis name", "type": "chronic or acute" }
  ],
  "tests_ordered": ["test name 1", "test name 2"],
  "follow_up_days": 0,
  "patient_summary_hindi": "Simple 2-3 sentence summary in Hindi for patient WhatsApp"
}

Rules:
- Return ONLY the JSON. No explanation, no preamble, no markdown code blocks.
- If something is not mentioned in the transcript, leave it as empty string or empty array.
- Never invent information not in the transcript.
- Keep medical terms in English even if transcript is in Hindi.
- follow_up_days should be 0 if no follow-up date was mentioned.
- Convert dosage formats: "din mein teen baar" = "TDS", "subah sham" = "BD", "ek baar" = "OD".`;

const SPECIALTY_ADDONS: Record<string, string> = {
    cardiology: " Pay special attention to: chest pain character (SOCRATES), palpitations, dyspnoea, ECG/echo mentions, cardiac medications (beta-blockers, ACE inhibitors, statins, anticoagulants).",
    gynaecology: " Pay special attention to: LMP, menstrual history, obstetric history (G_P_A_L), pelvic pain, discharge, contraception, pregnancy status.",
    orthopaedics: " Pay special attention to: site of pain, joint involvement, mechanism of injury, mobility restrictions, imaging findings (X-ray/MRI), physiotherapy instructions.",
    paediatrics: " Pay special attention to: age and weight of child, vaccination status, growth milestones, fever duration, feeding history, parent concerns.",
    ent: " Pay special attention to: ear/nose/throat symptoms, hearing loss, tinnitus, vertigo, nasal obstruction, sore throat duration.",
    dermatology: " Pay special attention to: lesion description (site, size, colour, morphology), duration, itch, associated symptoms, topical medications.",
};

serve(async (req: Request) => {
    const headers = corsHeaders(req);

    if (req.method === "OPTIONS") {
        return new Response(null, { headers });
    }

    try {
        const user = await verifyUser(req);
        if (!user) {
            return new Response(JSON.stringify({ error: "Unauthorized" }), {
                status: 401,
                headers: { ...headers, "Content-Type": "application/json" },
            });
        }

        const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

        const body = await req.json();
        const { consultation_id, transcript, language, specialty } = body as {
            consultation_id: string;
            transcript: string;
            language?: string;
            specialty?: string;
        };

        if (!consultation_id || !transcript) {
            return new Response(
                JSON.stringify({ error: "Missing consultation_id or transcript" }),
                { status: 400, headers: { ...headers, "Content-Type": "application/json" } }
            );
        }

        // Verify doctor owns consultation
        const { data: consultation } = await supabase
            .from("consultations")
            .select("id, doctor_id")
            .eq("id", consultation_id)
            .single();

        if (!consultation || consultation.doctor_id !== user.id) {
            return new Response(JSON.stringify({ error: "Forbidden" }), {
                status: 403,
                headers: { ...headers, "Content-Type": "application/json" },
            });
        }

        // Build system prompt with specialty-specific additions
        const specialtyKey = (specialty || "").toLowerCase();
        const systemPrompt = MEDICAL_SCRIBE_SYSTEM_PROMPT + (SPECIALTY_ADDONS[specialtyKey] || "");

        // Call Claude API
        const claudeRes = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-api-key": ANTHROPIC_API_KEY,
                "anthropic-version": "2023-06-01",
            },
            body: JSON.stringify({
                model: "claude-sonnet-4-20250514",
                max_tokens: 1500,
                system: systemPrompt,
                messages: [
                    {
                        role: "user",
                        content: `Language of transcript: ${language || "hi"}\n\nTranscript:\n${transcript}`,
                    },
                ],
            }),
        });

        if (!claudeRes.ok) {
            const errText = await claudeRes.text();
            console.error("Claude API error:", errText);

            // Save transcript only, mark status as review so doctor can type manually
            await supabase
                .from("consultations")
                .update({ status: "review", error_message: "SOAP generation failed — transcript saved" })
                .eq("id", consultation_id);

            return new Response(
                JSON.stringify({ error: "SOAP generation failed", code: "CLAUDE_ERROR", transcript }),
                { status: 502, headers: { ...headers, "Content-Type": "application/json" } }
            );
        }

        const claudeData = await claudeRes.json();
        const rawContent: string = claudeData.content?.[0]?.text || "{}";

        // Parse Claude JSON output — strip any accidental markdown fences
        let soapJson: Record<string, unknown>;
        try {
            const cleaned = rawContent.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
            soapJson = JSON.parse(cleaned);
        } catch {
            console.error("Failed to parse Claude JSON:", rawContent);
            soapJson = {};
        }

        const followUpDays = Number(soapJson.follow_up_days) || 0;
        const followUpDate = followUpDays > 0
            ? new Date(Date.now() + followUpDays * 86400000).toISOString().split("T")[0]
            : null;

        // Save SOAP notes to consultations table
        await supabase
            .from("consultations")
            .update({
                soap_subjective: (soapJson.subjective as string) || "",
                soap_objective: (soapJson.objective as string) || "",
                soap_assessment: (soapJson.assessment as string) || "",
                soap_plan: (soapJson.plan as string) || "",
                chief_complaint: (soapJson.chief_complaint as string) || "",
                medicines_detected: soapJson.medicines || [],
                conditions_detected: soapJson.conditions || [],
                tests_ordered: soapJson.tests_ordered || [],
                follow_up_days: followUpDays,
                follow_up_date: followUpDate,
                patient_summary_hi: (soapJson.patient_summary_hindi as string) || "",
                status: "review",
                error_message: null,
            })
            .eq("id", consultation_id);

        return new Response(
            JSON.stringify({
                success: true,
                subjective: soapJson.subjective || "",
                objective: soapJson.objective || "",
                assessment: soapJson.assessment || "",
                plan: soapJson.plan || "",
                chief_complaint: soapJson.chief_complaint || "",
                medicines: soapJson.medicines || [],
                conditions: soapJson.conditions || [],
                tests_ordered: soapJson.tests_ordered || [],
                follow_up_days: followUpDays,
                follow_up_date: followUpDate,
                patient_summary_hindi: soapJson.patient_summary_hindi || "",
            }),
            { status: 200, headers: { ...headers, "Content-Type": "application/json" } }
        );
    } catch (err: unknown) {
        console.error("generate-soap-notes error:", err);
        return new Response(
            JSON.stringify({ error: err instanceof Error ? err.message : "Internal server error" }),
            { status: 500, headers: { ...headers, "Content-Type": "application/json" } }
        );
    }
});
