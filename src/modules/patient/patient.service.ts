import { supabase } from "@/lib/supabase/client";

interface DoctorMappingRow {
    doctor_id: string;
    hospital_id: string;
    doctors: Record<string, unknown> & { name?: string };
    hospitals?: { name?: string; city_id?: string } | null;
}

interface ServiceSearchRow {
    id: string;
    name: string;
    service_type: string;
    price?: number;
    hospitals?: { name?: string; address?: string } | null;
}

export const patientService = {
    async getHospitals(filters: { cityId?: string; search?: string; aarogyasriOnly?: boolean; specialty?: string }) {
        let query = supabase.from("hospitals").select("*, cities(name)");
        if (filters.cityId) query = query.eq("city_id", filters.cityId);
        if (filters.search) {
            const cleaned = filters.search
                .trim()
                .replace(/[^\w\s]/g, " ")
                .replace(/\s+/g, " ");
            if (cleaned) {
                query = query.textSearch("search_vector", cleaned, { type: "websearch" });
            }
        }
        if (filters.aarogyasriOnly) query = query.eq("accepts_aarogyasri", true);
        if (filters.specialty) query = query.contains("specialties", [filters.specialty]);
        return query.order("name");
    },

    async getDoctors(filters: { cityId?: string; specialty?: string; search?: string; hospitalId?: string }) {
        // Use the mapping table to support doctors at multiple hospitals
        let query = supabase
            .from("hospital_doctors")
            .select(`
                id,
                is_active,
                doctor_id,
                hospital_id,
                doctors!inner (*),
                hospitals!inner (id, name, city_id)
            `)
            .eq("is_active", true);

        if (filters.cityId) {
            query = query.eq("hospitals.city_id", filters.cityId);
        }

        if (filters.hospitalId) {
            query = query.eq("hospital_id", filters.hospitalId);
        }

        if (filters.specialty && filters.specialty !== "All") {
            query = query.eq("doctors.specialty", filters.specialty);
        }

        if (filters.search) {
            query = query.ilike("doctors.name", `%${filters.search}%`);
        }

        const { data, error } = await query.order("doctor_id");

        // Flatten the data for the UI
        const flattened = (data as DoctorMappingRow[] | null)?.map((item) => ({
            ...item.doctors,
            hospital_name: item.hospitals?.name,
            hospital_id: item.hospital_id
        })) || [];

        return { data: flattened, error };
    },

    async getFeaturedDoctors(limit: number = 4) {
        // Find active mappings to show featured doctors with their hospital context
        const { data, error } = await supabase
            .from("hospital_doctors")
            .select(`
                doctors!inner (*),
                hospitals!inner (name)
            `)
            .eq("is_active", true)
            .limit(limit);

        const flattened = (data as DoctorMappingRow[] | null)?.map((item) => ({
            ...item.doctors,
            hospital_name: item.hospitals?.name
        })) || [];

        return { data: flattened, error };
    },

    async getFeaturedHospitals(limit: number = 3) {
        return supabase
            .from("hospitals")
            .select("id, name, address, city_id, rating, specialties, images, cities(name)")
            .eq("is_marketplace_active", true)
            .limit(limit);
    },

    async getEntityDetails(type: 'doctor' | 'hospital', id: string) {
        const table = type === 'doctor' ? 'doctors' : 'hospitals';
        if (type === 'hospital') {
            return supabase.from("hospitals").select("*, cities(name)").eq("id", id).single();
        }
        return supabase.from(table).select("*").eq("id", id).single();
    },

    async getMedicalReports(patientId: string) {
        return supabase.from("medical_reports").select("*").eq("patient_id", patientId).order("uploaded_at", { ascending: false });
    },

    async getPrescriptions(patientId: string) {
        return supabase.from("prescriptions").select("*").eq("patient_id", patientId).order("created_at", { ascending: false });
    },

    async updateProfile(id: string, updates: Record<string, unknown>) {
        return supabase.from("patients").update(updates).eq("id", id);
    },

    async getStates() {
        return supabase.from("states").select("id, name").eq("is_active", true).order("name");
    },

    async getDistricts(stateId: string) {
        return supabase.from("districts").select("id, name").eq("state_id", stateId).eq("is_active", true).order("name");
    },

    async getCities(districtId: string) {
        return supabase.from("cities").select("id, name").eq("district_id", districtId).eq("is_active", true).order("name");
    },

    async getCityDetails(cityId: string) {
        return supabase
            .from("cities")
            .select("id, name, district_id, districts(id, name, state_id, states(id, name))")
            .eq("id", cityId)
            .single();
    },

    async getAllActiveCities() {
        return supabase
            .from("cities")
            .select("id, name, state, district_id, districts(name, state_id, states(name))")
            .eq("is_active", true);
    },

    async uploadProfileImage(patientId: string, file: File) {
        const ext = file.name.split(".").pop();
        const filePath = `${patientId}/avatar.${ext}`;
        return supabase.storage.from("profile-images").upload(filePath, file, { upsert: true });
    },

    getProfileImageUrl(filePath: string) {
        const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
        return `${SUPABASE_URL}/storage/v1/object/public/profile-images/${filePath}`;
    },

    async globalSearch(searchTerm: string, cityId?: string) {
        // 1. Search Doctors via Mappings
        let docQuery = supabase
            .from("hospital_doctors")
            .select(`
                doctors!inner (id, name, specialty, rating, image),
                hospitals!inner (city_id)
            `)
            .ilike("doctors.name", `%${searchTerm}%`);

        if (cityId) docQuery = docQuery.eq("hospitals.city_id", cityId);
        const doctorsPromise = docQuery.limit(5);

        // 2. Search Hospitals
        let hospQuery = supabase.from("hospitals").select("id, name, address, rating");
        if (cityId) hospQuery = hospQuery.eq("city_id", cityId);
        const hospitalsPromise = hospQuery.ilike("name", `%${searchTerm}%`).limit(5);

        // 3. Search Services (Labs/Scans)
        const serviceQuery = supabase.from("hospital_services").select(`
            id, 
            name, 
            service_type, 
            price,
            hospitals(name, address)
        `);
        const servicesPromise = serviceQuery.ilike("name", `%${searchTerm}%`).limit(10);

        return Promise.all([doctorsPromise, hospitalsPromise, servicesPromise]);
    },

    async uploadMedicalReport(patientId: string, file: File) {
        const path = `${patientId}/${Date.now()}_${file.name}`;
        const uploadRes = await supabase.storage.from("medical-reports").upload(path, file);
        if (uploadRes.error) return uploadRes;
        return supabase.from("medical_reports").insert({
            patient_id: patientId,
            file_path: path,
            file_name: file.name
        });
    },

    async deleteMedicalReport(reportId: string, filePath: string) {
        await supabase.storage.from("medical-reports").remove([filePath]);
        return supabase.from("medical_reports").delete().eq("id", reportId);
    },

    async getMedicalReportUrl(filePath: string) {
        return supabase.storage.from("medical-reports").createSignedUrl(filePath, 300);
    },

    async getPrescriptionUrl(filePath: string) {
        return supabase.storage.from("prescriptions").createSignedUrl(filePath, 300);
    },

    async getReviews(doctorId?: string, hospitalId?: string, limit: number = 5) {
        let q = supabase.from("reviews").select("*");
        if (doctorId) q = q.eq("doctor_id", doctorId);
        if (hospitalId) q = q.eq("hospital_id", hospitalId);
        return q.limit(limit);
    },

    async getExistingReview(bookingId: string, patientId: string) {
        return supabase.from("reviews").select("*").eq("booking_id", bookingId).eq("patient_id", patientId).single();
    },

    async upsertReview(reviewData: Record<string, unknown> & { id?: string }) {
        if (reviewData.id) {
            return supabase.from("reviews").update(reviewData).eq("id", reviewData.id);
        }
        return supabase.from("reviews").insert(reviewData);
    }
};
