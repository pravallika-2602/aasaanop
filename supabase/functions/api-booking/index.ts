import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
import { initiatePhonePePayment } from "../_shared/phonepe.ts";
import { verifyUser } from "../_shared/auth.ts";

Deno.serve(async (req) => {
    const headers = corsHeaders(req);
    if (req.method === "OPTIONS") return new Response(null, { headers });

    try {
        const supabaseAdmin = createClient(
            Deno.env.get("SUPABASE_URL") ?? "",
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
        );

        // 1. JWT Authentication (Unified Identity)
        const user = await verifyUser(req);
        if (!user) {
            return new Response(JSON.stringify({ error: "Unauthorized" }), {
                status: 401,
                headers: { ...headers, "Content-Type": "application/json" }
            });
        }

        const patientId = user.id;
        console.log(`[BOOKING_AUTH] Role: ${user.role}, ID: ${patientId}`);

        // 2. Extract & Validate Parameters
        const {
            doctorId,
            slotId, // Prefer explicit slotId from frontend
            slotTime,
            slotDate,
            hospitalId,
            diagnosticCenterId,
            diagnosticServiceId,
            isHomeCollection = false,
            type = "op"
        } = await req.json();

        console.log(`[BOOKING_ATTEMPT] Patient: ${patientId}, Slot: ${slotId || doctorId}, Date: ${slotDate}`);

        // 3. Resolve & Enforce Slot & Subscription Status
        let targetSlotId = slotId;
        let finalBookingAmount = 500; // Sensible default for OP consultation
        let facility;
        let finalHospitalId = hospitalId;
        let finalDiagnosticCenterId = diagnosticCenterId;
        let finalDoctorId = type === 'op' ? doctorId : null;

        try {
            // Resolve Slot if not provided directly
            if (!targetSlotId) {
                const { data: slot, error: fetchError } = await (supabaseAdmin.from('slots' as any) as any)
                    .select('id')
                    .eq('entity_id', doctorId)
                    .eq('date', slotDate)
                    .eq('time', slotTime)
                    .maybeSingle();

                if (fetchError || !slot) throw new Error("Desired slot is no longer available.");
                targetSlotId = slot.id;
            }

            // 4. ATOMIC CONCURRENCY LOCK (Prevent Double-Booking)
            const { data: lockResult, error: lockError } = await (supabaseAdmin as any).rpc('lock_slot_atomically', {
                p_slot_id: targetSlotId,
                p_patient_id: patientId,
                p_expires_in_minutes: 10
            });

            if (lockError || !lockResult?.success) {
                console.warn(`[CONTENTION] Slot: ${targetSlotId}, Error: ${lockError?.message || lockResult?.error}`);
                throw new Error(lockResult?.error || "Slot is being held by another user. Please try again.");
            }

            // 5. ENFORCE MARKETPLACE ACCESS (Subscription Check)
            // Fetch detailed entity info and pricing AFTER securing the lock
            const { data: slotData, error: slotFetchErr } = await (supabaseAdmin.from('slots' as any) as any)
                .select('id, entity_type, entity_id')
                .eq('id', targetSlotId)
                .single();

            if (slotFetchErr || !slotData) throw new Error("Could not verify slot integrity.");

            finalDoctorId = type === 'op' ? (doctorId || slotData.entity_id) : null;

            // 6. RESOLVE PRICING & FACILITY (OP vs Diagnostic)
            if (slotData.entity_type === 'doctor') {
                const { data: doc, error: docErr } = await (supabaseAdmin.from('doctors' as any) as any)
                    .select('hospital_id, consultation_fee, hospitals(is_marketplace_active, is_active)')
                    .eq('id', slotData.entity_id)
                    .maybeSingle();

                if (docErr) throw docErr;
                facility = doc?.hospitals;
                finalHospitalId = doc?.hospital_id || hospitalId;
                finalBookingAmount = doc?.consultation_fee || 500;
            } else if (slotData.entity_type === 'scan' || slotData.entity_type === 'lab' || diagnosticServiceId) {
                const { data: svc, error: svcErr } = await (supabaseAdmin.from('diagnostic_services' as any) as any)
                    .select('price, center_id, diagnostic_centers(is_marketplace_active, is_active)')
                    .eq('id', diagnosticServiceId || slotData.entity_id)
                    .maybeSingle();

                if (svcErr) throw svcErr;
                facility = svc?.diagnostic_centers;
                finalDiagnosticCenterId = svc?.center_id || diagnosticCenterId;
                finalBookingAmount = svc?.price || 500;
                // For diagnostic, hospital_id is optional but we can try to find if it belongs to one
                if (!finalHospitalId && facility?.id) {
                    // Logic to see if center is inside a hospital could be added here
                }
            }

            if (facility && (!facility.is_active || !facility.is_marketplace_active)) {
                throw new Error("Facility is not accepting bookings at the moment. Subscription may have expired.");
            }

        } catch (phaseErr: any) {
            console.error(`[PHASE_FAILURE] Slot: ${targetSlotId}, Msg: ${phaseErr.message}`);
            // Note: If we fail here, the lock will naturally expire in 10 mins or we can unlock it.
            throw phaseErr;
        }

        // 7. ATOMIC BOOKING CREATION
        const { data: booking, error: bookingErr } = await supabaseAdmin
            .from('bookings')
            .insert({
                patient_id: patientId,
                type: type,
                slot_id: targetSlotId,
                hospital_id: finalHospitalId,
                diagnostic_center_id: finalDiagnosticCenterId,
                diagnostic_service_id: diagnosticServiceId,
                is_home_collection: isHomeCollection,
                doctor_id: finalDoctorId,
                status: 'pending',
                amount: finalBookingAmount
            })
            .select('id')
            .single();

        if (bookingErr) throw bookingErr;

        console.log(`[BOOKING_GEN] ID: ${booking.id}, Amount: ${finalBookingAmount}`);

        // 8. INITIATE REAL PAYMENT (PhonePe)
        const paymentUrl = await initiatePhonePePayment(booking.id, finalBookingAmount, patientId);

        return new Response(JSON.stringify({
            success: true,
            booking_id: booking.id,
            payment_url: paymentUrl,
            amount: finalBookingAmount
        }), {
            status: 200,
            headers: { ...headers, "Content-Type": "application/json" }
        });

    } catch (err: any) {
        console.error(`[CRITICAL_GATEWAY_ERROR] msg: ${err.message}`);
        return new Response(JSON.stringify({ error: err.message || "Internal Server Error" }), {
            status: 500,
            headers: { ...headers, "Content-Type": "application/json" }
        });
    }
});
