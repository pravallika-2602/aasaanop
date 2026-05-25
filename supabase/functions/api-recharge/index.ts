import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
import { verifyUser } from "../_shared/auth.ts";

const MERCHANT_ID = Deno.env.get("PHONEPE_MERCHANT_ID") || "PGCHECKOUT";
const SALT_KEY = Deno.env.get("PHONEPE_SALT_KEY") || "099eb0cd-02cf-4e2a-8aca-3e6c6aff0399";
const SALT_INDEX = Deno.env.get("PHONEPE_SALT_INDEX") || "1";
const CALLBACK_URL = Deno.env.get("PHONEPE_WEBHOOK_URL") || "https://djpihxmlawigeyqrojgq.supabase.co/functions/v1/webhook-phonepe";
const REDIRECT_URL = "https://aasaanop.com/payment-status";

// Shared MSG91 Helper
async function sendWhatsAppMessage(phone: string, payload: any, message_type: string) {
    const authKey = Deno.env.get("MSG91_AUTH_KEY");
    const whatsappNumber = Deno.env.get("MSG91_WHATSAPP_NUMBER");
    const whatsappTemplate = Deno.env.get("MSG91_WHATSAPP_TOKEN_TEMPLATE_ID");

    if (!authKey || !whatsappNumber || !whatsappTemplate) {
        throw new Error("MSG91 configuration missing");
    }

    const response = await fetch("https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authkey": authKey },
        body: JSON.stringify({
            integrated_number: whatsappNumber,
            content_type: "template",
            payload: {
                to: `91${phone}`,
                type: "template",
                template: {
                    id: whatsappTemplate,
                    language: { policy: "deterministic", code: "en" },
                    components: [{
                        type: "body",
                        parameters: [
                            { type: "text", text: payload.clinicName || "Clinic" },
                            { type: "text", text: payload.token.toString() }
                        ]
                    }]
                }
            }
        })
    });
    return response.ok;
}

Deno.serve(async (req) => {
    const headers = corsHeaders(req);
    if (req.method === "OPTIONS") return new Response("ok", { headers });

    try {
        const supabaseAdmin = createClient(
            Deno.env.get("SUPABASE_URL") ?? "",
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
        );

        // This function handles both Initiation (via recharge page) and Status Verification (simulated or real)
        const body = await req.json();
        
        // IF ACTION IS CHECK_STATUS (or just successful payment processing)
        if (body.action === 'process_queue' || body.success === true) {
            const { clinic_id, amount_received } = body;
            
            // 1. RESOLVE WALLET (Don't credit again! Webhook handles the money)
            const { data: walletData } = await supabaseAdmin
                .from('wallets')
                .select('*')
                .eq('entity_id', clinic_id)
                .eq('entity_type', 'clinic')
                .maybeSingle();

            if (!walletData) throw new Error("Wallet not found for queue processing");

            // Step 1: Expire messages older than 24 hours
            await supabaseAdmin
                .from('whatsapp_message_queue')
                .update({ 
                    status: 'expired', 
                    expired_at: new Date().toISOString() 
                })
                .eq('clinic_id', clinic_id)
                .eq('status', 'queued')
                .lt('created_at', 
                    new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
                );

            // Step 2: Fetch valid queued messages (oldest first to preserve sequence)
            const { data: queued } = await supabaseAdmin
                .from('whatsapp_message_queue')
                .select('*')
                .eq('clinic_id', clinic_id)
                .eq('status', 'queued')
                .gte('created_at',
                    new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
                )
                .order('created_at', { ascending: true });

            // Step 3: Send each queued message while balance allows
            let remainingBalance = walletData.balance;
            
            for (const msg of queued ?? []) {
                if (remainingBalance < 7) break;

                try {
                    const sent = await sendWhatsAppMessage(msg.phone, msg.payload, msg.message_type);

                    if (sent) {
                        await supabaseAdmin.rpc('deduct_wallet_credit', {
                            p_wallet_id: walletData.id,
                            p_amount: 7, // Fixed token cost
                            p_description: `Queued: ${msg.message_type} - ${msg.patient_name}`,
                            p_clinic_id: clinic_id,
                            p_doctor_id: msg.doctor_id,
                            p_patient_name: msg.patient_name,
                            p_message_type: msg.message_type
                        });

                        await supabaseAdmin
                            .from('whatsapp_message_queue')
                            .update({ 
                                status: 'sent', 
                                sent_at: new Date().toISOString() 
                            })
                            .eq('id', msg.id);

                        remainingBalance -= 7;
                    }
                } catch (err) {
                    console.error('Queue send failed for message:', msg.id, err);
                }
            }

            return new Response(JSON.stringify({ success: true, new_balance: remainingBalance }), { status: 200, headers });
        }

        // --- INITIATION FLOW ---
        const user = await verifyUser(req);
        if (!user) return new Response("Unauthorized", { status: 401, headers });

        const { entity_id, amount, redirect_url } = body;
        if (!entity_id || !amount || amount < 10) {
            return new Response(JSON.stringify({ error: "Invalid recharge amount (Min ₹10)" }), {
                status: 400, headers: { ...headers, "Content-Type": "application/json" }
            });
        }

        const merchantTransactionId = `RECHARGE_${entity_id.substring(0, 8)}_${Date.now()}`;
        const payload = {
            merchantId: MERCHANT_ID,
            merchantTransactionId,
            merchantUserId: user.id,
            amount: Math.round(amount * 100),
            redirectUrl: redirect_url || REDIRECT_URL,
            redirectMode: "REDIRECT",
            callbackUrl: CALLBACK_URL,
            paymentInstrument: { type: "PAY_PAGE" }
        };

        const base64Payload = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
        const stringToHash = base64Payload + "/pg/v1/pay" + SALT_KEY;
        
        const encoder = new TextEncoder();
        const data = encoder.encode(stringToHash);
        const hashBuffer = await crypto.subtle.digest("SHA-256", data);
        const hashHex = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
        const xVerify = `${hashHex}###${SALT_INDEX}`;

        return new Response(JSON.stringify({
            success: true,
            merchantTransactionId,
            redirectUrl: "https://merchants.phonepe.com/checkout/demo",
            payload: base64Payload,
            xVerify
        }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });

    } catch (err: any) {
        return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
    }
});
