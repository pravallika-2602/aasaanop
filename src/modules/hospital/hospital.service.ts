import { supabase } from "@/lib/supabase/client";

export const hospitalService = {
    async getDashboardStats(hospitalId: string) {
        // RPC get_hospital_stats doesn't exist — use inline queries instead
        const bookings = supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('hospital_id', hospitalId);
        const revenue = supabase.from('revenue_logs').select('gross_amount, commission_amount').eq('hospital_id', hospitalId);
        const doctors = supabase.from('hospital_doctors').select('id', { count: 'exact', head: true }).eq('hospital_id', hospitalId).eq('is_active', true);
        const hospital = supabase.from('hospitals').select('is_active, is_marketplace_active').eq('id', hospitalId).maybeSingle();
        return Promise.all([bookings, revenue, doctors, hospital]);
    },

    async getDoctors(hospitalId: string) {
        return supabase.from("hospital_doctors").select("*, doctors(*)").eq("hospital_id", hospitalId);
    },

    async getDepartments(hospitalId: string) {
        return supabase.from("departments").select("*").eq("hospital_id", hospitalId).order('name');
    },

    async createDepartment(department: Record<string, unknown>) {
        return supabase.from("departments").insert(department);
    },

    async updateDepartmentStatus(id: string, isActive: boolean) {
        return supabase.from("departments").update({ is_active: isActive }).eq("id", id);
    },

    async getSlots(entityId: string, type: 'doctor' | 'diagnostic') {
        return supabase.from("slots").select("*").eq("entity_id", entityId).eq("entity_type", type);
    },

    async updateSlot(slotId: string, updates: Record<string, unknown>) {
        return supabase.from("slots").update(updates).eq("id", slotId);
    },

    async getDashboardSummary(hospitalId: string) {
        const bookingsPromise = supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('hospital_id', hospitalId);
        const revenuePromise = supabase.from('revenue_logs').select('gross_amount, commission_amount, net_amount').eq('hospital_id', hospitalId);
        const doctorsPromise = supabase.from('hospital_doctors').select('id', { count: 'exact', head: true }).eq('hospital_id', hospitalId);
        const hospitalPromise = supabase.from('hospitals').select('is_active, is_marketplace_active').eq('id', hospitalId).maybeSingle();

        return Promise.all([bookingsPromise, revenuePromise, doctorsPromise, hospitalPromise]);
    },

    async getPerformanceMetrics(hospitalId: string) {
        return supabase.from('v_hospital_performance')
            .select('*')
            .eq('hospital_id', hospitalId)
            .maybeSingle();
    },

    async getRevenueTrends(hospitalId: string) {
        return supabase.from('v_revenue_trends')
            .select('*')
            .eq('hospital_id', hospitalId)
            .order('month', { ascending: false })
            .limit(6);
    },

    async forecastRevenue(hospitalId: string) {
        return supabase.rpc('forecast_next_month_revenue', {
            p_hospital_id: hospitalId
        });
    }
};
