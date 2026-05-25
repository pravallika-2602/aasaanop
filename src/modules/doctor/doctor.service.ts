import { supabase } from "@/lib/supabase/client";

export interface DoctorAppointment {
  id: string;
  source: 'walkin' | 'marketplace';
  token: string;
  token_number: number;
  patient_name: string;
  patient_phone: string;
  appointment_time: string;
  status: string;
  fee: number | null;
  payment_mode: string | null;
  wait_minutes: number;
}

type JsonMap = Record<string, unknown>;

export interface DoctorFollowUp {
  id: string;
  clinic_id: string;
  doctor_id: string;
  patient_name: string;
  patient_phone: string;
  source: 'marketplace' | 'walkin';
  follow_up_date: string;
  notes: string | null;
  status: 'pending' | 'attended' | 'missed' | 'rescheduled';
  clinics?: { name: string };
}

export interface DoctorSlot {
    id?: string;
    doctor_id: string;
    clinic_id: string;
    day_of_week: number;
    start_time: string;
    end_time: string;
    max_patients: number;
    is_active: boolean;
}

export interface SlotBlock {
    id: string;
    doctor_id: string;
    clinic_id: string | null;
    block_date: string;
    reason: string | null;
    is_emergency: boolean;
    created_at: string;
}

export interface EarningsTransaction {
  id: string;
  patient_name: string;
  date: string;
  appointment_time: string;
  gross_fee: number;
  gateway_deduction: number;
  net_payout: number;
  payout_status: 'pending' | 'processed' | 'on_hold';
  status: string;
}

export interface DailyEarning {
  date: string;
  net_amount: number;
  consultations: number;
}

export interface EarningsReport {
  total_earned: number;
  pending_payout: number;
  total_consultations: number;
  total_gross: number;
  transactions: EarningsTransaction[];
  daily_earnings: DailyEarning[];
}

export const doctorService = {
    async getAppointments(doctorId: string) {
        return supabase.from('bookings')
            .select("*, patients(name, phone), slots(date, time)" as any)
            .eq("doctor_id", doctorId)
            .order("created_at", { ascending: false });
    },

    async getTodayAppointments(doctorId: string) {
        const today = new Date().toISOString().split('T')[0];
        return supabase.from('bookings')
            .select(`
          id,
          patient_id,
          hospital_id,
          chief_complaint,
          status,
          patients(name, phone),
          hospitals(name, logo_url),
          slots!inner(date, time)
        ` as any)
            .eq('doctor_id', doctorId)
            .eq('slots.date', today)
            .order('created_at', { ascending: true });
    },

    async getPatientHistory(patientId: string) {
        return supabase.from('bookings')
            .select("id, patient_id, doctor_id, status, chief_complaint, created_at, slots(date, time)" as any)
            .eq("patient_id", patientId)
            .eq("status", "completed")
            .order("created_at", { ascending: false });
    },

    async getTreatedPatientsHistory(doctorId: string) {
        return supabase.from('bookings')
            .select(`
          patient_id,
          created_at,
          slots(date, time),
          patients(id, name, phone)
        ` as any)
            .eq('doctor_id', doctorId)
            .eq('status', 'completed')
            .order('created_at', { ascending: false });
    },

    async updateAppointmentStatus(bookingId: string, status: string) {
        return supabase.from('bookings').update({ status }).eq("id", bookingId);
    },

    async getMappedDoctors(hospitalId: string) {
        return supabase.from('hospital_doctors')
            .select(`
                id,
                doctor_id,
                is_active,
                doctors (
                    id,
                    name,
                    specialty
                )
            ` as any)
            .eq('hospital_id', hospitalId)
            .order('mapped_at', { ascending: false });
    },

    async searchGlobalDoctors(searchTerm: string) {
        return supabase.from('doctors')
            .select('id, name, specialty')
            .ilike('name', `%${searchTerm}%`)
            .eq('is_active', true)
            .limit(10);
    },

    async mapDoctorToHospital(hospitalId: string, doctorId: string) {
        return supabase.from('hospital_doctors')
            .upsert({
                hospital_id: hospitalId,
                doctor_id: doctorId,
                is_active: true
            } as any, { onConflict: 'hospital_id, doctor_id' });
    },

    async unmapDoctorFromHospital(junctionId: string) {
        return supabase.from('hospital_doctors')
            .update({ is_active: false } as any)
            .eq('id', junctionId);
    },

    async getDoctorSlotTemplates(hospitalId: string) {
        return supabase.from('doctor_slot_templates')
            .select('*')
            .eq('hospital_id', hospitalId)
            .order('day_of_week')
            .order('start_time');
    },

    async createSlotTemplate(template: JsonMap) {
        return supabase.from('doctor_slot_templates')
            .insert(template as any)
            .select()
            .single();
    },

    async deleteSlotTemplate(id: string) {
        return supabase.from('doctor_slot_templates')
            .delete()
            .eq('id', id);
    },

    async generateSlotsFromTemplates(hospitalId: string) {
        const rpcClient = supabase as unknown as {
            rpc: (functionName: string, args?: JsonMap) => unknown;
        };

        return rpcClient.rpc('generate_slots_from_templates', {
            p_hospital_id: hospitalId,
            p_days_ahead: 30
        });
    },

    async getAppointmentDetail(id: string) {
        return supabase.from('bookings')
            .select(`
           id, patient_id, hospital_id, chief_complaint,
           clinical_notes, follow_up_date, status,
           patients(name, phone),
           hospitals(name),
           slots(date, time)
        `)
            .eq('id', id)
            .single();
    },

    async getDoctorPatientHistory(doctorId: string, patientId: string) {
        return supabase.from('medical_reports')
            .select('*')
            .eq('doctor_id', doctorId)
            .eq('patient_id', patientId)
            .order('created_at', { ascending: false });
    },

    async updateConsultation(id: string, updates: JsonMap) {
        return supabase.from('bookings')
            .update(updates as any)
            .eq('id', id);
    },

    async uploadPrescription(file: File, doctorId: string, appointmentId: string) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${appointmentId}_rx.${fileExt}`;
        const filePath = `prescriptions/${doctorId}/${fileName}`;

        const { error: uploadError } = await supabase.storage
            .from('medical-reports')
            .upload(filePath, file, { upsert: true });

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
            .from('medical-reports')
            .getPublicUrl(filePath);

        return publicUrl;
    },

    async saveMedicalReport(report: JsonMap) {
        return supabase.from('medical_reports')
            .insert(report as any)
            .select()
            .single();
    },

    async savePrescription(prescription: JsonMap) {
        return supabase.from('prescriptions')
            .insert(prescription as any)
            .select()
            .single();
    },

    async getPrescriptionsByBooking(bookingId: string) {
        return supabase.from('prescriptions')
            .select('*')
            .eq('booking_id', bookingId)
            .maybeSingle();
    },

    async updateQueueStatus(bookingId: string, status: 'arrived' | 'in_consultation' | 'completed' | 'cancelled') {
        const primary = await supabase.from('bookings')
            .update({ queue_status: status, status } as any)
            .eq('id', bookingId);

        if (!primary.error) return primary;

        return supabase.from('bookings')
            .update({ status } as any)
            .eq('id', bookingId);
    },

    async createReferral(referral: JsonMap) {
        return supabase.from('referrals')
            .insert(referral as any)
            .select()
            .single();
    },

    async getAllDiagnosticCenters() {
        return supabase.from('hospitals')
            .select('id, name')
            .eq('is_active', true);
    },

    async getDoctorProfile(doctorId: string) {
        return supabase.from('doctors')
            .select('id, name, specialty, experience_years, consultation_fee, bio, image, is_active, hospital_id, city_id, is_pro_active')
            .eq('id', doctorId)
            .maybeSingle();
    },

    async updateDoctorProfile(doctorId: string, updates: {
        name: string;
        specialty: string;
        experience_years: number;
        consultation_fee: number;
        bio: string;
    }) {
        return supabase.from('doctors')
            .update(updates as any)
            .eq('id', doctorId)
            .select('id, name, specialty, experience_years, consultation_fee, bio, image, is_active, hospital_id, city_id')
            .single();
    },

    async getMySlotTemplates(hospitalId: string, doctorId: string) {
        return supabase.from('doctor_slot_templates')
            .select('*')
            .eq('hospital_id', hospitalId)
            .eq('doctor_id', doctorId)
            .eq('is_active', true)
            .order('day_of_week')
            .order('start_time');
    },

    async addMySlotTemplate(input: {
        hospital_id: string;
        doctor_id: string;
        day_of_week: number;
        start_time: string;
        end_time: string;
        duration_minutes: number;
        max_patients: number;
    }) {
        return supabase.from('doctor_slot_templates')
            .insert({ ...input, is_active: true } as any)
            .select()
            .single();
    },

    async getMyClinics(doctorId: string) {
        return supabase.from('hospital_doctors')
            .select(`
                id,
                hospital_id,
                hospitals (
                    id,
                    name
                )
            ` as any)
            .eq('doctor_id', doctorId)
            .eq('is_active', true);
    },

    async getTodaysSchedule(
        doctorId: string,
        clinicId?: string | null
    ): Promise<DoctorAppointment[]> {
        const { data, error } = await (supabase.rpc as any)('get_doctor_todays_schedule', {
                p_doctor_id: doctorId,
                p_clinic_id: clinicId ?? null
            });
        if (error) throw error;
        return (data ?? []) as DoctorAppointment[];
    },

    async updatePatientStatus(
        id: string,
        source: 'walkin' | 'marketplace',
        status: string
    ) {
        const table = (source === 'walkin'
            ? 'clinic_queues'
            : 'bookings') as any;
        const { error } = await supabase
            .from(table)
            .update({
                status,
                updated_at: new Date().toISOString()
            } as any)
            .eq('id', id);
        if (error) throw error;
    },

    async getLinkedClinics(doctorId: string) {
        const { data, error } = await supabase.from('clinic_doctors')
            .select('clinic_id, clinics(id, name)' as any)
            .eq('doctor_id', doctorId);
        if (error) throw error;
        return data ?? [];
    },

    async getAvailableFacilities(excludeId?: string) {
        const [{ data: hospitals }, { data: clinics }] = await Promise.all([
            supabase.from('hospitals')
                .select('id, name')
                .neq('id', excludeId ?? '')
                .eq('is_active', true),
            supabase.from('clinics')
                .select('id, name')
                .neq('id', excludeId ?? '')
                .eq('is_active', true)
        ]);

        return [
            ...(hospitals ?? []).map(h => ({ ...h, type: 'Hospital' as const })),
            ...(clinics ?? []).map((c: any) => ({ ...c, type: 'Clinic' as const }))
        ];
    },

    async getDoctorAnalytics(doctorId: string, days: number = 30) {
        const { data, error } = await (supabase.rpc as any)('get_doctor_analytics', {
            p_doctor_id: doctorId,
            p_days: days
        });
        if (error) throw error;
        return data;
    },

    async getPatientHistoryPaginated(
        doctorId: string,
        search: string = "",
        limit: number = 20,
        offset: number = 0
    ) {
        const { data, error } = await (supabase.rpc as any)('get_doctor_patient_history_paginated', {
            p_doctor_id: doctorId,
            p_search: search || null,
            p_limit: limit,
            p_offset: offset
        });
        if (error) throw error;
        return data ?? [];
    },

    async getTodaysFollowUps(doctorId: string): Promise<DoctorFollowUp[]> {
        const today = new Date().toISOString().split('T')[0];
        const { data, error } = await supabase.from('follow_ups')
            .select('*, clinics(name)' as any)
            .eq('doctor_id', doctorId)
            .eq('follow_up_date', today)
            .eq('status', 'pending')
            .order('created_at', { ascending: true });
        if (error) throw error;
        return (data as any[] || []) as DoctorFollowUp[];
    },

    async getAllFollowUps(doctorId: string): Promise<DoctorFollowUp[]> {
        const { data, error } = await supabase.from('follow_ups')
            .select('*, clinics(name)')
            .eq('doctor_id', doctorId)
            .order('follow_up_date', { ascending: true });
        if (error) throw error;
        return (data as any[] || []) as DoctorFollowUp[];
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
    }): Promise<void> {
        const { error } = await supabase.from('follow_ups')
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
            } as any);
        if (error) throw error;
    },

    async updateFollowUpStatus(
        id: string,
        status: 'attended' | 'missed' | 'rescheduled',
        newDate?: string
    ): Promise<void> {
        const update: Record<string, unknown> = {
            status,
            updated_at: new Date().toISOString()
        };
        if (status === 'rescheduled' && newDate) {
            update.follow_up_date = newDate;
            update.status = 'pending';
        }
        const { error } = await supabase.from('follow_ups')
            .update(update as any)
            .eq('id', id);
        if (error) throw error;
    },

    async saveQuickPrescription(payload: {
        appointmentId: string;
        source: 'walkin' | 'marketplace';
        patientName: string;
        doctorId: string;
        clinicId: string;
        doctorName: string;
        medicines: Array<{
            name: string;
            dose: string;
        }>;
        notes?: string;
    }): Promise<void> {
        // Fetch patient_id first from source appointment
        const table = (payload.source === 'walkin' ? 'clinic_queues' : 'bookings') as any;
        const { data, error: apptError } = await supabase
            .from(table)
            .select('patient_id, patient_phone' as any)
            .eq('id', payload.appointmentId)
            .single();

        if (apptError) throw apptError;
        const appt = data as any;

        const { error } = await supabase.from('medical_reports')
            .insert({
                patient_id: appt.patient_id,
                doctor_id: payload.doctorId,
                uploaded_by_clinic_id: payload.clinicId,
                file_path: 'internal://quick-rx',
                file_name: `Quick Rx - ${payload.patientName}`,
                report_data: {
                    report_type: 'prescription',
                    patient_name: payload.patientName,
                    patient_phone: appt.patient_phone,
                    doctor_name: payload.doctorName,
                    medicines: payload.medicines,
                    notes: payload.notes ?? '',
                    description: `Prescription issued by Dr. ${payload.doctorName} on ${new Date().toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric'
                    })}`,
                    source_appointment_id: payload.appointmentId,
                    source_type: payload.source
                }
            } as any);

        if (error) throw error;
    },

    async getSlots(
        doctorId: string,
        clinicId?: string
    ): Promise<DoctorSlot[]> {
        // Using explicit any casting because doctor_slots is missing from the baseline SQL
        let query = (supabase.from as any)('doctor_slots')
            .select('*')
            .eq('doctor_id', doctorId);
        if (clinicId) query = query.eq('clinic_id', clinicId);
        const { data, error } = await query
            .order('day_of_week', { ascending: true });
        if (error) throw error;
        return (data || []) as DoctorSlot[];
    },

    async saveSlots(slots: DoctorSlot[]): Promise<void> {
        // Using explicit any casting because doctor_slots is missing from the baseline SQL 
        // but exists in the remote database.
        const { error } = await (supabase.from as any)('doctor_slots')
            .upsert(slots, {
                onConflict: 'doctor_id,clinic_id,day_of_week'
            });
        if (error) throw error;
    },

    async toggleSlotDay(
        doctorId: string,
        clinicId: string,
        dayOfWeek: number,
        isActive: boolean,
        defaultStart = '09:00',
        defaultEnd = '17:00'
    ): Promise<void> {
        const { error } = await (supabase.from as any)('doctor_slots')
            .upsert({
                doctor_id: doctorId,
                clinic_id: clinicId,
                day_of_week: dayOfWeek,
                start_time: defaultStart,
                end_time: defaultEnd,
                max_patients: 10,
                is_active: isActive,
                updated_at: new Date().toISOString()
            }, {
                onConflict: 'doctor_id,clinic_id,day_of_week'
            });
        if (error) throw error;
    },

    async updateSlotTime(
        doctorId: string,
        clinicId: string,
        dayOfWeek: number,
        field: 'start_time' | 'end_time' | 'max_patients',
        value: string | number
    ): Promise<void> {
        const { error } = await (supabase.from as any)('doctor_slots')
            .update({
                [field]: value,
                updated_at: new Date().toISOString()
            })
            .eq('doctor_id', doctorId)
            .eq('clinic_id', clinicId)
            .eq('day_of_week', dayOfWeek);
        if (error) throw error;
    },

    async getBlocks(
        doctorId: string,
        fromDate?: string
    ): Promise<SlotBlock[]> {
        const from = fromDate
            ?? new Date().toISOString().split('T')[0];
        const { data, error } = await (supabase.from as any)('doctor_slot_blocks')
            .select('*')
            .eq('doctor_id', doctorId)
            .gte('block_date', from)
            .order('block_date', { ascending: true });
        if (error) throw error;
        return (data || []) as SlotBlock[];
    },

    async blockDate(
        doctorId: string,
        payload: {
            clinicId?: string;
            blockDate: string;
            reason?: string;
            isEmergency?: boolean;
        }
    ): Promise<void> {
        const { error } = await (supabase.from as any)('doctor_slot_blocks')
            .insert({
                doctor_id: doctorId,
                clinic_id: payload.clinicId ?? null,
                block_date: payload.blockDate,
                reason: payload.reason ?? null,
                is_emergency: payload.isEmergency ?? false
            });
        if (error) throw error;
    },

    async unblockDate(blockId: string): Promise<void> {
        const { error } = await (supabase.from as any)('doctor_slot_blocks')
            .delete()
            .eq('id', blockId);
        if (error) throw error;
    },

    async emergencyBlockToday(
        doctorId: string,
        clinicId?: string
    ): Promise<void> {
        const today = new Date().toISOString().split('T')[0];
        return this.blockDate(doctorId, {
            clinicId,
            blockDate: today,
            reason: 'Emergency — doctor unavailable',
            isEmergency: true
        });
    },

    async getEarnings(
      doctorId: string,
      dateFrom: string,
      dateTo: string
    ): Promise<EarningsReport> {
      const { data, error } = await (supabase.rpc as any)('get_doctor_earnings', {
          p_doctor_id: doctorId,
          p_date_from: dateFrom,
          p_date_to: dateTo
        });
      if (error) throw error;
      return data as EarningsReport;
    },

    async getEarningsSummaryThisMonth(
      doctorId: string
    ): Promise<Pick<EarningsReport, 'total_earned' | 'pending_payout' | 'total_consultations'>> {
      const now = new Date();
      const monthStart = new Date(
        now.getFullYear(), now.getMonth(), 1
      ).toISOString().split('T')[0];
      const today = now.toISOString().split('T')[0];
      
      const full = await this.getEarnings(
        doctorId, monthStart, today
      );
      return {
        total_earned: full.total_earned,
        pending_payout: full.pending_payout,
        total_consultations: full.total_consultations
      };
    }
};
