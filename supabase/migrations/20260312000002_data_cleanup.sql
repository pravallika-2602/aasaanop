DO $$
DECLARE
    r RECORD;
BEGIN
    -- Identify patients with prefixed phones who have a corresponding 10-digit record
    FOR r IN (
        SELECT p1.id as old_id, p2.id as new_id, p1.phone as old_phone, p2.phone as new_phone
        FROM public.patients p1
        JOIN public.patients p2 ON (p1.phone = '91' || p2.phone OR p1.phone = '+91' || p2.phone)
        WHERE p1.phone LIKE '91%' OR p1.phone LIKE '+%'
    ) LOOP
        -- Prioritize the one with the name
        -- If old one has name but new one doesn't, copy name to new one
        UPDATE public.patients p_new
        SET name = COALESCE(p_new.name, p_old.name),
            dob = COALESCE(p_new.dob, p_old.dob),
            gender = COALESCE(p_new.gender, p_old.gender),
            profile_image = COALESCE(p_new.profile_image, p_old.profile_image),
            medical_conditions = COALESCE(p_new.medical_conditions, p_old.medical_conditions)
        FROM public.patients p_old
        WHERE p_new.id = r.new_id AND p_old.id = r.old_id;

        -- Delete the duplicate record
        DELETE FROM public.patients WHERE id = r.old_id;
    END LOOP;

    -- Also normalize all remaining prefixed phones to 10 digits
    FOR r IN (
        SELECT id, RIGHT(phone, 10) as clean_phone
        FROM public.patients 
        WHERE LENGTH(phone) > 10
    ) LOOP
        BEGIN
            UPDATE public.patients SET phone = r.clean_phone WHERE id = r.id;
        EXCEPTION WHEN OTHERS THEN
            -- In case of conflict (meaning a 10-digit record already exists), delete this one
            DELETE FROM public.patients WHERE id = r.id;
        END;
    END LOOP;
END $$;
