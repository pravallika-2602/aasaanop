import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

Deno.serve(async (req) => {
    const headers = corsHeaders(req);
    if (req.method === "OPTIONS") return new Response("ok", { headers });

    try {
        const supabaseClient = createClient(
            Deno.env.get("SUPABASE_URL") ?? "",
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
        );

        // Parse request body
        const rawBody = await req.json();
        const base64Response = rawBody.response;

        if (!base64Response) {
            console.error("[PHONEPE_WEBHOOK] Missing response field in payload");
            return new Response(JSON.stringify({ error: "Missing response" }), {
                status: 400,
                headers: { ...headers, "Content-Type": "application/json" }
            });
        }

        // Verify signature (Standard PhonePe X-VERIFY check)
        const verifyHeader = req.headers.get("x-verify");
        const saltKey = Deno.env.get("PHONEPE_SALT_KEY");
        const saltIndex = Deno.env.get("PHONEPE_SALT_INDEX") || "1";

        if (!verifyHeader || !saltKey) {
            console.error("[PHONEPE_WEBHOOK] Missing verification headers/config");
            return new Response(JSON.stringify({ error: "Unauthorized" }), {
                status: 401,
                headers: { ...headers, "Content-Type": "application/json" }
            });
        }

        // Crypto validation for X-VERIFY
        const encoder = new TextEncoder();
        const data = encoder.encode(base64Response + saltKey);
        const hashBuffer = await crypto.subtle.digest("SHA-256", data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        const expectedSignature = `${hashHex}###${saltIndex}`;

        if (verifyHeader !== expectedSignature) {
            console.error("[PHONEPE_WEBHOOK] Invalid X-VERIFY signature");
            return new Response(JSON.stringify({ error: "Invalid signature" }), {
                status: 401,
                headers: { ...headers, "Content-Type": "application/json" }
            });
        }

        // Decode Payload safely
        const decodedString = new TextDecoder().decode(Uint8Array.from(atob(base64Response), c => c.charCodeAt(0)));
        const reqData = JSON.parse(decodedString);

        // Check callback status from gateway
        const { merchantTransactionId, code, amount, paymentInstrument } = reqData;
        const transactionId = merchantTransactionId as string;

        console.log(`[PHONEPE_WEBHOOK] Tx: ${transactionId}, Status: ${code}`);

        const isSuccess = code === 'PAYMENT_SUCCESS' || code === 'SUCCESS';

        // TYPE 1: Wallet Recharge
        if (transactionId.startsWith('RECHARGE_')) {
            if (!isSuccess) {
                console.warn(`[PHONEPE_RECHARGE] Recharge ${transactionId} failed or cancelled.`);
                return new Response("Fail acknowledged", { status: 200, headers });
            }

            // Extract entity info from RECHARGE_ID_TIMESTAMP
            const parts = transactionId.split('_');
            const partialId = parts[1];
            
            // Search wallets. entity_id is a UUID, so we cast it to text for the partial match.
            const { data: wallet, error: walletLookupError } = await supabaseClient
                .from('wallets')
                .select('entity_id, entity_type')
                .filter('entity_id', 'like', `${partialId}%`) // 'like' works on UUID cast to text in Supabase filter
                .maybeSingle();

            if (walletLookupError || !wallet) {
                console.error(`[PHONEPE_RECHARGE_ERROR] Could not resolve wallet for Tx ${transactionId}. Partial ID: ${partialId}`);
                return new Response("Wallet resolution failed", { status: 404, headers });
            }

            // 1. Credit the wallet
            const creditAmount = amount / 100; // Convert paise to INR
            const { error: creditError } = await supabaseClient.rpc('adjust_wallet_balance', {
                p_entity_id: wallet.entity_id,
                p_entity_type: wallet.entity_type,
                p_amount: creditAmount,
                p_reason: 'recharge',
                p_meta_data: { tx_id: transactionId }
            });

            if (creditError) {
                console.error(`[PHONEPE_RECHARGE_ERROR] Wallet credit failed for ${wallet.entity_id}:`, creditError);
                return new Response("Credit failed", { status: 500, headers });
            }

            console.log(`[PHONEPE_RECHARGE_SUCCESS] Credited ₹${creditAmount} to ${wallet.entity_type} ${wallet.entity_id}`);

            // 2. Trigger Queue Processing in api-recharge
            // We pass clinic_id and the received amount to the processor
            supabaseClient.functions.invoke('api-recharge', {
                body: { 
                    action: 'process_queue', 
                    clinic_id: wallet.entity_id,
                    amount_received: creditAmount,
                    success: true 
                }
            }).catch(e => console.error("Queue processor trigger failed:", e));

            return new Response(JSON.stringify({ success: true, type: 'recharge', credited: creditAmount }), { status: 200, headers });
        }

        // TYPE 2: SaaS Subscription
        if (transactionId.startsWith('SAAS_')) {
            return new Response(JSON.stringify({ success: true, type: 'saas' }), { status: 200, headers });
        }

        // TYPE 3: Booking (Legacy/Patient)
        const bookingId = transactionId;
        const { data: existingBooking } = await supabaseClient
            .from('bookings')
            .select('status')
            .eq('id', bookingId)
            .maybeSingle();

        if (existingBooking && existingBooking.status === 'confirmed') {
            console.log(`[PHONEPE_WEBHOOK] Booking ${bookingId} already confirmed. Ignoring replay.`);
            return new Response(JSON.stringify({ success: true, message: "Already processed" }), {
                status: 200, headers: { ...headers, "Content-Type": "application/json" }
            });
        }

        const newStatus = isSuccess ? 'confirmed' : 'payment_failed';

        // STEP 1: Update booking
        const { data: updatedBooking, error: bookingError } = await supabaseClient
            .from('bookings')
            .update({
                status: newStatus,
                payment_ref: paymentInstrument?.uid || merchantTransactionId,
            })
            .eq('id', bookingId)
            .select('id, slot_id, type')
            .maybeSingle();

        if (bookingError || !updatedBooking) {
            console.error(`[PHONEPE_ERROR] Booking ${bookingId} resolution failed:`, bookingError);
            // Return 500 for actual errors to trigger PhonePe retry, 404 only if genuinely not found
            return new Response(JSON.stringify({ error: bookingError ? "Database error" : "Booking not found" }), {
                status: bookingError ? 500 : 404,
                headers: { ...headers, "Content-Type": "application/json" }
            });
        }

        if (newStatus === 'confirmed') {
            // STEP 2: Update slot to booked
            await supabaseClient
                .from('slots')
                .update({ is_booked: true, is_locked: false, locked_by_patient_id: null, lock_expires_at: null })
                .eq('id', updatedBooking.slot_id);

            // STEP 3: Send confirmation (Async)
            supabaseClient.functions.invoke('send-booking-confirmation', {
                body: { bookingId: updatedBooking.id }
            }).catch(e => console.error("Confirmation trigger failed:", e));

            console.log(`[PHONEPE_SUCCESS] Booking ${bookingId} confirmed.`);
        } else {
            // Release slot lock
            await supabaseClient
                .from('slots')
                .update({ is_locked: false, locked_by_patient_id: null, lock_expires_at: null })
                .eq('id', updatedBooking.slot_id);

            console.warn(`[PHONEPE_FAILED] Booking ${bookingId} payment failed.`);
        }

        return new Response(
            JSON.stringify({ success: true, booking_id: updatedBooking.id }),
            { status: 200, headers: { ...headers, "Content-Type": "application/json" } }
        );
    } catch (err: any) {
        console.error("[PHONEPE_CRITICAL]", err.message);
        return new Response(
            JSON.stringify({ error: err.message || "Internal Server Error" }),
            { status: 500, headers: { ...headers, "Content-Type": "application/json" } }
        );
    }
});
