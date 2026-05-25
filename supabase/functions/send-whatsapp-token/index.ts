import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

async function sendWhatsAppMessage(phone: string, clinicName: string, token: string) {
    const authKey = Deno.env.get("MSG91_AUTH_KEY");
    const whatsappNumber = Deno.env.get("MSG91_WHATSAPP_NUMBER");
    const whatsappTemplate = Deno.env.get("MSG91_WHATSAPP_TOKEN_TEMPLATE_ID");

    if (!authKey || !whatsappNumber || !whatsappTemplate) {
        throw new Error("MSG91 WhatsApp service not fully configured (AUTH_KEY, NUMBER, or TEMPLATE_ID missing)");
    }

    const response = await fetch("https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authkey": authKey
        },
        body: JSON.stringify({
            integrated_number: whatsappNumber,
            content_type: "template",
            payload: {
                to: `91${phone}`,
                type: "template",
                template: {
                    id: whatsappTemplate,
                    language: { policy: "deterministic", code: "en" },
                    components: [
                        {
                            type: "body",
                            parameters: [
                                { type: "text", text: clinicName },
                                { type: "text", text: token.toString() }
                            ]
                        }
                    ]
                }
            }
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`MSG91 API failure: ${errorText}`);
    }

    return await response.json();
}

Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });

    try {
        const supabaseAdmin = createClient(
            Deno.env.get("SUPABASE_URL") ?? "",
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
        );

        // 1. PARSE & VALIDATE REQUEST
        const body = await req.json();
        const { 
            clinic_id, 
            doctor_id, 
            patient_name, 
            phone, 
            token, 
            clinicName,
            message_type = 'walkin_token' 
        } = body;

        if (!clinic_id || !phone || !token) {
            return new Response(JSON.stringify({ error: "clinic_id, phone, and token are required" }), {
                status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
        }

        // 2. FETCH WALLET BALANCE
        const { data: wallet, error: walletError } = await supabaseAdmin
            .from('wallets')
            .select('id, balance')
            .eq('entity_id', clinic_id)
            .eq('entity_type', 'clinic')
            .single();

        if (walletError || !wallet) {
            console.error("[WALLET_ERROR]", walletError);
            return new Response(JSON.stringify({ error: "Clinic wallet not found" }), {
                status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
        }

        // 3. HANDLE ZERO OR INSUFFICIENT BALANCE (Cost is ₹7 per token)
        const MSG_COST = 7;
        if (wallet.balance < MSG_COST) {
            await supabaseAdmin
                .from('whatsapp_message_queue')
                .insert({
                    clinic_id,
                    doctor_id: doctor_id || null,
                    patient_name: patient_name || 'Valued Patient',
                    phone,
                    message_type,
                    payload: { token, clinicName },
                    status: 'queued'
                });

            return new Response(
                JSON.stringify({
                    success: false,
                    queued: true,
                    reason: wallet.balance <= 0 ? 'zero_balance' : 'insufficient_balance',
                    message: 'Message queued. Will send automatically after top up.'
                }),
                { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        // 4. SEND THE WHATSAPP MESSAGE
        let msg91Res;
        try {
            msg91Res = await sendWhatsAppMessage(phone, clinicName || "Aasaanop Clinic", token);
            console.log("WhatsApp request response:", JSON.stringify(msg91Res));
        } catch (sendErr) {
            // 6. HANDLE MSG91 FAILURE
            return new Response(
                JSON.stringify({
                    success: false,
                    queued: false,
                    reason: 'delivery_failed',
                    error: sendErr.message
                }),
                { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        // 5. DEDUCT ON SUCCESS ONLY
        const { data: deductResult, error: deductError } = await supabaseAdmin
            .rpc('deduct_wallet_credit', {
                p_wallet_id: wallet.id,
                p_amount: MSG_COST,
                p_description: `WhatsApp ${message_type} - ${patient_name || phone}`,
                p_clinic_id: clinic_id,
                p_doctor_id: doctor_id || null, // UUID or NULL
                p_patient_name: patient_name || phone,
                p_message_type: message_type
            });

        if (deductError) {
            // Message was sent but deduction failed — log as critical error
            console.error('DEDUCTION_FAILED_AFTER_SEND:', deductError);
        }

        return new Response(
            JSON.stringify({ 
                success: true, 
                message: "WhatsApp notification sent and balance deducted.",
                balance_remaining: deductResult?.new_balance ?? (wallet.balance - MSG_COST),
                details: msg91Res 
            }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );

    } catch (err: any) {
        console.error("[CRITICAL_ERROR]", err.message);
        return new Response(JSON.stringify({ error: err.message }), {
            status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }
});
