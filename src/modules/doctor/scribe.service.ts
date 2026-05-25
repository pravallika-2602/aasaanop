import { supabase } from "@/lib/supabase/client";

// ---------------------------------------------------------------
// Types
// ---------------------------------------------------------------

export interface Medicine {
    name: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions: string;
}

export interface Condition {
    name: string;
    type: "acute" | "chronic" | string;
}

export interface SOAPNotes {
    subjective: string;
    objective: string;
    assessment: string;
    plan: string;
    chief_complaint: string;
    medicines: Medicine[];
    conditions: Condition[];
    tests_ordered: string[];
    follow_up_days: number;
    follow_up_date: string | null;
    patient_summary_hindi: string;
}

export type ConsultationStatus =
    | "pending"
    | "recording"
    | "transcribing"
    | "generating"
    | "review"
    | "saved"
    | "error";

export interface Consultation {
    id: string;
    appointment_id: string | null;
    appointment_source: string;
    doctor_id: string;
    patient_id: string | null;
    consent_given: boolean;
    consent_timestamp: string | null;
    consent_language: string;
    started_at: string | null;
    ended_at: string | null;
    duration_seconds: number | null;
    audio_file_path: string | null;
    audio_deleted_at: string | null;
    transcript: string | null;
    transcript_language: string | null;
    whisper_confidence: number | null;
    soap_subjective: string | null;
    soap_objective: string | null;
    soap_assessment: string | null;
    soap_plan: string | null;
    chief_complaint: string | null;
    medicines_detected: Medicine[];
    conditions_detected: Condition[];
    tests_ordered: string[];
    follow_up_days: number;
    follow_up_date: string | null;
    patient_summary_hi: string | null;
    notes_edited: boolean;
    notes_finalized_at: string | null;
    status: ConsultationStatus;
    error_message: string | null;
    created_at: string;
    updated_at: string;
}

// ---------------------------------------------------------------
// Scribe Service
// ---------------------------------------------------------------

export const scribeService = {
    /**
     * Create a new consultation record before recording starts.
     */
    async createConsultation(params: {
        doctorId: string;
        appointmentId?: string;
        appointmentSource?: "marketplace" | "walkin";
        patientId?: string;
    }): Promise<{ data: Consultation | null; error: Error | null }> {
        const { data, error } = await supabase.from('consultations')
            .insert({
                doctor_id: params.doctorId,
                appointment_id: params.appointmentId || null,
                appointment_source: params.appointmentSource || "marketplace",
                patient_id: params.patientId || null,
                status: "pending",
                consent_given: false,
            })
            .select()
            .single();

        return {
            data: (data as Consultation) || null,
            error: error ? new Error(error.message) : null,
        };
    },

    /**
     * Record patient consent (or decline).
     */
    async recordConsent(params: {
        consultationId: string;
        doctorId: string;
        patientId?: string;
        consentGiven: boolean;
        language: "hi" | "en";
        ipAddress?: string;
        userAgent?: string;
    }): Promise<{ error: Error | null }> {
        const now = new Date().toISOString();

        // Update consultations table
        const { error: consultErr } = await supabase.from('consultations')
            .update({
                consent_given: params.consentGiven,
                consent_timestamp: now,
                consent_language: params.language,
                status: params.consentGiven ? "recording" : "pending",
            })
            .eq("id", params.consultationId);

        if (consultErr) return { error: new Error(consultErr.message) };

        // Write permanent consent audit log
        const { error: logErr } = await supabase.from('consent_logs')
            .insert({
                consultation_id: params.consultationId,
                doctor_id: params.doctorId,
                patient_id: params.patientId || null,
                consent_given: params.consentGiven,
                consent_at: now,
                language: params.language,
                ip_address: params.ipAddress || null,
                user_agent: params.userAgent || null,
            });

        return { error: logErr ? new Error(logErr.message) : null };
    },

    /**
     * Mark recording as started.
     */
    async startRecording(consultationId: string): Promise<void> {
        await supabase.from('consultations')
            .update({ started_at: new Date().toISOString(), status: "recording" })
            .eq("id", consultationId);
    },

    /**
     * Upload audio blob to Supabase Storage and save file path.
     */
    async uploadAudio(params: {
        consultationId: string;
        doctorId: string;
        audioBlob: Blob;
    }): Promise<{ filePath: string | null; error: Error | null }> {
        const fileName = `${params.doctorId}/${params.consultationId}/audio.webm`;

        const { error: uploadErr } = await supabase.storage
            .from("consultation-audio")
            .upload(fileName, params.audioBlob, {
                contentType: "audio/webm",
                upsert: true,
            });

        if (uploadErr) return { filePath: null, error: new Error(uploadErr.message) };

        // Save path to consultations table
        const { error: dbErr } = await supabase.from('consultations')
            .update({ audio_file_path: fileName })
            .eq("id", params.consultationId);

        return {
            filePath: fileName,
            error: dbErr ? new Error(dbErr.message) : null,
        };
    },

    /**
     * Mark recording as ended and update duration.
     */
    async endRecording(consultationId: string, durationSeconds: number): Promise<void> {
        await supabase.from('consultations')
            .update({
                ended_at: new Date().toISOString(),
                duration_seconds: durationSeconds,
                status: "transcribing",
            })
            .eq("id", consultationId);
    },

    /**
     * Call the transcribe-audio edge function with the audio file.
     */
    async transcribeAudio(params: {
        consultationId: string;
        audioBlob: Blob;
        language?: string;
    }): Promise<{ transcript: string | null; error: Error | null }> {
        const formData = new FormData();
        formData.append("audio", params.audioBlob, "audio.webm");
        formData.append("consultation_id", params.consultationId);
        formData.append("language", params.language || "hi");

        const { data, error } = await supabase.functions.invoke("transcribe-audio", {
            body: formData,
        });

        if (error) return { transcript: null, error: new Error(error.message) };
        if (!data?.success) return { transcript: null, error: new Error(data?.error || "Transcription failed") };

        return { transcript: data.transcript as string, error: null };
    },

    /**
     * Call the generate-soap-notes edge function.
     */
    async generateSOAPNotes(params: {
        consultationId: string;
        transcript: string;
        language?: string;
        specialty?: string;
    }): Promise<{ notes: SOAPNotes | null; error: Error | null }> {
        const { data, error } = await supabase.functions.invoke("generate-soap-notes", {
            body: {
                consultation_id: params.consultationId,
                transcript: params.transcript,
                language: params.language || "hi",
                specialty: params.specialty || "general",
            },
        });

        if (error) return { notes: null, error: new Error(error.message) };
        if (!data?.success) return { notes: null, error: new Error(data?.error || "SOAP generation failed") };

        return {
            notes: {
                subjective: data.subjective || "",
                objective: data.objective || "",
                assessment: data.assessment || "",
                plan: data.plan || "",
                chief_complaint: data.chief_complaint || "",
                medicines: data.medicines || [],
                conditions: data.conditions || [],
                tests_ordered: data.tests_ordered || [],
                follow_up_days: data.follow_up_days || 0,
                follow_up_date: data.follow_up_date || null,
                patient_summary_hindi: data.patient_summary_hindi || "",
            },
            error: null,
        };
    },

    /**
     * Save doctor-reviewed and edited SOAP notes to the patient record.
     */
    async saveSOAPNotes(params: {
        consultationId: string;
        notes: Partial<SOAPNotes>;
        wasEdited: boolean;
        corrections?: Record<string, unknown>;
    }): Promise<{ error: Error | null }> {
        const now = new Date().toISOString();

        const { error } = await supabase.from('consultations')
            .update({
                soap_subjective: params.notes.subjective ?? "",
                soap_objective: params.notes.objective ?? "",
                soap_assessment: params.notes.assessment ?? "",
                soap_plan: params.notes.plan ?? "",
                chief_complaint: params.notes.chief_complaint ?? "",
                medicines_detected: params.notes.medicines ?? [],
                conditions_detected: params.notes.conditions ?? [],
                tests_ordered: params.notes.tests_ordered ?? [],
                follow_up_days: params.notes.follow_up_days ?? 0,
                follow_up_date: params.notes.follow_up_date ?? null,
                patient_summary_hi: params.notes.patient_summary_hindi ?? "",
                notes_edited: params.wasEdited,
                notes_finalized_at: now,
                doctor_corrections: params.corrections ?? {},
                status: "saved",
            })
            .eq("id", params.consultationId);

        return { error: error ? new Error(error.message) : null };
    },

    /**
     * Fetch a single consultation by ID.
     */
    async getConsultation(consultationId: string): Promise<{ data: Consultation | null; error: Error | null }> {
        const { data, error } = await supabase.from('consultations')
            .select("*")
            .eq("id", consultationId)
            .single();

        return {
            data: (data as Consultation) || null,
            error: error ? new Error(error.message) : null,
        };
    },

    /**
     * Get a signed URL for audio playback (expires in 15 minutes).
     */
    async getAudioSignedUrl(filePath: string): Promise<string | null> {
        const { data } = await supabase.storage
            .from("consultation-audio")
            .createSignedUrl(filePath, 900); // 15 minutes
        return data?.signedUrl || null;
    },

    /**
     * Fetch recent consultations for the doctor's history view.
     */
    async getDoctorConsultations(
        doctorId: string,
        limit = 20,
        offset = 0
    ): Promise<{ data: Consultation[]; error: Error | null }> {
        const { data, error } = await supabase.rpc("get_doctor_consultations", {
            p_doctor_id: doctorId,
            p_limit: limit,
            p_offset: offset,
        });

        return {
            data: (data as Consultation[]) || [],
            error: error ? new Error(error.message) : null,
        };
    },

    /**
     * Update consultation status only (used for error recovery).
     */
    async updateStatus(
        consultationId: string,
        status: ConsultationStatus,
        errorMessage?: string
    ): Promise<void> {
        await supabase.from('consultations')
            .update({ status, error_message: errorMessage || null })
            .eq("id", consultationId);
    },

    /**
     * Request early deletion of audio (DPDPA right to erasure).
     */
    async deleteAudioEarly(consultationId: string): Promise<{ error: Error | null }> {
        const { data: row } = await supabase.from('consultations')
            .select("audio_file_path")
            .eq("id", consultationId)
            .single();

        if (row?.audio_file_path) {
            await supabase.storage.from("consultation-audio").remove([row.audio_file_path]);
        }

        const { error } = await supabase.from('consultations')
            .update({ audio_deleted_at: new Date().toISOString(), audio_file_path: null })
            .eq("id", consultationId);

        return { error: error ? new Error(error.message) : null };
    },
};
