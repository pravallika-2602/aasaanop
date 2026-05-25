-- Migration: Clinic Settings Table
-- Purpose: Persist schedule and lunch config for clinics

CREATE TABLE IF NOT EXISTS public.clinic_settings (
    clinic_id uuid REFERENCES public.clinics(id) ON DELETE CASCADE PRIMARY KEY,
    schedule_data jsonb DEFAULT '{}'::jsonb,
    lunch_data jsonb DEFAULT '{}'::jsonb,
    created_at timestamptz DEFAULT timezone('utc'::text, now()),
    updated_at timestamptz DEFAULT timezone('utc'::text, now())
);

-- RLS
ALTER TABLE public.clinic_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow clinic read access to own settings" ON public.clinic_settings;
CREATE POLICY "Allow clinic read access to own settings" ON public.clinic_settings
    FOR SELECT
    USING (
        (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = clinic_id
        OR EXISTS (SELECT 1 FROM public.memberships WHERE user_id = auth.uid() AND tenant_id = clinic_id)
    );

DROP POLICY IF EXISTS "Allow clinic write access to own settings" ON public.clinic_settings;
CREATE POLICY "Allow clinic write access to own settings" ON public.clinic_settings
    FOR ALL
    USING (
        (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = clinic_id
        OR EXISTS (SELECT 1 FROM public.memberships WHERE user_id = auth.uid() AND tenant_id = clinic_id)
    )
    WITH CHECK (
        (auth.jwt() -> 'user_metadata' ->> 'clinic_id')::uuid = clinic_id
        OR EXISTS (SELECT 1 FROM public.memberships WHERE user_id = auth.uid() AND tenant_id = clinic_id)
    );

-- Trigger to update updated_at
DROP TRIGGER IF EXISTS update_clinic_settings_updated_at ON public.clinic_settings;
CREATE OR REPLACE FUNCTION update_clinic_settings_updated_at()
RETURNS trigger AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_clinic_settings_updated_at
BEFORE UPDATE ON public.clinic_settings
FOR EACH ROW EXECUTE FUNCTION update_clinic_settings_updated_at();
