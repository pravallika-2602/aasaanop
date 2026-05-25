-- 1. Add hospital_id to slots for multi-hospital support
ALTER TABLE public.slots ADD COLUMN IF NOT EXISTS hospital_id UUID REFERENCES public.hospitals(id) ON DELETE CASCADE;

-- 2. Update unique constraint to include hospital_id 
-- (Actually, a doctor can only be in one place at one time, so entity_id + date + time is enough for uniqueness, 
-- but adding hospital_id helps with filtering and RLS)
ALTER TABLE public.slots DROP CONSTRAINT IF EXISTS unique_entity_slot_time;
ALTER TABLE public.slots DROP CONSTRAINT IF EXISTS unique_entity_hospital_slot_time;
ALTER TABLE public.slots ADD CONSTRAINT unique_entity_hospital_slot_time UNIQUE (entity_id, hospital_id, date, time);

-- 3. Update slot generator to be more robust
CREATE OR REPLACE FUNCTION public.generate_slots_from_templates(
    p_hospital_id UUID DEFAULT NULL,
    p_days_ahead INTEGER DEFAULT 30
)
RETURNS JSONB AS $$
DECLARE
    v_template RECORD;
    v_curr_date DATE;
    v_slot_time TIME;
    v_generated_count INTEGER := 0;
    v_error_count INTEGER := 0;
BEGIN
    -- Loop through all active templates
    FOR v_template IN (
        SELECT * FROM public.doctor_slot_templates 
        WHERE is_active = true 
        AND (p_hospital_id IS NULL OR hospital_id = p_hospital_id)
    ) LOOP
        -- For each template, look at the next N days
        FOR i IN 0..(p_days_ahead - 1) LOOP
            v_curr_date := CURRENT_DATE + i;
            
            -- If the day of week matches (0=Sunday)
            IF EXTRACT(DOW FROM v_curr_date) = v_template.day_of_week THEN
                
                v_slot_time := v_template.start_time;
                
                -- Generate slots until end_time
                WHILE v_slot_time < v_template.end_time LOOP
                    BEGIN
                        INSERT INTO public.slots (
                            entity_id,
                            entity_type,
                            date,
                            time,
                            hospital_id,
                            is_booked,
                            is_locked
                        ) VALUES (
                            v_template.doctor_id,
                            'doctor',
                            v_curr_date,
                            v_slot_time,
                            v_template.hospital_id,
                            false,
                            false
                        )
                        ON CONFLICT (entity_id, hospital_id, date, time) DO NOTHING;
                        
                        IF FOUND THEN
                            v_generated_count := v_generated_count + 1;
                        END IF;
                        
                    EXCEPTION WHEN OTHERS THEN
                        v_error_count := v_error_count + 1;
                    END;
                    
                    v_slot_time := (v_slot_time::interval + (v_template.duration_minutes || ' minutes')::interval)::time;
                END LOOP;
            END IF;
        END LOOP;
    END LOOP;

    RETURN jsonb_build_object(
        'success', true,
        'generated', v_generated_count,
        'errors', v_error_count
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
