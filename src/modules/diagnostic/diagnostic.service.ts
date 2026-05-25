import { supabase } from "@/lib/supabase/client";

interface HospitalServiceInsert {
    hospital_id: string;
    service_type: string;
    is_active?: boolean;
}

interface DiagnosticServiceInsert {
    center_id: string;
    name: string;
    price: number;
    is_active?: boolean;
}

export const diagnosticService = {
    async getHospitalServices(hospitalId: string) {
        return supabase
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .from('hospital_services' as any)
            .select('*')
            .eq('hospital_id', hospitalId)
            .order('created_at', { ascending: false });
    },

    async createHospitalService(service: HospitalServiceInsert) {
        return supabase
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .from('hospital_services' as any)
            .insert(service)
            .select()
            .single();
    },

    async updateHospitalServiceStatus(id: string, isActive: boolean) {
        return supabase
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .from('hospital_services' as any)
            .update({ is_active: isActive })
            .eq('id', id);
    },

    async getDiagnosticStatsSummary(hospitalId: string) {
        const servicesPromise = supabase
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .from('hospital_services' as any)
            .select('service_type, is_active')
            .eq('hospital_id', hospitalId)
            .eq('is_active', true);

        const today = new Date().toISOString().split('T')[0];
        const bookingsPromise = supabase
            .from('bookings')
            .select('*', { count: 'exact', head: true })
            .eq('hospital_id', hospitalId)
            .in('type', ['lab', 'scan'])
            .gte('created_at', today);

        return Promise.all([servicesPromise, bookingsPromise]);
    },

    async getDiagnosticServices(centerId: string) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return (supabase.from('diagnostic_services' as any) as any)
            .select('*')
            .eq('center_id', centerId)
            .order('name');
    },

    async createDiagnosticService(service: DiagnosticServiceInsert) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return (supabase.from('diagnostic_services' as any) as any).insert(service);
    },

    async updateDiagnosticServiceStatus(id: string, isActive: boolean) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return (supabase.from('diagnostic_services' as any) as any)
            .update({ is_active: isActive })
            .eq('id', id);
    }
};
