import { supabase } from "@/lib/supabase/client";
import type { Database, Json } from "@/lib/supabase/types";

interface QueueInsert {
    clinic_id: string;
    patient_name: string;
    patient_phone: string;
}

interface PrescriptionInsert {
    uploaded_by_clinic_id: string;
    file_url: string;
    report_type: string;
    notes: string;
}

interface SubscriptionUpsert {
    clinic_id: string;
    auto_renew: boolean;
}

export interface AppointmentEntry {
    id: string;
    source: 'walkin' | 'marketplace';
    token: string;
    token_number: number;
    patient_name: string;
    patient_phone: string;
    doctor_id: string;
    doctor_name: string;
    appointment_time: string;
    status: string;
    fee: number;
    payment_mode: string;
    wait_minutes: number;
}

export interface FollowUp {
    id: string;
    clinic_id: string;
    doctor_id: string;
    doctor_name: string;
    patient_name: string;
    patient_phone: string;
    source: 'marketplace' | 'walkin';
    follow_up_date: string;
    notes: string | null;
    status: 'pending' | 'attended' | 'missed' | 'rescheduled';
    created_at: string;
}

export interface Prescription {
    id: string;
    patient_name: string;
    patient_phone?: string;
    doctor_name: string;
    issued_at: string;
    medicines: Array<{
        name: string;
        dosage: string;
        frequency: string;
        duration: string;
        instructions?: string;
    }>;
    notes?: string;
    file_url?: string;
}

export interface DailyBreakdown {
    date: string;
    walkin_patients: number;
    walkin_revenue: number;
    marketplace_patients: number;
    marketplace_revenue: number;
    cancellations: number;
    no_shows: number;
}

export interface DoctorBreakdown {
    doctor_id: string;
    doctor_name: string;
    walkin_patients: number;
    walkin_revenue: number;
    marketplace_patients: number;
    marketplace_revenue: number;
}

export interface Transaction {
    id: string;
    patient_name: string;
    doctor_name: string;
    date: string;
    fee: number;
    payment_mode?: string;
    token?: string;
    gateway_deduction?: number;
    net_payout?: number;
    status: string;
}

export interface RevenueReport {
    total_patients: number;
    total_walkin_revenue: number;
    total_marketplace_revenue: number;
    total_cancellations: number;
    total_no_shows: number;
    daily_breakdown: DailyBreakdown[];
    doctor_breakdown: DoctorBreakdown[];
    walkin_transactions: Transaction[];
    marketplace_transactions: Transaction[];
}

export interface Patient {
    id: string;
    clinic_id: string;
    full_name: string;
    phone: string;
    email?: string;
    age?: number;
    gender?: string;
    source: string;
    tags: string[];
    notes?: string;
    last_visit_date: string;
    total_visits: number;
    created_at: string;
    imported_at?: string;
}

export interface WhatsAppConversation {
    id: string;
    clinic_id: string;
    patient_id?: string;
    patient_phone: string;
    patient_name?: string;
    last_message?: string;
    last_message_at?: string;
    unread_count: number;
    created_at: string;
    updated_at: string;
}

export interface WhatsAppMessage {
    id: string;
    conversation_id: string;
    direction: 'inbound' | 'outbound';
    content: string;
    media_url?: string;
    twilio_sid?: string;
    status: string;
    created_at: string;
}

export interface DashboardStats {
    today_total: number;
    today_walkin: number;
    today_marketplace: number;
    today_completed: number;
    today_no_show: number;
    today_waiting: number;
    wallet_balance: number;
    week_revenue_walkin: number;
    week_revenue_marketplace: number;
    daily_counts: Array<{
        date: string;
        walkin: number;
        marketplace: number;
    }>;
}

export const clinicService = {
    async getQueue(clinicId: string) {
        return supabase.from('clinic_queues')
            .select('*')
            .eq('clinic_id', clinicId)
            .order('created_at', { ascending: true });
    },

    /**
     * enrollPatient (Atomic Implementation)
     * Replaces client-side token generation with a server-side RPC to prevent duplicates.
     */
    
    async enrollPatient(params: {
    clinic_id: string;
    patient_name: string;
    patient_phone: string;
    doctor_id?: string;
    age?: number;
    gender?: string;
    payment_mode?: string;
    consultation_fee?: number;
})
{
        const { data, error } = await supabase.rpc('enroll_walkin_patient', {
            p_clinic_id: params.clinic_id,
            p_doctor_id: params.doctor_id || null,
            p_name: params.patient_name,
            p_phone: params.patient_phone,
            p_age: params.age || null,
            p_gender: params.gender || null,
            p_payment_mode: params.payment_mode || null,
            p_consultation_fee: params.consultation_fee || null
        });

        if (error) return { data: null, error };

        // Return the first row (the function returns a table)
        return { data: data[0], error: null };
    },

    async updateQueueStatus(id: string, status: string) {
        return supabase.from('clinic_queues')
            .update({ status })
            .eq('id', id);
    },

    async sendWhatsAppToken(phone: string, token: string | number, clinicName: string) {
        return supabase.functions.invoke("send-whatsapp-token", {
            body: { phone, token, clinicName }
        });
    },

    /**
     * getDashboardStats
     * Fetches comprehensive clinic telemetry using a specialized RPC.
     */
    async getDashboardStats(clinicId: string): Promise<DashboardStats> {
        const { data, error } = await supabase.rpc('get_clinic_dashboard_stats', {
            p_clinic_id: clinicId
        });

        if (error) throw error;
        return data as DashboardStats;
    },

    /**
     * checkPatientToday
     * Detects existing walk-ins or marketplace bookings for the same phone number today.
     * Also fetches user profiles for auto-filling form data.
     */
    async checkPatientToday(clinicId: string, phone: string) {
        const today = new Date().toISOString().split('T')[0];
        const startOfToday = `${today}T00:00:00+05:30`;
        const endOfToday = `${today}T23:59:59+05:30`;

        // Check walk-in queue
        const { data: queueMatch } = await supabase
            .from('clinic_queues')
            .select('id, patient_name, token_number, token_prefix, status, doctor_id')
            .eq('clinic_id', clinicId)
            .eq('patient_phone', phone)
            .gte('created_at', startOfToday)
            .lte('created_at', endOfToday)
            .maybeSingle();

        // Check marketplace bookings (joining with patients table for phone lookup)
        const { data: bookingMatch } = await supabase
            .from('bookings')
            .select(`
                id,
                appointment_time,
                status,
                doctor_id,
                doctors ( name ),
                patients!inner ( full_name, phone )
            `)
            .eq('hospital_id', clinicId)
            .eq('patients.phone', phone)
            .gte('appointment_time', startOfToday)
            .lte('appointment_time', endOfToday)
            .maybeSingle();

        // Check for existing patient profile for auto-fill
        const { data: profile } = await supabase
            .from('profiles')
            .select('full_name, age, gender')
            .eq('phone', phone)
            .maybeSingle();

        return { 
            queueMatch: queueMatch ? { ...queueMatch, name: queueMatch.patient_name } : null, 
            bookingMatch: bookingMatch ? {
                ...bookingMatch,
                patient_name: (bookingMatch.patients as any)?.full_name
            } : null, 
            profile 
        };
    },

    /**
     * linkWalkinToBooking
     * Marks a marketplace booking as 'arrived' when they show up at the clinic.
     */
    async linkWalkinToBooking(bookingId: string) {
        const { error } = await supabase
            .from('bookings')
            .update({ status: 'arrived' })
            .eq('id', bookingId);
        
        if (error) throw error;
    },

    async uploadPrescriptionFile(file: File, clinicId: string) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `prescriptions/${clinicId}/${fileName}`;

        const { error: uploadError } = await supabase.storage
            .from('medical-reports')
            .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
            .from('medical-reports')
            .getPublicUrl(filePath);

        return publicUrl;
    },

    async createPrescriptionRecord(data: PrescriptionInsert) {
        return supabase.from('medical_reports')
            .insert(data)
            .select()
            .single();
    },

    async getSubscription(clinicId: string) {
        return supabase.from('clinic_subscriptions')
            .select('*')
            .eq('clinic_id', clinicId)
            .single();
    },

    async updateSubscriptionAutoRenew(clinicId: string, autoRenew: boolean) {
        const payload: SubscriptionUpsert = { clinic_id: clinicId, auto_renew: autoRenew };
        return supabase.from('clinic_subscriptions')
            .upsert(payload, { onConflict: 'clinic_id' });
    },

    /**
     * Subscription & Marketplace Controls
     */
    async initiateRecharge(clinicId: string, amount: number) {
        const { data, error } = await supabase.functions.invoke('api-recharge', {
            body: {
                entity_id: clinicId,
                amount,
                redirect_url: `${window.location.origin}/clinic/wallet`
            }
        });

        if (error) throw error;
        return data as { payment_url: string; order_id: string; redirectUrl?: string };
    },

    async toggleMarketplaceVisibility(doctorId: string, visible: boolean) {
        const { error } = await supabase
            .from('doctors')
            .update({ 
                marketplace_visible: visible,
                updated_at: new Date().toISOString()
            })
            .eq('id', doctorId);
        
        if (error) throw error;
    },

    async getDoctorSubscriptionStatus(clinicId: string) {
        const { data, error } = await supabase
            .from('clinic_subscriptions')
            .select(`
                id,
                status,
                expires_at,
                current_period_end,
                auto_renew,
                doctor_id,
                doctors (
                    id,
                    name,
                    marketplace_visible
                )
            `)
            .eq('clinic_id', clinicId);
        
        if (error) throw error;
        return data;
    },

    async getWalletBalance(clinicId: string) {
        // Fetch balance
        const { data: wallet, error } = await supabase
            .from('wallets')
            .select('balance')
            .eq('entity_id', clinicId)
            .eq('entity_type', 'clinic')
            .maybeSingle();

        if (error) throw error;

        // Fetch queued messages count
        const { count: queuedCount, error: queueError } = await supabase
            .from('whatsapp_message_queue')
            .select('*', { count: 'exact', head: true })
            .eq('clinic_id', clinicId)
            .eq('status', 'queued');

        if (queueError) console.error("Error fetching queue count:", queueError);

        return {
            balance: wallet?.balance || 0,
            queuedCount: queuedCount || 0
        };
    },

    async getWalletTransactions(clinicId: string) {
        // First get wallet ID
        const { data: wallet } = await this.getWalletBalance(clinicId);
        if (!wallet) return { data: [], error: null };

        // Then get transactions for that wallet
        return supabase.from('wallet_transactions')
            .select('*, wallets!inner(entity_id)')
            .eq('wallets.entity_id', clinicId)
            .order('created_at', { ascending: false });
    },

    /**
     * Unified Appointment Board Methods
     */
    async getTodaysAppointments(clinicId: string): Promise<AppointmentEntry[]> {
        const { data, error } = await supabase.rpc('get_todays_appointments', {
            p_clinic_id: clinicId
        });

        if (error) throw error;
        return data as AppointmentEntry[];
    },

    async updateAppointmentStatus(source: 'walkin' | 'marketplace', id: string, status: string) {
        const table = source === 'walkin' ? 'clinic_queues' : 'bookings';
        const { error } = await supabase
            .from(table)
            .update({ status })
            .eq('id', id);
        
        if (error) throw error;
    },

    async getLinkedDoctors(clinicId: string) {
        const { data, error } = await supabase
            .from('clinic_doctors')
            .select(`
                doctor_id,
                doctors (
                    id,
                    name,
                    specialty
                )
            `)
            .eq('clinic_id', clinicId)
            .eq('is_active', true);
        
        if (error) throw error;
        return data.map(d => d.doctors);
    },

    async getWalletAlerts(clinicId: string) {
        // Simple alert if balance is below threshold (e.g. ₹100 for messages)
        const { balance } = await this.getWalletBalance(clinicId);
        return balance < 100;
    },

    // -- FOLLOW-UP METHODS --

    async getFollowUps(
        clinicId: string,
        filters?: {
            doctorId?: string;
            dateFrom?: string;
            dateTo?: string;
            status?: string;
        }
    ): Promise<FollowUp[]> {
        let query = supabase
            .from('follow_ups')
            .select(`
                *,
                doctors(name)
            `)
            .eq('clinic_id', clinicId)
            .order('follow_up_date', { ascending: true });

        if (filters?.doctorId && filters.doctorId !== 'all') 
            query = query.eq('doctor_id', filters.doctorId);
        if (filters?.dateFrom) 
            query = query.gte('follow_up_date', filters.dateFrom);
        if (filters?.dateTo) 
            query = query.lte('follow_up_date', filters.dateTo);
        if (filters?.status && filters.status !== 'all') 
            query = query.eq('status', filters.status);

        const { data, error } = await query;
        if (error) throw error;
        return (data ?? []).map(f => ({
            ...f,
            doctor_name: f.doctors?.name ?? 'Unknown'
        }));
    },

    async addFollowUp(payload: {
        clinicId: string;
        doctorId: string;
        patientName: string;
        patientPhone: string;
        source: 'marketplace' | 'walkin';
        followUpDate: string;
        notes?: string;
        bookingId?: string;
        queueId?: string;
    }): Promise<FollowUp> {
        const { data, error } = await supabase
            .from('follow_ups')
            .insert({
                clinic_id: payload.clinicId,
                doctor_id: payload.doctorId,
                patient_name: payload.patientName,
                patient_phone: payload.patientPhone,
                source: payload.source,
                follow_up_date: payload.followUpDate,
                notes: payload.notes ?? null,
                booking_id: payload.bookingId ?? null,
                queue_id: payload.queueId ?? null,
                status: 'pending'
            })
            .select(`*, doctors(name)`)
            .single();

        if (error || !data) throw error || new Error('No data returned');
        return { ...(data as any), doctor_name: (data as any).doctors?.name ?? '' };
    },

    async updateFollowUpStatus(
        id: string,
        status: 'attended' | 'missed' | 'rescheduled',
        newDate?: string
    ) {
        const update: Database['public']['Tables']['follow_ups']['Update'] = { 
            status, 
            updated_at: new Date().toISOString() 
        };
        if (status === 'rescheduled' && newDate) {
            update.follow_up_date = newDate;
            update.status = 'pending';
        }
        const { error } = await supabase
            .from('follow_ups')
            .update(update)
            .eq('id', id);
        if (error) throw error;
    },

    // -- PRESCRIPTION METHODS --

    async getPrescriptions(
        clinicId: string,
        search?: string
    ): Promise<Prescription[]> {
        let query = supabase
            .from('medical_reports')
            .select(`
                id,
                patient_id,
                patients(name, phone),
                doctor_id,
                doctors(name),
                uploaded_at,
                report_data,
                file_url
            `)
            .eq('uploaded_by_clinic_id', clinicId)
            .eq('report_type', 'prescription')
            .order('uploaded_at', { ascending: false });

        if (search) {
            query = query.or(`patient_name.ilike.%${search}%,patient_id.in.(select id from patients where name ilike '%${search}%')`);
        }

        const { data, error } = await query;
        if (error) throw error;
        
        return (data ?? []).map((r) => ({
            id: r.id,
            patient_name: r.patients?.name || 'Unknown Patient',
            patient_phone: r.patients?.phone,
            doctor_name: r.doctors?.name ?? 'Unknown',
            issued_at: r.uploaded_at,
            medicines: r.report_data?.medicines ?? [],
            notes: r.report_data?.notes,
            file_url: r.file_url
        }));
    },

    async getRevenueReport(
        clinicId: string,
        dateFrom: string,
        dateTo: string
    ): Promise<RevenueReport> {
        const { data, error } = await supabase
            .rpc('get_clinic_revenue_report', {
                p_clinic_id: clinicId,
                p_date_from: dateFrom,
                p_date_to: dateTo
            });
        if (error) throw error;
        return data as RevenueReport;
    },

    async getClinicProfile(clinicId: string) {
        const { data, error } = await supabase
            .from('clinics')
            .select('name, address, phone')
            .eq('id', clinicId)
            .single();
        if (error) throw error;
        return data;
    },

    async getClinicSettings(clinicId: string) {
        const { data, error } = await supabase
            .from('clinic_settings')
            .select('*')
            .eq('clinic_id', clinicId)
            .maybeSingle();
        if (error) throw error;
        return data;
    },

    async updateClinicSettings(clinicId: string, scheduleData: Json, lunchData: Json) {
        const { error } = await supabase
            .from('clinic_settings')
            .upsert({
                clinic_id: clinicId,
                schedule_data: scheduleData,
                lunch_data: lunchData
            }, { onConflict: 'clinic_id' });
        if (error) throw error;
    },

    async getWalkinForReceipt(queueId: string) {
        const { data, error } = await supabase
            .from('clinic_queues')
            .select(`
                id, name, token_number,
                consultation_fee, payment_mode, created_at,
                doctors(name),
                clinics(name, address, phone)
            `)
            .eq('id', queueId)
            .single();
        if (error) throw error;
        return data;
    },

    // -- PATIENT MANAGEMENT METHODS --

    async getPatients(clinicId: string, search?: string, page: number = 0, pageSize: number = 50) {
        let query = supabase
            .from('patients')
            .select('*', { count: 'exact' })
            //.eq('clinic_id', clinicId)
            .order('last_visit_date', { ascending: false });

        if (search) {
            query = query.or(`full_name.ilike.%${search}%,phone.ilike.%${search}%`);
        }

        if (pageSize > 0) {
            const from = page * pageSize;
            const to = from + pageSize - 1;
            query = query.range(from, to);
        }

        return query;
    },

    async syncPatientsFromActivity(clinicId: string) {
        return supabase.rpc('sync_clinic_patients', { p_clinic_id: clinicId });
    },

    async importPatients(clinicId: string, patients: Database['public']['Tables']['patients']['Insert'][]) {
        const payload = patients.map(p => ({
            ...p,
            clinic_id: clinicId,
            source: 'import',
            imported_at: new Date().toISOString()
        }));

        return supabase
            .from('patients')
            .insert(payload);
    },

    async updatePatient(patientId: string, data: Partial<Patient>) {
        return supabase
            .from('patients')
            .update(data)
            .eq('id', patientId);
    },

    // -- WHATSAPP CHAT METHODS --

    async getConversations(clinicId: string): Promise<WhatsAppConversation[]> {
        const { data, error } = await supabase
            .from('whatsapp_conversations')
            .select('*')
            .eq('clinic_id', clinicId)
            .order('last_message_at', { ascending: false });
        
        if (error) throw error;
        return data || [];
    },

    async getMessages(conversationId: string): Promise<WhatsAppMessage[]> {
        const { data, error } = await supabase
            .from('whatsapp_messages')
            .select('*')
            .eq('conversation_id', conversationId)
            .order('created_at', { ascending: true });
        
        if (error) throw error;
        return data || [];
    },

    async sendWhatsAppMessage(conversationId: string, content: string) {
        return supabase.functions.invoke('send-whatsapp-chat', {
            body: { conversationId, content }
        });
    },

    async markConversationRead(conversationId: string) {
        return supabase
            .from('whatsapp_conversations')
            .update({ unread_count: 0 })
            .eq('id', conversationId);
    }
};
