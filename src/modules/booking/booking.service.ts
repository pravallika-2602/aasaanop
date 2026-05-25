import { supabase } from "@/lib/supabase/client";

export const bookingService = {
    async getDoctor(id: string) {
        const { data, error } = await supabase.from("doctors").select("*").eq("id", id).single();
        if (error) throw error;
        return data;
    },

    async getHospital(id: string) {
        const { data, error } = await supabase.from("hospitals").select("*").eq("id", id).single();
        if (error) throw error;
        return data;
    },

    async getAvailableSlots(entityId: string, date: string) {
        const { data, error } = await supabase
            .from("slots")
            .select("*")
            .eq("entity_id", entityId)
            .eq("date", date)
            .eq("is_booked", false);
        if (error) throw error;
        return data || [];
    },

    async validateCoupon(code: string) {
        const { data, error } = await supabase
            .from("coupons")
            .select("*")
            .eq("code", code.toUpperCase())
            .eq("is_active", true)
            .single();
        if (error) throw error;
        return data;
    },

    async createBooking(params: {
        doctorId: string | null;
        hospitalId: string;
        type: string;
        slotDate: string;
        slotTime: string;
        chiefComplaint: string;
        amount: number;
    }) {
        const { data, error } = await supabase.functions.invoke("api-booking", {
            body: params
        });
        if (error || !data?.success) throw new Error(data?.error || "Booking failed");
        return data;
    },

    async getPatientBookings(patientId: string) {
        const { data, error } = await supabase
            .from("bookings")
            .select(`
                *,
                hospitals(name, address),
                doctors(name, specialty),
                slots(date, time)
            `)
            .eq("patient_id", patientId)
            .order("created_at", { ascending: false });
        if (error) throw error;
        return data || [];
    },

    async sendBookingConfirmation(bookingId: string) {
        return supabase.functions.invoke("send-booking-confirmation", {
            body: { bookingId }
        });
    },

    async getBookingById(bookingId: string, patientId: string) {
        return supabase.from("bookings").select("*").eq("id", bookingId).eq("patient_id", patientId).single();
    },

    async cancelBooking(bookingId: string, reason: string) {
        return supabase
            .from("bookings")
            .update({ status: "cancelled", cancellation_reason: reason })
            .eq("id", bookingId);
    },

    async lockSlot(slotId: string, patientId: string) {
        return supabase.from("slots").update({
            is_locked: true,
            locked_by_patient_id: patientId,
            lock_expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        }).eq("id", slotId).eq("is_locked", false);
    },

    async releaseSlot(slotId: string) {
        return supabase.from("slots").update({
            is_locked: false,
            is_booked: false,
            locked_by_patient_id: null,
            lock_expires_at: null
        }).eq("id", slotId);
    },

    async updateBookingSlot(bookingId: string, slotId: string) {
        return supabase.from("bookings")
            .update({ slot_id: slotId })
            .eq("id", bookingId);
    },

    async markSlotAsBooked(slotId: string) {
        return supabase.from("slots").update({
            is_booked: true,
            is_locked: false,
            lock_expires_at: null
        }).eq("id", slotId);
    }
};
