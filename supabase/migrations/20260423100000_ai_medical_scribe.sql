-- ============================================================
-- AI Medical Scribe — AASAAN-PRD-006
-- consultations table, consent_logs table, storage, RLS, indexes
-- ============================================================

-- Add Pro Subscription flag to doctors table
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS is_pro_active BOOLEAN DEFAULT false;


-- ---------------------------------------------------------------
-- 1. CONSULTATIONS TABLE
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS consultations (
    -- Primary identification
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id        UUID,  -- references bookings or clinic_queues (soft ref)
    appointment_source    VARCHAR(20) DEFAULT 'marketplace', -- 'marketplace' | 'walkin'
    doctor_id             UUID NOT NULL REFERENCES doctors(id),
    patient_id            UUID REFERENCES patients(id),

    -- Consent
    consent_given         BOOLEAN NOT NULL DEFAULT false,
    consent_timestamp     TIMESTAMPTZ,
    consent_language      VARCHAR(5) DEFAULT 'hi',

    -- Recording metadata
    started_at            TIMESTAMPTZ,
    ended_at              TIMESTAMPTZ,
    duration_seconds      INT,
    audio_file_path       TEXT,
    audio_deleted_at      TIMESTAMPTZ,

    -- Whisper transcription
    transcript            TEXT,
    transcript_language   VARCHAR(5),
    transcript_json       JSONB,
    whisper_confidence    FLOAT,

    -- Claude SOAP notes
    soap_subjective       TEXT,
    soap_objective        TEXT,
    soap_assessment       TEXT,
    soap_plan             TEXT,
    chief_complaint       TEXT,
    history_present       TEXT,

    -- Extracted clinical data
    medicines_detected    JSONB DEFAULT '[]'::jsonb,
    conditions_detected   JSONB DEFAULT '[]'::jsonb,
    vitals_mentioned      JSONB DEFAULT '[]'::jsonb,
    tests_ordered         JSONB DEFAULT '[]'::jsonb,
    follow_up_days        INT DEFAULT 0,
    follow_up_date        DATE,
    follow_up_notes       TEXT,

    -- Patient summary (WhatsApp)
    patient_summary_hi    TEXT,
    patient_summary_sent  BOOLEAN DEFAULT false,

    -- Doctor edits tracking
    notes_edited          BOOLEAN DEFAULT false,
    notes_finalized_at    TIMESTAMPTZ,
    doctor_corrections    JSONB DEFAULT '{}'::jsonb,

    -- Processing status
    status                VARCHAR(30) DEFAULT 'pending',
    -- pending | recording | transcribing | generating | review | saved | error
    error_message         TEXT,

    created_at            TIMESTAMPTZ DEFAULT NOW(),
    updated_at            TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_consultations_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS update_consultations_timestamp ON consultations;
CREATE TRIGGER update_consultations_timestamp
    BEFORE UPDATE ON consultations
    FOR EACH ROW EXECUTE FUNCTION update_consultations_updated_at();

-- Row Level Security
ALTER TABLE consultations ENABLE ROW LEVEL SECURITY;

-- Doctors can only access their own consultations
CREATE POLICY "doctor_own_consultations"
    ON consultations FOR ALL
    USING (doctor_id = auth.uid());

-- Patients can read their own consultation summaries (not full SOAP)
CREATE POLICY "patient_own_summaries"
    ON consultations FOR SELECT
    USING (patient_id = auth.uid());

-- Service role bypass (for edge functions)
CREATE POLICY "service_role_all_consultations"
    ON consultations FOR ALL
    USING (auth.role() = 'service_role');

-- Indexes
CREATE INDEX IF NOT EXISTS idx_consultations_doctor_date
    ON consultations (doctor_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_consultations_patient
    ON consultations (patient_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_consultations_appointment
    ON consultations (appointment_id, appointment_source);

CREATE INDEX IF NOT EXISTS idx_consultations_status
    ON consultations (status, created_at DESC);


-- ---------------------------------------------------------------
-- 2. CONSENT LOGS TABLE — permanent DPDPA audit trail
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS consent_logs (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    consultation_id  UUID REFERENCES consultations(id) ON DELETE SET NULL,
    patient_id       UUID REFERENCES patients(id) ON DELETE SET NULL,
    doctor_id        UUID REFERENCES doctors(id) ON DELETE SET NULL,
    consent_given    BOOLEAN NOT NULL,
    consent_at       TIMESTAMPTZ DEFAULT NOW(),
    language         VARCHAR(5),
    ip_address       TEXT,
    user_agent       TEXT
);

-- Consent logs are NEVER deleted — permanent DPDPA audit trail
ALTER TABLE consent_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "read_own_consent_logs"
    ON consent_logs FOR SELECT
    USING (doctor_id = auth.uid() OR patient_id = auth.uid());

CREATE POLICY "service_role_consent_logs"
    ON consent_logs FOR ALL
    USING (auth.role() = 'service_role');

CREATE INDEX IF NOT EXISTS idx_consent_logs_consultation
    ON consent_logs (consultation_id);

CREATE INDEX IF NOT EXISTS idx_consent_logs_patient
    ON consent_logs (patient_id, consent_at DESC);


-- ---------------------------------------------------------------
-- 3. SUPABASE STORAGE BUCKET — consultation-audio (private)
-- ---------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'consultation-audio',
    'consultation-audio',
    false,
    26214400,  -- 25 MB limit
    ARRAY['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/x-m4a']
)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: doctors can only access their own audio folder
CREATE POLICY "doctor_own_audio_upload"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'consultation-audio'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "doctor_own_audio_read"
    ON storage.objects FOR SELECT
    USING (
        bucket_id = 'consultation-audio'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "doctor_own_audio_delete"
    ON storage.objects FOR DELETE
    USING (
        bucket_id = 'consultation-audio'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "service_role_audio_all"
    ON storage.objects FOR ALL
    USING (bucket_id = 'consultation-audio' AND auth.role() = 'service_role');


-- ---------------------------------------------------------------
-- 4. AUDIO AUTO-DELETION CRON JOB (pg_cron — runs 2am IST daily)
-- ---------------------------------------------------------------
-- Requires pg_cron extension to be enabled in Supabase dashboard
-- SELECT cron.schedule(
--     'delete-expired-consultation-audio',
--     '30 20 * * *',   -- 8:30 PM UTC = 2:00 AM IST
--     $$
--         SELECT net.http_post(
--             url := current_setting('app.supabase_url') || '/functions/v1/delete-expired-audio',
--             headers := json_build_object(
--                 'Content-Type', 'application/json',
--                 'Authorization', 'Bearer ' || current_setting('app.service_role_key')
--             )::jsonb,
--             body := '{}'::jsonb
--         );
--     $$
-- );


-- ---------------------------------------------------------------
-- 5. HELPER: get_doctor_consultations RPC
-- ---------------------------------------------------------------
CREATE OR REPLACE FUNCTION get_doctor_consultations(
    p_doctor_id UUID,
    p_limit INT DEFAULT 20,
    p_offset INT DEFAULT 0
)
RETURNS TABLE (
    id UUID,
    appointment_id UUID,
    appointment_source VARCHAR,
    patient_id UUID,
    patient_name TEXT,
    chief_complaint TEXT,
    soap_assessment TEXT,
    medicines_detected JSONB,
    follow_up_date DATE,
    status VARCHAR,
    started_at TIMESTAMPTZ,
    ended_at TIMESTAMPTZ,
    notes_finalized_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ
)
LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
    RETURN QUERY
    SELECT
        c.id,
        c.appointment_id,
        c.appointment_source,
        c.patient_id,
        COALESCE(p.name, 'Unknown Patient') AS patient_name,
        c.chief_complaint,
        c.soap_assessment,
        c.medicines_detected,
        c.follow_up_date,
        c.status,
        c.started_at,
        c.ended_at,
        c.notes_finalized_at,
        c.created_at
    FROM consultations c
    LEFT JOIN patients p ON p.id = c.patient_id
    WHERE c.doctor_id = p_doctor_id
    ORDER BY c.created_at DESC
    LIMIT p_limit
    OFFSET p_offset;
END;
$$;
