import { supabase } from "@/lib/supabase/client";

export const supportService = {
    async getTickets(patientId: string) {
        return supabase.from("support_tickets").select("*").eq("patient_id", patientId).order("created_at", { ascending: false });
    },

    async getTicketDetail(id: string) {
        return supabase.from("support_tickets").select("*, ticket_messages(*)").eq("id", id).single();
    },

    async createTicket(ticket: Record<string, unknown>) {
        return supabase.from("support_tickets").insert(ticket).select().single();
    },

    async sendMessage(ticketId: string, message: Record<string, unknown>) {
        return supabase.from("ticket_messages").insert({ ticket_id: ticketId, ...message }).select().single();
    },

    async getMessages(ticketId: string) {
        return supabase.from("ticket_messages").select("*").eq("ticket_id", ticketId).order("created_at");
    }
};
