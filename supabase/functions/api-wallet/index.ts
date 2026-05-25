import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
import { verifyUser } from "../_shared/auth.ts";

const META_PRICING: Record<string, { cost: number; margin: number }> = {
    "marketing": { cost: 0.81, margin: 0.19 },      // Total ~₹1.00
    "utility": { cost: 0.35, margin: 0.15 },        // Total ~₹0.50
    "authentication": { cost: 0.35, margin: 0.15 }, // Total ~₹0.50
    "service": { cost: 0.35, margin: 0.15 },        // Total ~₹0.50
};

Deno.serve(async (req) => {
    const headers = corsHeaders(req);
    if (req.method === "OPTIONS") return new Response(null, { headers });

    try {
        const supabaseClient = createClient(
            Deno.env.get("SUPABASE_URL") ?? "",
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
        );

        // Unified Authentication
        const user = await verifyUser(req);
        if (!user) return new Response("Unauthorized", { status: 401, headers });

        console.log(`[WALLET_AUTH] Role: ${user.role}, ID: ${user.id}`);

        const role = user.metadata?.role || user.role;
        const clinicId = user.metadata?.clinic_id;
        const hospitalId = user.metadata?.hospital_id;

        if (!['clinic', 'hospital', 'admin'].includes(role)) {
            return new Response("Unauthorized role", { status: 403, headers });
        }

        const { to_phone, template_name, category = "utility", payer_id, payer_type } = await req.json();

        // Security: Ensure the user can only pay for their own entity
        const verifiedPayerId = payer_id || clinicId || hospitalId;
        const verifiedPayerType = payer_type || role;

        if (role !== 'admin' && verifiedPayerId !== (clinicId || hospitalId)) {
            return new Response("Identity mismatch", { status: 403, headers });
        }

        const pricing = META_PRICING[category] || META_PRICING["utility"];
        const totalCost = pricing.cost + pricing.margin;

        // Atomic Check & Deduct using RPC
        const { data: walletData, error: deductError } = await supabaseClient.rpc(
            'adjust_wallet_balance',
            {
                p_entity_id: verifiedPayerId,
                p_entity_type: verifiedPayerType,
                p_amount: -totalCost,
                p_reason: 'whatsapp',
                p_meta_cost: pricing.cost,
                p_meta_data: {
                    to: to_phone,
                    template: template_name,
                    category: category
                }
            }
        );

        if (deductError) {
            console.error("Wallet Deduction Failed:", deductError.message);
            return new Response(JSON.stringify({ error: deductError.message }), {
                status: 402, // Payment Required
                headers: { ...headers, "Content-Type": "application/json" }
            });
        }

        // Send to MSG91/Meta (Simulation for now)
        console.log(`WhatsApp message dispatched to ${to_phone}. Wallet balance: ${walletData.balance}`);

        return new Response(
            JSON.stringify({
                success: true,
                message: "Message dispatched.",
                charged: totalCost,
                balance: walletData.balance
            }),
            { status: 200, headers: { ...headers, "Content-Type": "application/json" } }
        );

    } catch (err: any) {
        return new Response(JSON.stringify({ error: err.message }), {
            status: 500,
            headers: { ...headers, "Content-Type": "application/json" }
        });
    }
});
