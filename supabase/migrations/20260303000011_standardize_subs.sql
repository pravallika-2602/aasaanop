-- Standardizing subscription column names across hospital and clinic entities
ALTER TABLE public.hospital_subscriptions RENAME COLUMN current_period_end TO expires_at;
ALTER TABLE public.hospital_subscriptions RENAME COLUMN current_period_start TO starts_at;

-- Ensure is_marketplace_active exists on both entities (clinics and hospitals)
-- Hopsitals already have it from migration 0009 or previous step.
-- Let's check clinics.
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='clinics' AND column_name='is_marketplace_active') THEN
        ALTER TABLE public.clinics ADD COLUMN is_marketplace_active BOOLEAN NOT NULL DEFAULT true;
    END IF;
END $$;
