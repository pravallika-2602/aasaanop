import { supabase } from "@/lib/supabase/client";

export const adminService = {
    async getGlobalStats() {
        return supabase.rpc('get_admin_dashboard_stats');
    },

    async getAllHospitals() {
        return supabase.from("hospitals").select("*").order('name');
    },

    async getAllClinics() {
        return supabase.from("clinics").select("*").order('name');
    },

    async getAllDoctors() {
        return supabase.from("doctors").select("*").order('name');
    },

    async getAllCities() {
        return supabase.from("cities").select("*").order('name');
    },

    async getAllDiagnosticCenters() {
        return supabase.from("diagnostic_centers").select("*").order('name');
    },

    async updateEntityStatus(table: 'clinics' | 'doctors' | 'cities' | 'hospitals' | 'diagnostic_centers', id: string, isActive: boolean) {
        return supabase.from(table)
            .update({ is_active: isActive })
            .eq('id', id);
    },

    async getPlatformSettings() {
        return supabase.from("platform_settings").select("*").order('setting_key');
    },

    async updatePlatformSetting(key: string, value: unknown) {
        return supabase.from("platform_settings").update({ setting_value: value }).eq("setting_key", key);
    },

    async updatePlatformSettingById(id: string, value: string) {
        return supabase.from("platform_settings").update({ setting_value: value }).eq("id", id);
    },

    async getAuditLogs() {
        return supabase.from("audit_logs").select("*").order("created_at", { ascending: false });
    },

    async processRefund(bookingId: string) {
        return supabase.rpc('process_booking_refund', { p_booking_id: bookingId });
    },

    async getDisputes() {
        return supabase
            .from('bookings')
            .select(`
                id, patient_id, hospital_id, doctor_id, amount, status, payment_ref, created_at,
                patients(name, phone),
                hospitals(name)
            `)
            .in('status', ['disputed', 'refund_pending', 'confirmed'])
            .order('created_at', { ascending: false })
            .limit(20);
    },

    async denyDispute(bookingId: string) {
        return supabase
            .from('bookings')
            .update({ status: 'confirmed' })
            .eq('id', bookingId);
    },

    async getRevenueLogs() {
        return supabase
            .from('revenue_logs')
            .select(`
                *,
                hospitals(name),
                clinics(name)
            `)
            .order('created_at', { ascending: false })
            .limit(50);
    },

    async getAllWallets() {
        return supabase
            .from('wallets')
            .select(`
                *,
                hospitals(name),
                clinics(name)
            `)
            .order('balance', { ascending: false });
    },

    async adjustWalletBalance(entityId: string, entityType: string, amount: number, reason: string, metaData: Record<string, unknown> | null) {
        return supabase.rpc('adjust_wallet_balance', {
            p_entity_id: entityId,
            p_entity_type: entityType,
            p_amount: amount,
            p_reason: reason,
            p_meta_data: metaData
        });
    },

    async getPayoutLogs() {
        return supabase.from('payout_logs')
            .select(`
                *,
                hospitals(name),
                clinics(name)
            `)
            .order('created_at', { ascending: false });
    },

    async generateMonthlyPayouts(year: number, month: number) {
        return supabase.rpc('generate_monthly_payouts', {
            p_year: year,
            p_month: month
        });
    },

    async markPayoutAsPaid(id: string, ref: string) {
        return supabase.from('payout_logs')
            .update({
                status: 'paid',
                payment_ref: ref,
                processed_at: new Date().toISOString()
            })
            .eq('id', id);
    },

    async getCityHeatmap() {
        return supabase.from('v_admin_city_heatmap')
            .select('*')
            .order('booking_volume', { ascending: false });
    },

    // ─── SUBSCRIPTIONS ───────────────────────────────────────────────────────
    async getSubscriptionPlans() {
        return supabase.from('subscription_plans').select('*').order('price');
    },

    async createSubscriptionPlan(plan: Record<string, unknown>) {
        return supabase.from('subscription_plans').insert(plan).select().single();
    },

    async updateSubscriptionPlan(id: string, updates: Record<string, unknown>) {
        return supabase.from('subscription_plans').update(updates).eq('id', id).select().single();
    },

    async deleteSubscriptionPlan(id: string) {
        return supabase.from('subscription_plans').delete().eq('id', id);
    },

    async getAllSubscriptions() {
        return supabase.from('subscriptions')
            .select(`*, hospitals(name), clinics(name), subscription_plans(name, price, duration_days)`)
            .order('created_at', { ascending: false });
    },

    async cancelSubscription(id: string) {
        return supabase.from('subscriptions').update({
            status: 'cancelled',
            cancelled_at: new Date().toISOString()
        }).eq('id', id);
    },

    async extendSubscription(id: string, extraDays: number) {
        return supabase.rpc('extend_subscription', { p_subscription_id: id, p_extra_days: extraDays });
    },

    // ─── PATIENTS ──────────────────────────────────────────────────────────
    async getAllPatients(search?: string) {
        const query = supabase.from('patients').select('*').order('created_at', { ascending: false });
        if (search) {
            return query.or(`name.ilike.%${search}%,phone.ilike.%${search}%`);
        }
        return query;
    },

    async updatePatientStatus(id: string, isActive: boolean) {
        return supabase.from('patients').update({ is_active: isActive }).eq('id', id);
    },

    async getPatientBookings(patientId: string) {
        return supabase.from('bookings')
            .select(`*, hospitals(name), doctors(name), slots(date, time)`)
            .eq('patient_id', patientId)
            .order('created_at', { ascending: false });
    },

    // ─── DOCTORS VERIFICATION ────────────────────────────────────────────────
    async getDoctorsPendingVerification() {
        return supabase.from('doctors')
            .select(`*, hospitals(name)`)
            .eq('is_verified', false)
            .order('created_at', { ascending: false });
    },

    async verifyDoctor(id: string, verified: boolean) {
        return supabase.from('doctors').update({ is_verified: verified }).eq('id', id);
    },

    // ─── BOOKINGS OVERRIDE ───────────────────────────────────────────────────
    async getAllBookings(filters?: { status?: string; date?: string }) {
        let q = supabase.from('bookings')
            .select(`*, patients(name, phone), hospitals(name), doctors(name), slots(date, time)`)
            .order('created_at', { ascending: false })
            .limit(100);
        if (filters?.status) q = q.eq('status', filters.status);
        return q;
    },

    async overrideBookingStatus(id: string, status: string, note?: string) {
        return supabase.from('bookings').update({
            status,
            admin_note: note
        }).eq('id', id);
    },

    // ─── MARKETPLACE TOGGLE ──────────────────────────────────────────────────
    async toggleMarketplaceAccess(table: 'hospitals' | 'clinics' | 'diagnostic_centers', id: string, isActive: boolean) {
        return supabase.from(table).update({ is_marketplace_active: isActive }).eq('id', id);
    },

    // ─── SUPPORT TICKETS ─────────────────────────────────────────────────────
    async getAllSupportTickets() {
        return supabase.from('support_tickets')
            .select(`*, patients(name, phone)`)
            .order('created_at', { ascending: false });
    },

    async resolveSupportTicket(id: string, resolution: string) {
        return supabase.from('support_tickets').update({
            status: 'resolved',
            admin_response: resolution,
            resolved_at: new Date().toISOString()
        }).eq('id', id);
    },
};
