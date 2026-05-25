-- Find the real instance_id used by your Supabase project
SELECT DISTINCT instance_id FROM auth.users WHERE instance_id IS NOT NULL LIMIT 1;
