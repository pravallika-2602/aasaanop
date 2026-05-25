import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
    if (req.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
    }

    try {
        const supabase = createClient(
            Deno.env.get("SUPABASE_URL")!,
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
        );

        const { type, patient_phone, patient_name, source_name, hospital_id, file_path } = await req.json();

        console.log(`Notifying ${patient_name} about new ${type} from ${source_name}`);

        // 1. Formulate Message
        const platformUrl = Deno.env.get("PLATFORM_URL") || "https://aasaanop.com";
        const message = `Hello ${patient_name || 'Guest'},\n\nYour ${type} from ${source_name} is now available in your Aasaanop account.\n\nYou can view it here: ${platformUrl}/reports/${file_path}\n\nStay healthy!`;

        // 2. Perform Wallet Deduction (Meta Service Category)
        // We assume the hospital/clinic pays for these notifications
        if (hospital_id) {
            const { error: walletError } = await supabase.functions.invoke('api-wallet', {
                body: {
                    action: 'debit',
                    entity_id: hospital_id,
                    entity_type: 'hospital',
                    category: 'service', // Meta Service category
                    description: `Report Notification: ${type}`
                }
            });

            if (walletError) {
                console.error("Wallet deduction failed, but proceeding with notification:", walletError);
            }
        }

        // 3. Real MSG91 WhatsApp Trigger
        const authKey = Deno.env.get("MSG91_AUTH_KEY");
        const whatsappNumber = Deno.env.get("MSG91_WHATSAPP_NUMBER");
        const reportTemplate = Deno.env.get("MSG91_WHATSAPP_REPORT_TEMPLATE_ID");

        if (authKey && whatsappNumber && reportTemplate && patient_phone) {
            await fetch("https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/", {
                method: "POST",
                headers: { "Content-Type": "application/json", "Authkey": authKey },
                body: JSON.stringify({
                    integrated_number: whatsappNumber,
                    content_type: "template",
                    payload: {
                        to: `91${patient_phone}`,
                        type: "template",
                        template: {
                            id: reportTemplate,
                            language: { policy: "deterministic", code: "en" },
                            components: [
                                {
                                    type: "body",
                                    parameters: [
                                        { type: "text", text: patient_name || 'Guest' },
                                        { type: "text", text: type },
                                        { type: "text", text: source_name },
                                        { type: "text", text: `${platformUrl}/reports/${file_path}` }
                                    ]
                                }
                            ]
                        }
                    }
                })
            });
            console.log("Report notification sent via MSG91 WhatsApp");
        } else {
            console.warn("Notification skipped: MSG91 not configured or phone missing", { authKey: !!authKey, phone: !!patient_phone });
        }

        return new Response(JSON.stringify({ success: true, message: "Notification queued" }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 200,
        });

    } catch (err: any) {
        console.error("Notify Error:", err.message);
        return new Response(JSON.stringify({ error: err.message }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 500,
        });
    }
});
